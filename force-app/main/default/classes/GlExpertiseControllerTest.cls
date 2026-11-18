@IsTest
private class GlExpertiseControllerTest {
    @IsTest
    static void returnsOnlyMainAreas() {
        insert new List<Area_of_Practice__c>{
            new Area_of_Practice__c(Name = 'Main Area', Main_Area__c = true),
            new Area_of_Practice__c(Name = 'Sub Area', Main_Area__c = false)
        };

        List<GlExpertiseController.MainArea> result = GlExpertiseController.getMainAreas();

        System.assertEquals(1, result.size(), 'Only main areas are returned');
        System.assertEquals(0, result[0].subAreaCount);
    }
}