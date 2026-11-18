/**
 * Builds the {mainArea, subAreas[]} taxonomy JSON straight from Salesforce data,
 * so the AI prompt always reflects your current picklist/object values with no
 * manual JSON file to keep in sync.
 *
 * ASSUMPTION (adjust to your real schema): Area_of_Practice__c has
 *   Main_Area__c (Text)  - the parent area, e.g. "Commercial"
 *   Sub_Area__c  (Text)  - blank/null for a main-area-only record
 * One row per sub-area, plus one row per main area with Sub_Area__c blank
 * (needed so areas with zero sub-areas, like "Agricultural Law", still appear).
 */
public without sharing class AreaTaxonomyBuilder {

    public static String buildTaxonomyJson() {
        return JSON.serialize(buildTaxonomyList());
    }

    public static List<Map<String, Object>> buildTaxonomyList() {
        Map<String, List<String>> byMainArea = new Map<String, List<String>>();

        for (Area_of_Practice__c aop : [
            SELECT Area_of_Practices__c, Name
            FROM Area_of_Practice__c
        ]) {
            if (!byMainArea.containsKey(aop.Area_of_Practices__c)) {
                byMainArea.put(aop.Area_of_Practices__c, new List<String>());
            }
            if (String.isNotBlank(aop.Name)) {
                byMainArea.get(aop.Area_of_Practices__c).add(aop.Name);
            }
        }

        List<Map<String, Object>> taxonomy = new List<Map<String, Object>>();
        List<String> mainAreas = new List<String>(byMainArea.keySet());
        mainAreas.sort();
        for (String mainArea : mainAreas) {
            taxonomy.add(new Map<String, Object>{
                'mainArea' => mainArea,
                'subAreas' => byMainArea.get(mainArea)
            });
        }
        return taxonomy;
    }

    /** Flat set of every valid "mainArea|||subArea" pair, for Apex-side validation later. */
    public static Set<String> buildValidPairKeys() {
        Set<String> keys = new Set<String>();
        for (Map<String, Object> entry : buildTaxonomyList()) {
            String mainArea = (String) entry.get('mainArea');
            keys.add(mainArea + '|||');
            for (String subArea : (List<String>) entry.get('subAreas')) {
                keys.add(mainArea + '|||' + subArea);
            }
        }
        return keys;
    }
}