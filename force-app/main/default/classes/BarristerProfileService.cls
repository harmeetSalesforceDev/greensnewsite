/**
 * Resolves a barrister by name and assembles their full profile — every
 * fact this candidate has on record — as plain, friendly-labelled data.
 * This is what gets fed into the second, grounded OpenAI call so it can
 * answer open-ended questions about one specific person using only real data.
 */
public with sharing class BarristerProfileService {

    public class Areas{
        @AuraEnabled public String mainArea;
        @AuraEnabled public List<String> subArea;
    }
    
    @AuraEnabled(cacheable=true)
    public static Map<String, Object> findBarristers(String recordId) {
        try{
            if (String.isBlank(recordId)) {
                throw new AuraHandledException('RecordId not found');
            }   
            List<Contact> conList = [SELECT Id, Barrister_Name__c, Barrister_Duration__c, Barrister_Duration_2__c, Gender__c,
                   QC_Date__c, Reader__c, List_Committee__c,
                   Nationally_Accredited_Mediator__c, Accredited_as_Mediator__c,
                   Advanced_mediator__c, Arbitration_Qualifications__c, Former_Judge__c,
                   Short_BIO__c
            FROM Contact
            WHERE RecordType.DeveloperName = 'Barrister'
              AND Id =:recordId
            WITH SECURITY_ENFORCED
            LIMIT 1];

            if(conList.size() == 0){ throw new AuraHandledException('Record not found'); }
            Map<String, Object> response = buildProfile(conList[0]);
            return response;

        } catch (Exception e) {
            throw new AuraHandledException(e.getMessage() + ' ' + e.getLineNumber());
        }
    }

    /** Builds a plain, friendly-labelled profile — no raw API names leak into the AI prompt. */
    public static Map<String, Object> buildProfile(Contact barrister) {
        Map<String, Object> profile = new Map<String, Object>{  
            'id' => barrister.Id,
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
            'shortBio' => cleanBio(barrister.Short_BIO__c),
            'areasOfPractice' => areasOfPractice(barrister.Id)
        };
        return profile;
    }

    /**
     * Short_BIO__c may be a rich text field, so strip any HTML before it goes
     * into the AI prompt. Returns null (not an empty string) when there is no
     * bio, so the key is simply "no bio on record" to the model.
     */
    private static String cleanBio(String rawBio) {
        if (String.isBlank(rawBio)) return null;
        String cleaned = rawBio.stripHtmlTags()
            .replace('&nbsp;', ' ')
            .replace('&amp;', '&')
            .trim();
        return String.isBlank(cleaned) ? null : cleaned;
    }

    private static List<Areas> areasOfPractice(Id contactId) {
        List<Areas> relatedAreas = new List<Areas>();
        Map<String, List<String>> areas = new Map<String, List<String>>();
        for (Barrister_Practice__c bp : [
            SELECT Area_of_Practice__c, Sub_Area_of_Practice__c
            FROM Barrister_Practice__c
            WHERE ContactId__c =:contactId
            WITH USER_MODE
        ]) {

            if (areas.containsKey(bp.Area_of_Practice__c)) {
                List<String> subAreas = areas.get(bp.Area_of_Practice__c);
                subAreas.add(bp.Sub_Area_of_Practice__c);
            } else {

                List<String> subAreas = new List<String>();
                if(bp.Area_of_Practice__c != bp.Sub_Area_of_Practice__c){ subAreas.add(bp.Sub_Area_of_Practice__c); }
                areas.put(bp.Area_of_Practice__c, subAreas);
            }
        }

        For(String key : areas.keySet()){
            Areas ar = new Areas();
            ar.mainArea = key;
            ar.subArea = areas.get(key);
            relatedAreas.add(ar);
        }

        return relatedAreas;
        
    }
}