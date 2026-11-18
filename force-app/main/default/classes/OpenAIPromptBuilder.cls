/**
 * Reads system prompt templates from Static Resources and merges in dynamic
 * data. Two templates, since these are two independent prompts:
 *  - Barrister_Search_System_Prompt: general intent extraction, merges the
 *    live area-of-practice taxonomy at {{AREA_TAXONOMY_JSON}}.
 *  - Barrister_Profile_QA_System_Prompt: grounded single-barrister Q&A,
 *    merges that one barrister's profile data at {{BARRISTER_PROFILE_JSON}}.
 */
public without sharing class OpenAIPromptBuilder {
    @TestVisible private static final String SEARCH_RESOURCE_NAME = 'Barrister_Search_System_Prompt';
    @TestVisible private static final String TAXONOMY_TOKEN = '{{AREA_TAXONOMY_JSON}}';
    @TestVisible private static final String PROFILE_QA_RESOURCE_NAME = 'Barrister_Profile_QA_System_Prompt';
    @TestVisible private static final String PROFILE_TOKEN = '{{BARRISTER_PROFILE_JSON}}';

    public static String buildSystemPrompt() {
        String template = getTemplate(SEARCH_RESOURCE_NAME);
        String taxonomyJson = AreaTaxonomyBuilder.buildTaxonomyJson();
        if (!template.contains(TAXONOMY_TOKEN)) {
            throw new PromptBuildException(
                'Static Resource "' + SEARCH_RESOURCE_NAME + '" is missing the ' + TAXONOMY_TOKEN + ' token.'
            );
        }
        return template.replace(TAXONOMY_TOKEN, taxonomyJson);
    }
    public static String buildProfileAnswerSystemPrompt(Map<String, Object> barristerProfile) {
        String template = getTemplate(PROFILE_QA_RESOURCE_NAME);
        String profileJson = JSON.serialize(barristerProfile);

        if (!template.contains(PROFILE_TOKEN)) {
            throw new PromptBuildException(
                'Static Resource "' + PROFILE_QA_RESOURCE_NAME + '" is missing the ' + PROFILE_TOKEN + ' token.'
            );
        }
        return template.replace(PROFILE_TOKEN, profileJson);
    }
    @TestVisible
    private static String getTemplate(String resourceName) {
        List<StaticResource> resources = [
            SELECT Body FROM StaticResource
            WHERE Name = :resourceName
            LIMIT 1
        ];
        if (resources.isEmpty()) {
            throw new PromptBuildException(
                'Static Resource "' + resourceName + '" not found.'
            );
        }
        return resources[0].Body.toString();
    }

    public class PromptBuildException extends Exception {}
}