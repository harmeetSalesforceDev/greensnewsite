@IsTest
private class GlExpertiseDetailControllerTest {
    private static Id mainId;

    @TestSetup
    static void setup() {
        Area_of_Practice__c main = new Area_of_Practice__c(Name = 'Test Area', Main_Area__c = true);
        main.put('Area_of_Practices__c', 'Test Area');
        insert main;

        Area_of_Practice__c sub = new Area_of_Practice__c(Name = 'Sub One', Main_Area__c = false);
        sub.put('Area_of_Practices__c', 'Test Area');
        insert sub;

        Area_of_Practice__c other = new Area_of_Practice__c(Name = 'Other Sub', Main_Area__c = false);
        other.put('Area_of_Practices__c', 'Different Area');
        insert other;
    }

    @IsTest
    static void returnsNameAndSubAreas() {
        Id recordId = [SELECT Id FROM Area_of_Practice__c WHERE Main_Area__c = true LIMIT 1].Id;

        GlExpertiseDetailController.ExpertiseDetail detail = GlExpertiseDetailController.getExpertiseDetail(recordId);

        System.assertEquals('Test Area', detail.name);
        System.assertEquals(1, detail.subAreas.size(), 'Only sub areas of the same area');
        System.assertEquals('Sub One', detail.subAreas[0].name);
    }

    @IsTest
    static void throwsWhenNotFound() {
        Id missing = [SELECT Id FROM Area_of_Practice__c LIMIT 1].Id;
        delete [SELECT Id FROM Area_of_Practice__c WHERE Id = :missing];
        try {
            GlExpertiseDetailController.getExpertiseDetail(missing);
            System.assert(false, 'Expected an exception');
        } catch (AuraHandledException e) {
            System.assert(true);
        }
    }
}