import { LightningElement, api } from 'lwc';
import getExpertiseDetail from '@salesforce/apex/GlExpertiseDetailController.getExpertiseDetail';
import searchBarristers from '@salesforce/apex/GlBarristerSearch.getInitialFilters';
const GENDERS = ['Male', 'Female'];
const SENIORITY = ['0-3', '04-07', '08-11', '12-19', '20+'];
const FILTER_FIELDS = ['gender', 'seniority', 'subAreaId'];
const NONE = '-None-';
export default class GlExpertiseDetail extends LightningElement {
    /** Supplied by the Experience Cloud record detail page */
    @api recordId;
    requestId = 0;
    areaName = '';
    subAreas = []; // [{ id, name }]
    isLoading = true;
    hasError = false;
    areaDesciption = ''

    // Filters ('' = "All ...")
    gender = NONE;
    seniority = NONE;
    subAreaId = NONE;
    barristerListing = [];

    connectedCallback() {
       console.log('recordId ' + this.recordId)
        if (this.recordId) { 
            this.loadDetail();
            
        }
    }

    async loadDetail() {
        const request = ++this.requestId;
        this.isLoading = true;
        this.hasError = false;
        try {
            const data = await getExpertiseDetail({ recordId: this.recordId });
            if (request !== this.requestId) {
                return; // a newer load replaced this one
            }
            this.areaName = data.name || '';
            this.areaDesciption = data.description || '';
            // A sub area with the same name as the area itself is the area, not a separate sub area
            this.subAreas = (data.subAreas || [])
                .filter((s) => (s.name || '').toLowerCase() !== this.areaName.toLowerCase())
                .map((s) => ({ id: s.id, name: s.name }))
                .sort((a, b) => a.name.localeCompare(b.name));
            this.subAreaId = NONE;

            this.loadBarristers();
        } catch (error) {
            if (request === this.requestId) {
                // eslint-disable-next-line no-console
                console.error('glExpertiseDetail: unable to load', error);
                this.hasError = true;
            }
        } finally {
            if (request === this.requestId) {
                this.isLoading = false;
            }
        }
    }

    // =====================================================================
    // Connected expertise (sub area tiles)
    // =====================================================================

    get hasSubAreas() {
        return this.subAreas.length > 0;
    }

    get subAreaTiles() {
        const area = this.areaName.toLowerCase();
        return this.subAreas.map((s) => ({
            id: s.id,
            name: s.name,
            description: 'Advice and advocacy concerning ' + s.name.toLowerCase() + ' within ' + area + '.',
            viewLabel: 'View matching barristers in ' + s.name
        }));
    }

    handleViewBarristers(event) {
        this.subAreaId = event.currentTarget.dataset.id;
        this.loadBarristers();

        const target = this.template.querySelector('[data-id="barristers"]');
        if (target) {
            const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
            target.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
        }
    }

    // =====================================================================
    // Barristers section: heading + filters
    // =====================================================================

    get counselTitle() {
        return 'Counsel in ' + this.areaName;
    }

    get genderOptions() {
        return [
            { value: NONE, label: 'All genders', selected: this.gender === '' },
            ...GENDERS.map((g) => ({ value: g, label: g, selected: this.gender === g }))
        ];
    }

    get seniorityOptions() {
        return [
            { value: NONE, label: 'All seniority', selected: this.seniority === '' },
            ...SENIORITY.map((s) => ({ value: s, label: s, selected: this.seniority === s }))
        ];
    }

    get subAreaOptions() {
        return [
            { value: NONE, label: 'All Sub Areas', selected: this.subAreaId === '' },
            ...this.subAreas.map((s) => ({
                value: s.id,
                label: s.name,
                selected: this.subAreaId === s.id
            }))
        ];
    }

    get barristerCount(){
        return this.barristerListing.length;
    }

    handleFilterChange(event) {
        const field = event.target.dataset.field;
        if (FILTER_FIELDS.includes(field)) {
            this[field] = event.target.value;
            this.loadBarristers();
        }
    }

    /** Current filters (for the barrister search that will use them) */
    @api
    get filters() {
        const subArea = this.subAreas.find((s) => s.id === this.subAreaId);
        return {
            areaId: this.recordId,
            areaName: this.areaName,
            gender: this.gender,
            seniority: this.seniority,
            subAreaId: this.subAreaId,
            subAreaName: subArea ? subArea.name : ''
        };
    }

    fireFilterChange() {
        this.dispatchEvent(new CustomEvent('filterchange', { detail: this.filters }));
    }

    async loadBarristers(){
        try {
            let filter = {"barristename":[],"areaOfPractice":[],"seniority":this.seniority,"barristerType":"-None-","gender":this.gender,"az":"-None-","keyword":""};
            let allSubAreas = this.subAreas.map((s) => s.id);
            filter.areaOfPractice = this.subAreaId !== NONE ? [this.subAreaId] : [this.recordId , ...allSubAreas];
            console.log('glExpertiseDetail: loadBarristers with filters', JSON.stringify(filter));
            const data = await searchBarristers({ jsonString: JSON.stringify(filter) });
            this.barristerListing = data || [];
            console.log('glExpertiseDetail: barristerListing', JSON.stringify(this.barristerListing));
        } catch (e) {
            if (req === this.listingReq) {
                // eslint-disable-next-line no-console
                console.error('glBarristerListing: search failed', e);
                this.barristerListing = [];
            }
        } finally {
           
        }
    }
}