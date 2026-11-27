/**
 * Turns a validated BarristerSearchIntent into a safe, dynamic SOQL query.
 * Nothing from the AI response is ever concatenated directly into the query
 * string — every filter maps through a fixed whitelist below.
 *
 * ASSUMPTIONS (adjust to your real schema):
 * Contact:
 *   Barrister_Name__c, Barrister_Duration__c (years, Number), Gender__c,
 *   QC_Date__c (Date), Reader__c (Checkbox), List_Committee__c (Checkbox),
 *   Nationally_Accredited_Mediator__c, Accredited_as_Mediator__c,
 *   Advanced_mediator__c, Arbitration_Qualifications__c,
 *   Former_Judge__c (Checkbox)
 *   RecordType.DeveloperName = 'Barrister'
 * Junction: Barrister_Practice__c (NOT a formal child relationship of
 *   Contact — queried directly, not via subquery) with fields:
 *   Area_of_Practice__c (Text/Picklist), Sub_Area_of_Practice__c
 *   (Text/Picklist), ContactId__c (lookup/text Id pointing at Contact)
 */
public without sharing class BarristerSearchService {

    private static final Integer RESULT_LIMIT = 50;

    // barrister_type -> SOQL condition. Kept as data, not string-built from
    // the AI response, so no combination of inputs can produce anything but
    // one of these exact clauses.
    private static final Map<String, String> TYPE_CONDITIONS = new Map<String, String>{
        'Silk' => 'QC_Date__c != null',
        'Junior' => 'QC_Date__c = null',
        'Reader' => 'Reader__c = true',
        'List Committee' => 'List_Committee__c = true',
        'Accredited Mediator' => '(Nationally_Accredited_Mediator__c != null ' +
            'OR Accredited_as_Mediator__c != null OR Advanced_mediator__c != null)',
        'Advanced Mediator' => 'Advanced_mediator__c != null',
        'Arbitrator' => 'Arbitration_Qualifications__c != null',
        'Former Judge' => 'Former_Judge__c = true',
        'Senior Barrister' => 'Barrister_Duration_2__c >= 10'
    };

    public class SearchResult {
        public List<Contact> barristers;
        public BarristerSearchIntent intent; // echoed back, with unmatched_terms
                                              // possibly amended by validation below
        public SearchResult(List<Contact> barristers, BarristerSearchIntent intent) {
            this.barristers = barristers;
            this.intent = intent;
        }
    }

    public static SearchResult execute(BarristerSearchIntent intent) {
        //validateAreasAgainstTaxonomy(intent);
        System.debug(JSON.serializePretty(intent));
        List<Contact> results = runQuery(intent);
        return new SearchResult(results, intent);
    }

    private static List<Contact> runQuery(BarristerSearchIntent intent) {
        List<String> conditions = new List<String>{ 'RecordType.DeveloperName = \'Barrister\'' , 'Deactivate__c = false' };
        Map<String, Object> binds = new Map<String, Object>();

        BarristerSearchIntent.Filters f = intent.filters;

        if (f.years_at_bar_min != null) {
            conditions.add('Barrister_Duration_2__c >= :yearsMin');
            binds.put('yearsMin', f.years_at_bar_min);
        }
        if (f.years_at_bar_max != null) {
            conditions.add('Barrister_Duration_2__c <= :yearsMax');
            binds.put('yearsMax', f.years_at_bar_max);
        }
        if (f.gender == 'Male' || f.gender == 'Female') {
            conditions.add('Gender__c = :genderVal');
            binds.put('genderVal', f.gender);
        }
        if (intent.person_name != null) {
            conditions.add('Barrister_Name__c LIKE :nameSearch');
            binds.put('nameSearch', '%' + String.escapeSingleQuotes(intent.person_name) + '%');
        }
        for (String type : f.barrister_type) {
            if (TYPE_CONDITIONS.containsKey(type)) {
                conditions.add(TYPE_CONDITIONS.get(type));
            }
            // Unrecognised type strings are silently ignored here — they
            // should never occur since the schema enum already constrains
            // the model's output, but this keeps the query safe either way.
        }

        // Area of practice: junction object isn't a formal child relationship
        // of Contact, so filter via a semi-join subquery against it instead
        // of a parent-to-child subquery in the SELECT clause.
        String areaSemiJoin = buildAreaSemiJoin(f.areas_of_practice, binds);
        if (areaSemiJoin != null) {
            conditions.add(areaSemiJoin);
        }

        String query =
            'SELECT Id, Name , Barrister_Name__c, Barrister_Duration__c, Gender__c, Bar_Role_Date__c , Barrister_Photo_Small__c, ' +
            'QC_Date__c, Reader__c, List_Committee__c, Former_Judge__c ' +
            'FROM Contact WHERE ' + String.join(conditions, ' AND ') +
            ' LIMIT :resultLimit';
        binds.put('resultLimit', RESULT_LIMIT);
        system.debug(query);
        return Database.queryWithBinds(query, binds, AccessLevel.USER_MODE);
    }

    /**
     * Builds: Id IN (SELECT ContactId__c FROM Barrister_Practice__c WHERE
     *   (Area_of_Practice__c = :areaN [AND Sub_Area_of_Practice__c IN :subsN]) OR ...)
     * One OR-group per requested area/sub-area combination; an area with no
     * sub-areas matches any record for that area.
     */
    private static String buildAreaSemiJoin(
        List<BarristerSearchIntent.AreaFilter> areas, Map<String, Object> binds
    ) {
        if (areas.isEmpty()) return null;

        List<String> groups = new List<String>();
        Integer idx = 0;
        for (BarristerSearchIntent.AreaFilter af : areas) {
            idx++;
            String areaBind = 'area' + idx;
            binds.put(areaBind, af.area);

            if (af.sub_areas.isEmpty()) {
                groups.add('Area_of_Practice__c = :' + areaBind);
            } else {
                String subBind = 'sub' + idx;
                binds.put(subBind, af.sub_areas);
                groups.add('(Area_of_Practice__c = :' + areaBind +
                    ' AND Sub_Area_of_Practice__c IN :' + subBind + ')');
            }
        }

        return 'Id IN (SELECT ContactId__c FROM Barrister_Practice__c WHERE (' +
            String.join(groups, ' OR ') + '))';
    }

    /**
     * Drops any area/sub-area the model returned that doesn't actually exist
     * in the taxonomy (should be rare given the schema + prompt, but this is
     * the real safety net) and moves it into unmatched_terms instead.
     */
    private static void validateAreasAgainstTaxonomy(BarristerSearchIntent intent) {
        Set<String> validPairs = AreaTaxonomyBuilder.buildValidPairKeys();
        List<BarristerSearchIntent.AreaFilter> validated = new List<BarristerSearchIntent.AreaFilter>();

        for (BarristerSearchIntent.AreaFilter af : intent.filters.areas_of_practice) {
            if (!validPairs.contains(af.area + '|||')) {
                intent.unmatched_terms.add(af.area);
                continue;
            }
            List<String> validSubs = new List<String>();
            for (String sub : af.sub_areas) {
                if (validPairs.contains(af.area + '|||' + sub)) {
                    validSubs.add(sub);
                } else {
                    intent.unmatched_terms.add(af.area + ' - ' + sub);
                }
            }
            BarristerSearchIntent.AreaFilter clean = new BarristerSearchIntent.AreaFilter();
            clean.area = af.area;
            clean.sub_areas = validSubs;
            validated.add(clean);
        }
        intent.filters.areas_of_practice = validated;
    }
}