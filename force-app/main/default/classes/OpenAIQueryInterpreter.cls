/**
 * Calls OpenAI's chat completions endpoint with structured outputs enabled and
 * returns a parsed BarristerSearchIntent. The model only ever returns JSON
 * matching SCHEMA below — Apex is the only thing that turns that into a query.
 *
 * SETUP REQUIRED:
 * 1. Named Credential called "OpenAI_API" pointing to https://api.openai.com,
 *    with the Authorization: Bearer <key> header configured on the credential
 *    (so no key ever appears in Apex code).
 * 2. Static Resource "Barrister_Search_System_Prompt" (see OpenAIPromptBuilder).
 * 3. Remote Site Setting / Named Credential covers CSP as needed for callouts.
 */
public without sharing class OpenAIQueryInterpreter {

    private static final String NAMED_CREDENTIAL = 'callout:OpenAI/v1/chat/completions';
    private static final String MODEL = 'gpt-5-mini';

    // Kept as a raw JSON string and parsed once, so the schema definition here
    // stays a straight copy-paste of whatever you validated in Postman.
    private static final String SCHEMA_JSON = '{'
        + '"name":"barrister_search_intent",'
        + '"strict":true,'
        + '"schema":{'
        + '"type":"object",'
        + '"properties":{'
        + '"query_type":{"type":"string","enum":["search","fact_lookup","out_of_scope","unrelated"]},'
        + '"person_name":{"type":["string","null"]},'
        + '"filters":{"type":"object","properties":{'
        + '"years_at_bar_min":{"type":["number","null"]},'
        + '"years_at_bar_max":{"type":["number","null"]},'
        + '"gender":{"type":["string","null"],"enum":["Male","Female",null]},'
        + '"barrister_type":{"type":"array","items":{"type":"string","enum":'
        +     '["Silk","Reader","List Committee","Junior","Accredited Mediator",'
        +     '"Advanced Mediator","Arbitrator","Former Judge","Senior Barrister"]}},'
        + '"areas_of_practice":{"type":"array","items":{"type":"object","properties":{'
        +     '"area":{"type":"string"},'
        +     '"sub_areas":{"type":"array","items":{"type":"string"}}},'
        +     '"required":["area","sub_areas"],"additionalProperties":false}}},'
        + '"required":["years_at_bar_min","years_at_bar_max","gender","barrister_type","areas_of_practice"],'
        + '"additionalProperties":false},'
        + '"attribute_asked":{"type":["string","null"]},'
        + '"unmatched_terms":{"type":"array","items":{"type":"string"}}},'
        + '"required":["query_type","person_name","filters","attribute_asked","unmatched_terms"],'
        + '"additionalProperties":false}'
        + '}';

    /** Single-turn interpretation (no conversation history). */
    public static BarristerSearchIntent interpret(String userQuery) {
        return interpret(userQuery, new List<Map<String, String>>());
    }

    /**
     * priorTurns: list of {"role": "user"|"assistant", "content": "..."} maps,
     * oldest first, NOT including the current question.
     */
    public static BarristerSearchIntent interpret(String userQuery, List<Map<String, String>> priorTurns) {
        List<Map<String, String>> conversation = new List<Map<String, String>>(priorTurns);
        conversation.add(new Map<String, String>{ 'role' => 'user', 'content' => userQuery });
        return interpretConversation(conversation);
    }

    /**
     * fullConversation: the LWC's full chat transcript as-is, oldest first,
     * with the current question already included as the LAST entry
     * (role "user"). This is what the LWC sends on every turn — no server
     * side session/cache involved, the client owns the transcript.
     */
    public static BarristerSearchIntent interpretConversation(List<Map<String, String>> fullConversation) {
        List<Map<String, String>> messages = new List<Map<String, String>>();
        messages.add(new Map<String, String>{
            'role' => 'system',
            'content' => OpenAIPromptBuilder.buildSystemPrompt()
        });
        messages.addAll(fullConversation);
        return parseResponse(OpenAICallout.callOpenAI(messages , SCHEMA_JSON));
    }

    private static BarristerSearchIntent parseResponse(String rawBody) {
        Map<String, Object> parsed = (Map<String, Object>) JSON.deserializeUntyped(rawBody);
        List<Object> choices = (List<Object>) parsed.get('choices');
        if (choices == null || choices.isEmpty()) {
            throw new OpenAICalloutException('OpenAI response had no choices: ' + rawBody);
        }
        Map<String, Object> firstChoice = (Map<String, Object>) choices[0];
        Map<String, Object> message = (Map<String, Object>) firstChoice.get('message');
        String content = (String) message.get('content');

        try {
            return (BarristerSearchIntent) JSON.deserialize(content, BarristerSearchIntent.class);
        } catch (Exception e) {
            throw new OpenAICalloutException('Could not parse structured intent JSON: ' + content);
        }
    }

    public class OpenAICalloutException extends Exception {}
}