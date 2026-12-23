import { LightningElement, api } from 'lwc';

const NONE = '-None-';

// label / value pairs exactly as specified (stray spaces trimmed)
const FIELDS = [
    {
        name: 'yearsBar',
        label: 'Years at the Bar',
        options: [
            { label: 'Choose a range', value: NONE },
            { label: '0-3 Years at the bar', value: '0-3' },
            { label: '04-07 Years at the bar', value: '04-07' },
            { label: '08-11 Years at the bar', value: '08-11' },
            { label: '12-19 Years at the bar', value: '12-19' },
            { label: '20+ Years at the bar', value: '20+' }
        ]
    },
    {
        name: 'seniority',
        label: 'Seniority',
        options: [
            { label: 'Choose seniority', value: NONE },
            { label: 'Junior', value: 'Junior' },
            { label: 'Senior', value: 'Senior' }
        ]
    },
    {
        name: 'accreditation',
        label: 'Accreditation',
        options: [
            { label: 'Choose accreditation', value: NONE },
            { label: 'List Committee', value: 'List Committee' },
            { label: 'Reader', value: 'Reader' },
            { label: 'Silk', value: 'Silk' },
            { label: 'Accredited Mediator', value: 'Accredited Mediator' },
            { label: 'Advanced Mediator', value: 'Advanced Mediator' },
            { label: 'Arbitrator', value: 'Arbitrator' },
            { label: 'Former Judge', value: 'Former Judge' }
        ]
    },
    {
        name: 'gender',
        label: 'Gender',
        options: [
            { label: 'Choose gender', value: NONE },
            { label: 'Male', value: 'Male' },
            { label: 'Female', value: 'Female' }
        ]
    }
];

/**
 * Child of glAskGreens.
 *  - @api profileCount: number of matching profiles, supplied by the parent
 *  - 'filterschange' event (after any picklist changes), detail:
 *      { yearsBar, isYearsBarChanged, seniority, isSeniorityChanged,
 *        accreditation, isAccreditationChanged, gender, isGenderChanged }
 *    ("-None-" is sent as ""; the isXxxChanged flag is true only for the picklist the visitor
 *     just changed, including when it was reset to "-None-")
 *  - 'viewprofiles' event ("View matching profiles"): same shape, every isXxxChanged = false
 */
export default class GlAskFollowFilters extends LightningElement {
    /** Dynamic number in "Results updated - N profiles match your search." */
    @api profileCount;

    values = { yearsBar: NONE, seniority: NONE, accreditation: NONE, gender: NONE };
    appliedMessage = ''; // "I've applied ..." banner (after a change)

    // ---------- Picklists ----------
    get fields() {
        return FIELDS.map((field) => ({
            name: field.name,
            label: field.label,
            selectId: 'gl-af-' + field.name,
            options: field.options.map((opt) => ({
                key: field.name + ':' + opt.value,
                label: opt.label,
                value: opt.value,
                selected: opt.value === this.values[field.name]
            }))
        }));
    }

    handleChange(event) {
        const name = event.target.dataset.field;
        const field = FIELDS.find((f) => f.name === name);
        if (!field) {
            return;
        }
        const value = event.target.value;
        this.values = { ...this.values, [name]: value };

        const option = field.options.find((o) => o.value === value);
        this.appliedMessage =
            value === NONE
                ? 'I\u2019ve removed that filter and refreshed the profiles automatically.'
                : 'I\u2019ve applied \u201C' + (option ? option.label : value) + '\u201D and refreshed the profiles automatically.';

        this.dispatchEvent(new CustomEvent('filterschange', { detail: this.buildFilters(name) }));
    }

    /** Current values; every isXxxChanged flag is false (nothing was just changed) */
    @api
    get filters() {
        return this.buildFilters('');
    }

    /**
     * { yearsBar, isYearsBarChanged, seniority, isSeniorityChanged, ... }
     * - value is "" when nothing is chosen
     * - isXxxChanged is true only for `changedName` (the picklist the visitor just changed)
     */
    buildFilters(changedName) {
        const result = {};
        FIELDS.forEach((field) => {
            const value = this.values[field.name];
            const flag = 'is' + field.name.charAt(0).toUpperCase() + field.name.slice(1) + 'Changed';
            result[field.name] = value === NONE ? '' : value;
            result[flag] = field.name === changedName;
        });
        return result;
    }

    // ---------- Result line ----------
    get hasCount() {
        return this.profileCount !== undefined && this.profileCount !== null && this.profileCount !== '';
    }

    get matchText() {
        return Number(this.profileCount) === 1 ? 'profile matches' : 'profiles match';
    }

    handleViewProfiles() {
        this.dispatchEvent(new CustomEvent('viewprofiles', { detail: this.filters }));
    }
}