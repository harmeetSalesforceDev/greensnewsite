import { LightningElement, wire } from 'lwc';
import getMainAreas from '@salesforce/apex/GlExpertiseController.getMainAreas';
import { NavigationMixin } from 'lightning/navigation';
import { getRecordPage } from 'c/siteUtility';
export default class GlExpertiseListing extends NavigationMixin(LightningElement){
    heading = 'All parent areas of practice';
    areas = [];
    isLoading = true;
    hasError = false;

    @wire(getMainAreas)
    wiredAreas({ data, error }) {
        if (data) {
            this.areas = [...data]
                .map((a) => this.toTile(a))
                .sort((x, y) => x.name.localeCompare(y.name));
            this.hasError = false;
            this.isLoading = false;
        } else if (error) {
            // eslint-disable-next-line no-console
            console.error('glExpertiseListing: unable to load areas', error);
            this.areas = [];
            this.hasError = true;
            this.isLoading = false;
        }
    }

    toTile(area) {
        const count = area.subAreaCount || 0;
        return {
            id: area.id,
            name: area.name || '',
            // Description__c might be rich text: show it as plain text
            description: (area.description || '').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim(),
            countLabel: count + ' connected sub-area' + (count === 1 ? '' : 's'),
            exploreLabel: 'Explore ' + (area.name || 'this area')
        };
    }

    get isEmpty() {
        return !this.isLoading && !this.hasError && this.areas.length === 0;
    }

    handleExplore(event) {
        event.preventDefault();
        const id = event.currentTarget.dataset.id;
        if (id) {
            this[NavigationMixin.Navigate](getRecordPage(id));
        }
    }
}