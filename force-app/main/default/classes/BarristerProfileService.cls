/**
 * Resolves a barrister by name and assembles their full profile — every
 * fact this candidate has on record — as plain, friendly-labelled data.
 * This is what gets fed into the second, grounded OpenAI call so it can
 * answer open-ended questions about one specific person using only real data.
 */
public without sharing class BarristerProfileService {

    public static List<Contact> findBarristers(String name) {
        if (String.isBlank(name)) return new List<Contact>();

        return [
            SELECT Id, Barrister_Name__c, Barrister_Duration__c, Barrister_Duration_2__c, Gender__c,
                   QC_Date__c, Reader__c, List_Committee__c,
                   Nationally_Accredited_Mediator__c, Accredited_as_Mediator__c,
                   Advanced_mediator__c, Arbitration_Qualifications__c, Former_Judge__c
            FROM Contact
            WHERE RecordType.DeveloperName = 'Barrister'
              AND Barrister_Name__c LIKE :('%' + String.escapeSingleQuotes(name) + '%')
            WITH SECURITY_ENFORCED
            LIMIT 5
        ];
    }

    /** Builds a plain, friendly-labelled profile — no raw API names leak into the AI prompt. */
    public static Map<String, Object> buildProfile(Contact barrister) {
        Map<String, Object> profile = new Map<String, Object>{
            'name' => barrister.Barrister_Name__c,
            'yearsAtTheBar' => barrister.Barrister_Duration__c,
            'gender' => barrister.Gender__c,
            'isSilk' => barrister.QC_Date__c != null,
            'isJunior' => barrister.QC_Date__c == null,
            'isReader' => barrister.Reader__c == true,
            'isListCommittee' => barrister.List_Committee__c == true,
            'isFormerJudge' => barrister.Former_Judge__c == true,
            'isArbitrator' => barrister.Arbitration_Qualifications__c != null,
            'isAccreditedMediator' =>
                barrister.Nationally_Accredited_Mediator__c != null
                || barrister.Accredited_as_Mediator__c != null
                || barrister.Advanced_mediator__c != null,
            'isAdvancedMediator' => barrister.Advanced_mediator__c != null,
            'isSeniorBarrister' =>
                barrister.Barrister_Duration_2__c != null && barrister.Barrister_Duration_2__c >= 10,
            'areasOfPractice' => areasOfPractice(barrister.Id)
        };
        return profile;
    }

    private static List<Map<String, String>> areasOfPractice(Id contactId) {
        List<Map<String, String>> areas = new List<Map<String, String>>();
        for (Barrister_Practice__c bp : [
            SELECT Area_of_Practice__c, Sub_Area_of_Practice__c
            FROM Barrister_Practice__c
            WHERE ContactId__c = :contactId
            WITH SECURITY_ENFORCED
        ]) {
            areas.add(new Map<String, String>{
                'area' => bp.Area_of_Practice__c,
                'subArea' => bp.Sub_Area_of_Practice__c
            });
        }
        return areas;
    }
}