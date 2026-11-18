/**
 * The second-stage OpenAI call for fact_lookup questions. Unlike
 * OpenAIQueryInterpreter (which only extracts search filters), this call's
 * system prompt is built fresh per request and embeds ONE barrister's actual
 * profile data. The model is instructed to answer only from that data, so it
 * can handle any phrasing of question about that person without needing a
 * pre-defined attribute list — while staying grounded, not free-generating.
 *
 * Stateless by design: every call is self-contained (the full profile is
 * always provided), so the caller must name the barrister in every question.
 */
public without sharing class OpenAIBarristerProfileAnswerer {

    private static final String NAMED_CREDENTIAL = 'callout:OpenAI/v1/chat/completions';
    private static final String MODEL = 'gpt-5-mini';

    private static final String SCHEMA_JSON = '{'
        + '"name":"barrister_profile_answer",'
        + '"strict":true,'
        + '"schema":{'
        + '"type":"object",'
        + '"properties":{'
        + '"answer":{"type":"string"},'
        + '"found_in_data":{"type":"boolean"}},'
        + '"required":["answer","found_in_data"],'
        + '"additionalProperties":false}'
        + '}';

    public class AnswerResult {
        public String answer;
        public Boolean found_in_data;
    }

    public static AnswerResult answer(String userQuestion, Map<String, Object> barristerProfile) {
        List<Map<String, String>> messages = new List<Map<String, String>>();
        messages.add(new Map<String, String>{ 'role' => 'system', 'content' => buildSystemPrompt(barristerProfile) });
        messages.add(new Map<String, String>{ 'role' => 'user', 'content' => userQuestion }); 
        return parseResponse(OpenAICallout.callOpenAI(messages , SCHEMA_JSON));
    }

    private static String buildSystemPrompt(Map<String, Object> profile) {
        return OpenAIPromptBuilder.buildProfileAnswerSystemPrompt(profile);
    }

    private static AnswerResult parseResponse(String rawBody) {
        Map<String, Object> parsed = (Map<String, Object>) JSON.deserializeUntyped(rawBody);
        List<Object> choices = (List<Object>) parsed.get('choices');
        if (choices == null || choices.isEmpty()) {
            throw new OpenAICalloutException('OpenAI response had no choices: ' + rawBody);
        }
        Map<String, Object> firstChoice = (Map<String, Object>) choices[0];
        Map<String, Object> message = (Map<String, Object>) firstChoice.get('message');
        String content = (String) message.get('content');

        try {
            return (AnswerResult) JSON.deserialize(content, AnswerResult.class);
        } catch (Exception e) {
            throw new OpenAICalloutException('Could not parse profile answer JSON: ' + content);
        }
    }

    public class OpenAICalloutException extends Exception {}
}