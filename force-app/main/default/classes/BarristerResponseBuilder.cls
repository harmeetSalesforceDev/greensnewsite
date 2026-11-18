/**
 * Builds the user-facing message. Deliberately template-based, not a second
 * AI call: it can only ever state what Apex actually found, so it cannot
 * invent facts about a barrister or imply a recommendation/ranking.
 */
public without sharing class BarristerResponseBuilder {

    public static String build(BarristerSearchIntent intent, List<Contact> results) {
        if (intent.query_type == 'unrelated') {
            return scopeMessage();
        }

        if (intent.query_type == 'out_of_scope') {
            String base = 'I can help you find barristers matching specific criteria, ' +
                'but I\'m not able to advise on which barrister to choose or comment on your case.';
            Boolean hasOtherCriteria = !intent.filters.areas_of_practice.isEmpty()
                || !intent.filters.barrister_type.isEmpty()
                || intent.filters.gender != null
                || intent.filters.years_at_bar_min != null
                || intent.filters.years_at_bar_max != null;
            return base + (hasOtherCriteria
                ? ' I did notice some other criteria in your message — want me to search on those instead?'
                : ' Would you like me to search based on the type of matter instead?');
        }

        if (results.isEmpty()) {
            String msg = 'I couldn\'t find any barristers matching that.';
            msg += unmatchedSuffix(intent);
            return msg + ' Want to try different criteria?';
        }

        List<String> names = new List<String>();
        for (Contact c : results) {
            names.add(c.Barrister_Name__c);
        }
        String intro = results.size() == 1
            ? 'Here is a barrister matching that: '
            : 'Here are ' + results.size() + ' barristers matching that: ';

        String response = intro + String.join(names, ', ') + '.';
        response += unmatchedSuffix(intent);
        return response + ' Would you like to narrow this further?';
    }

    private static String unmatchedSuffix(BarristerSearchIntent intent) {
        if (intent.unmatched_terms.isEmpty()) return '';
        return ' Note: I couldn\'t match "' + String.join(intent.unmatched_terms, '", "') +
            '" to anything in our system — happy to search differently if that was important.';
    }

    private static String scopeMessage() {
        return 'I\'m the Greens List barrister search — I can help you find barristers by ' +
            'name, seniority, years at the bar, gender, accreditations (like Silk, Reader, ' +
            'Mediator, Arbitrator), or area of practice. Try asking something like "find a ' +
            'female Silk in family law" or "who handles insurance disputes with 10+ years experience".';
    }
}