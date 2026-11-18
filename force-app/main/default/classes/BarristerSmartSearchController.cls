/**
 * @AuraEnabled entry point for the LWC search component.
 *
 * No server-side session state (no Platform Cache). The LWC owns the full
 * chat transcript and sends it in full, oldest-first, on every call — the
 * current question is the LAST entry in `conversation`.
 *
 * Flow:
 *  1. OpenAIIntentDetector (small, dedicated call) classifies the latest
 *     message and, for fact_lookup, resolves the barrister's name from the
 *     transcript. Its query_type is authoritative for the rest of the flow.
 *  2. Routing:
 *      - fact_lookup + name  -> resolve the barrister, then a SECOND,
 *        separately-grounded OpenAI call (OpenAIBarristerProfileAnswerer)
 *        using only that person's real data.
 *      - fact_lookup, no name -> ask which barrister they mean.
 *      - unrelated           -> scope message, no further OpenAI call.
 *      - search / out_of_scope -> OpenAIQueryInterpreter extracts filters
 *        (the heavy, taxonomy-carrying prompt only runs here), then
 *        BarristerSearchService / BarristerResponseBuilder.
 */
public without sharing class BarristerSmartSearchController {

    /** Matches the {role, content} shape the LWC sends for each transcript entry. */
    public class ConversationTurn {
        @AuraEnabled public String role{get;set;} // "user" | "assistant"
        @AuraEnabled public String content{get;set;}
    }

    public class SmartSearchResponse {
        @AuraEnabled public String message;
        @AuraEnabled public List<Contact> barristers;
        @AuraEnabled public String queryType;
        @AuraEnabled public String searchIntent;
        @AuraEnabled public Integer barristerCount;
    }

    /**
     * conversation: full chat transcript, oldest first, current question as
     * the last entry. Pass just that one entry on the very first message of
     * a chat session.
     */
    @AuraEnabled
    public static SmartSearchResponse search(List<ConversationTurn> conversation) {
        try {
            system.debug('BarristerSmartSearchController.search — received conversation: ' + JSON.serialize(conversation));
            if (conversation == null || conversation.isEmpty()) {
                throw new IllegalArgumentException('conversation must contain at least the current question.');
            }

            List<Map<String, String>> history = toMapList(conversation);
            String latestQuestion = conversation[conversation.size() - 1].content;

            // Step 1: centralised intent detection
            OpenAIIntentDetector.IntentResult detected = OpenAIIntentDetector.detect(history);
            System.debug('BarristerSmartSearchController — detected intent: ' + JSON.serialize(detected));

            // Step 2: route on the detected intent
            if (detected.query_type == 'fact_lookup') {
                if (String.isBlank(detected.person_name)) {
                    return buildNeedsBarristerNameResponse();
                }
                return buildProfileAnswerResponse(detected.person_name, latestQuestion);
            }

            if (detected.query_type == 'unrelated') {
                BarristerSearchIntent unrelatedIntent = new BarristerSearchIntent();
                unrelatedIntent.query_type = 'unrelated';
                return buildResponse(unrelatedIntent);
            }

            // search / out_of_scope: full filter extraction. The detector stays
            // authoritative on query_type even if this call classifies differently.
            BarristerSearchIntent intent = OpenAIQueryInterpreter.interpretConversation(history);
            intent.query_type = detected.query_type;
            return buildResponse(intent);
        } catch (Exception e) {
            return errorResponse(e);
        }
    }

    private static List<Map<String, String>> toMapList(List<ConversationTurn> conversation) {
        List<Map<String, String>> history = new List<Map<String, String>>();
        for (Integer i = 0; i < conversation.size(); i++) {
            ConversationTurn turn = conversation[i];
            if (String.isBlank(turn.role) || (turn.role != 'user' && turn.role != 'assistant')) {
                throw new IllegalArgumentException(
                    'conversation[' + i + '] has an invalid role: "' + turn.role +
                    '" — must be exactly "user" or "assistant". content was: "' + turn.content + '"'
                );
            }
            if (turn.content == null) {
                throw new IllegalArgumentException('conversation[' + i + '] has null content.');
            }
            history.add(new Map<String, String>{ 'role' => turn.role, 'content' => turn.content });
        }
        System.debug('BarristerSmartSearchController.toMapList — sending: ' + JSON.serialize(history));
        return history;
    }

    private static SmartSearchResponse buildNeedsBarristerNameResponse() {
        SmartSearchResponse response = new SmartSearchResponse();
        response.queryType = 'fact_lookup';
        response.barristers = new List<Contact>();
        response.message = 'Which barrister would you like to know about? Please include their name.';
        return response;
    }

    private static SmartSearchResponse buildProfileAnswerResponse(
        String personName, String latestQuestion
    ) {
        SmartSearchResponse response = new SmartSearchResponse();
        response.queryType = 'fact_lookup';
        response.barristers = new List<Contact>();

        List<Contact> matches = BarristerProfileService.findBarristers(personName);

        if (matches.isEmpty()) {
            response.message = 'I couldn\'t find a barrister named "' + personName +
                '" in our records. Could you check the spelling?';
            return response;
        }
        if (matches.size() > 1) {
            List<String> names = new List<String>();
            for (Contact c : matches) names.add(c.Barrister_Name__c);
            response.barristers = matches;
            response.message = 'I found more than one match: ' + String.join(names, ', ') +
                '. Could you clarify which one you mean?';
            return response;
        }

        Contact barrister = matches[0];
        response.barristers.add(barrister);

        Map<String, Object> profile = BarristerProfileService.buildProfile(barrister);
        OpenAIBarristerProfileAnswerer.AnswerResult result =
            OpenAIBarristerProfileAnswerer.answer(latestQuestion, profile);

        response.message = result.answer;
        return response;
    }

    private static SmartSearchResponse buildResponse(BarristerSearchIntent intent) {
        List<Contact> results = new List<Contact>();
        if (intent.query_type == 'search') {
            BarristerSearchService.SearchResult sr = BarristerSearchService.execute(intent);
            results = sr.barristers;
            intent = sr.intent; // may have amended unmatched_terms from validation
        }

        SmartSearchResponse response = new SmartSearchResponse();
        response.queryType = intent.query_type;
        response.message = BarristerResponseBuilder.build(intent, results);
        response.searchIntent = JSON.serialize(intent);
        response.barristerCount = results.size();
        response.barristers = results;
        return response;
    }

    private static SmartSearchResponse errorResponse(Exception e) {
        SmartSearchResponse response = new SmartSearchResponse();
        response.queryType = 'error';
        response.barristers = new List<Contact>();
        response.message = 'Sorry, something went wrong with that search. Please try again.';
        System.debug(LoggingLevel.ERROR, 'BarristerSmartSearchController error: ' + e.getMessage() + '\n' + e.getStackTraceString());
        return response;
    }
}