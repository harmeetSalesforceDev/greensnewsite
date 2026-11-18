/**
 * Wrapper classes matching the OpenAI structured-output JSON schema.
 * Property names intentionally match the schema keys exactly (snake_case)
 * so JSON.deserialize maps them automatically with no custom logic.
 */
public without sharing class BarristerSearchIntent {
    public String query_type;          // "search" | "fact_lookup" | "out_of_scope" | "unrelated"
    public String person_name;         // null unless a specific barrister was named
    public Filters filters;
    public String attribute_asked;     // populated for fact_lookup
    public List<String> unmatched_terms;

    public BarristerSearchIntent() {
        this.filters = new Filters();
        this.unmatched_terms = new List<String>();
    }

    public class Filters {
        public Decimal years_at_bar_min;
        public Decimal years_at_bar_max;
        public String gender;                  // "Male" | "Female" | null
        public List<String> barrister_type;    // Silk, Reader, List Committee, Junior,
                                                // Accredited Mediator, Advanced Mediator,
                                                // Arbitrator, Former Judge
        public List<AreaFilter> areas_of_practice;

        public Filters() {
            this.barrister_type = new List<String>();
            this.areas_of_practice = new List<AreaFilter>();
        }
    }

    public class AreaFilter {
        public String area;
        public List<String> sub_areas;

        public AreaFilter() {
            this.sub_areas = new List<String>();
        }
    }

    /** Deep-ish clone used when merging a refinement turn onto a previous search. */
    public BarristerSearchIntent cloneIntent() {
        BarristerSearchIntent copy = (BarristerSearchIntent) JSON.deserialize(
            JSON.serialize(this), BarristerSearchIntent.class
        );
        return copy;
    }
}