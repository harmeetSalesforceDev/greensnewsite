/**
 * Main areas of practice for the expertise listing page (glExpertiseListing).
 */
public without sharing class GlExpertiseController {
    public class MainArea {
        @AuraEnabled public String id;
        @AuraEnabled public String name;
        @AuraEnabled public String description;
        @AuraEnabled public Integer subAreaCount;

        public MainArea(Area_of_Practice__c a) {
            this.id = a.Id;
            this.name = a.Area_of_Practices__c;
            this.description = a.Description__c;
            this.subAreaCount = a.Barrister_Practices__r == null ? 0 : a.Barrister_Practices__r.size();
        }
    }

    @AuraEnabled(cacheable=true)
    public static List<MainArea> getMainAreas() {
        List<MainArea> result = new List<MainArea>();
        for (Area_of_Practice__c a : [
            SELECT Id, Area_of_Practices__c, Description__c, (SELECT Id FROM Barrister_Practices__r)
            FROM Area_of_Practice__c
            WHERE Main_Area__c = true
        ]) {
            result.add(new MainArea(a));
        }
        return result; // the component sorts them by name
    }
}