public without sharing class GlBarristerSearch {

    public static final String NONE = '-None-';

    private static final Map<String, String> BARRISTER_TYPE_FILTERS = new Map<String, String>{
        'Silk'                => ' AND QC_Date__c != null',
        'Reader'              => ' AND Reader__c = true',
        'List Committee'      => ' AND List_Committee__c = true',
        'Junior'              => ' AND QC_Date__c = null',
        'Accredited Mediator' => ' AND (Nationally_Accredited_Mediator__c != null OR Accredited_as_Mediator__c != null OR Advanced_mediator__c != null)',
        'Advanced Mediator'   => ' AND Advanced_mediator__c != null',
        'Arbitrator'          => ' AND Arbitration_Qualifications__c != null',
        'Former Judge'        => ' AND Former_Judge__c = true',
        'Reader Page'         => ' AND (Reader__c = true OR Readers_Course__c = true) ',
        'Readers Course'      => ' AND Readers_Course__c = true ',
        'Senior'              => ' AND Barrister_Duration_2__c >= 10',
        'Mediators Page'      => ' AND (Nationally_Accredited_Mediator__c != null OR Accredited_as_Mediator__c != null OR Advanced_mediator__c != null OR Advanced_mediator__c != null OR Former_Judge__c = true OR Arbitration_Qualifications__c != null ) '
    };

    
    public class BarristerObj {
        @AuraEnabled public List<String> barristename { get; set; }
        @AuraEnabled public List<String> areaOfPractice { get; set; }
        @AuraEnabled public String seniority { get; set; }
        @AuraEnabled public String barristerType { get; set; }
        @AuraEnabled public String gender { get; set; }
        @AuraEnabled public String az { get; set; }
        @AuraEnabled public String keyword { get; set; }
        // This below isused only for Ask Greens Component
        @AuraEnabled public List<String> areaOfPracticeAsk { get; set; } 
        @AuraEnabled public List<String> barristerTypes { get; set; }
        @AuraEnabled public Integer minimumYearsAtBar { get; set; }
        @AuraEnabled public Integer maximumYearsAtBar { get; set; }
        @AuraEnabled public Integer exactYearsAtBar { get; set; }

        public BarristerObj() {
            this.barristename = new List<String>();
            this.areaOfPractice = new List<String>();
            this.seniority = NONE;
            this.barristerType = NONE;
            this.gender = '';
            this.az = NONE;
            this.keyword = '';
            this.areaOfPracticeAsk = new List<String>();
            this.barristerTypes = new List<String>();
            this.minimumYearsAtBar = null;
            this.maximumYearsAtBar = null;
            this.exactYearsAtBar = null;
        }
    }

    @AuraEnabled
    public static List<Contact> getInitialFilters(String jsonString) {
        try {
            
            BarristerObj filter = new BarristerObj();
            filter = String.isBlank(jsonString)
                ? new BarristerObj()
                : (BarristerObj) JSON.deserialize(jsonString, BarristerObj.class);

            // Dynamic SOQL can only bind simple local variables (not filter.xxx)
            List<String> barristerNames = filter.barristename;
            List<String> areaIds = filter.areaOfPractice; // Area_of_Practice__c record Ids
            List<String> areaIdsAsk = filter.areaOfPracticeAsk; // Area_of_Practice__c record Ids for Ask Greens
            String seniorityValue = 'Years at the bar ' + filter.seniority;
            String azPattern = filter.az + '%';
            String genderValue = filter.gender;
            Set<Id> keywordIds = new Set<Id>();
            Integer minimumYearsAtBar = filter.minimumYearsAtBar;
            Integer maximumYearsAtBar = filter.maximumYearsAtBar;   
            Integer exactYearsAtBar = filter.exactYearsAtBar;
            List<String> barristerTypes = filter.barristerTypes;

            String query =
                'SELECT Id, Name, Barrister_Photo_Small__c, Bar_Role_Date__c, QC_Date__c ' +
                'FROM Contact ' +
                'WHERE RecordType.DeveloperName = \'Barrister\' AND Deactivate__c = false';

            // barristename holds NAMES, so compare to Name (not Id)
            if (barristerNames != null && !barristerNames.isEmpty()) {
                query += ' AND Name IN :barristerNames';
            }

            // areaOfPractice now holds Area_of_Practice__c record Ids
            if (areaIds != null && !areaIds.isEmpty()) {
                query += ' AND Id IN (SELECT ContactId__c FROM Barrister_Practice__c WHERE Area_of_Practice_Id__c IN :areaIds)';
            }

            if (isSelected(filter.seniority)) {
                query += ' AND Years_Range_formula__c = :seniorityValue';
            }

            if (isSelected(filter.az)) {
                query += ' AND LastName LIKE :azPattern';
            }

            if (isSelected(filter.gender)) {
                query += ' AND Gender__c = :genderValue';
            }

            if (minimumYearsAtBar != null) {
                query += ' AND Barrister_Duration_2__c >= :minimumYearsAtBar';
            }

            if (maximumYearsAtBar != null) {
                query += ' AND Barrister_Duration_2__c <= :maximumYearsAtBar';
            }

            if (exactYearsAtBar != null) {
                query += ' AND Barrister_Duration_2__c = :exactYearsAtBar';
            }

            if(areaIdsAsk != null && !areaIdsAsk.isEmpty()) {
                Set<Id> contactIds = new Set<Id>();
                for (AggregateResult result : [
                        SELECT ContactId__c
                        FROM Barrister_Practice__c
                        WHERE Area_of_Practice_Id__c IN :areaIdsAsk GROUP BY ContactId__c
                        HAVING COUNT(Id) = :areaIdsAsk.size()
                ]) {
                    contactIds.add((Id) result.get('ContactId__c'));
                }
                query += ' AND Id IN :contactIds';
            }

            String typeClause = BARRISTER_TYPE_FILTERS.get(filter.barristerType);
            if (typeClause != null) {
                query += typeClause;
            }

            // For Ask Greens, multiple barrister types can be selected, so add a clause for each one.
            if (barristerTypes != null) {
                for (String type : barristerTypes) {
                    if (BARRISTER_TYPE_FILTERS.containsKey(type)) {
                        query += BARRISTER_TYPE_FILTERS.get(type);
                    }
                } 
            }

            // Profile__c is a rich text area (cannot be filtered in SOQL), so find the Ids with SOSL first
            if (String.isNotBlank(filter.keyword)) {
                keywordIds = searchProfileContactIds(filter.keyword);
                if (keywordIds.isEmpty()) {
                    return new List<Contact>(); // keyword matched nobody
                }
                query += ' AND Id IN :keywordIds';
            }

            query += ' ORDER BY LastName, FirstName LIMIT 2000';
            return Database.query(query);
        } catch (Exception e) {
            System.debug('Error in getInitialFilters: ' + e.getMessage());
            throw new AuraHandledException(e.getMessage() + ' ' + e.getLineNumber());
        }
    }

    /**
     * SOSL search for the keyword (Profile__c is a rich text area).
     * Returns the Ids of active Barrister contacts that match.
     * SOSL cannot be limited to one field; "IN ALL FIELDS" searches every searchable text field,
     * including Profile__c.
     */
    public static Set<Id> searchProfileContactIds(String keyword) {
        String soslTerm = buildSoslTerm(keyword);
        if (soslTerm == null) {
            return new Set<Id>();
        }

        List<List<SObject>> found = [
            FIND :soslTerm
            IN ALL FIELDS
            RETURNING Contact(Id WHERE RecordType.DeveloperName = 'Barrister' AND Deactivate__c = false)
            LIMIT 2000
        ];

        return new Map<Id, SObject>(found[0]).keySet();
    }

    /**
     * Cleans the keyword for SOSL: reserved characters are removed and the words are joined with AND.
     * "tax (law)" -> "tax AND law". Returns null if fewer than 2 characters remain (SOSL minimum).
     */
    @TestVisible
    private static String buildSoslTerm(String keyword) {
        if (String.isBlank(keyword)) {
            return null;
        }
        String cleaned = keyword.replaceAll('[?&|!{}\\[\\]()^~*:\\\\"\'+\\-]', ' ').trim();
        if (String.isBlank(cleaned)) {
            return null;
        }
        List<String> words = new List<String>();
        for (String word : cleaned.split('\\s+')) {
            if (String.isNotBlank(word)) {
                words.add(word);
            }
        }
        String term = String.join(words, ' AND ');
        return cleaned.length() < 2 ? null : term;
    }

    private static Boolean isSelected(String value) {
        return String.isNotBlank(value) && value != NONE;
    }
}