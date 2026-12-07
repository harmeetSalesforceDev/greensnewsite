/**
 * Data for the expertise detail page (glExpertiseDetail):
 *  1. the area of practice name (Area_of_Practices__c) for the record Id
 *  2. its sub areas: records with the same Area_of_Practices__c value and Main_Area__c = false
 */
public without sharing class GlExpertiseDetailController {
    public class SubArea {
        @AuraEnabled public String id;
        @AuraEnabled public String name;

        public SubArea(Area_of_Practice__c a) {
            this.id = a.Id;
            this.name = a.Name;
        }
    }

    public class ExpertiseDetail {
        @AuraEnabled public String id;
        @AuraEnabled public String name;
        @AuraEnabled public String description;
        @AuraEnabled public List<SubArea> subAreas = new List<SubArea>();
        
    }

    @AuraEnabled(cacheable=true)
    public static ExpertiseDetail getExpertiseDetail(Id recordId) {
        List<Area_of_Practice__c> found = [
            SELECT Id, Description__c , Area_of_Practices__c
            FROM Area_of_Practice__c
            WHERE Id = :recordId
            WITH USER_MODE
            LIMIT 1
        ];
        if (found.isEmpty()) {
            throw new AuraHandledException('Area of practice not found.');
        }

        String areaOfPractice = found[0].Area_of_Practices__c;

        ExpertiseDetail result = new ExpertiseDetail();
        result.id = found[0].Id;
        result.name = areaOfPractice;
        result.description = found[0].Description__c;

        for (Area_of_Practice__c a : [
            SELECT Id, Area_of_Practices__c, Name
            FROM Area_of_Practice__c
            WHERE Area_of_Practices__c = :areaOfPractice AND Main_Area__c = false
            WITH USER_MODE
            ORDER BY Name
        ]) {
            result.subAreas.add(new SubArea(a));
        }
        return result;
    }
}