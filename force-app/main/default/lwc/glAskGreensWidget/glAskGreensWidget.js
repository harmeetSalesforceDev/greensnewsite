import { LightningElement, wire } from 'lwc';
import { NavigationMixin, CurrentPageReference } from 'lightning/navigation';
import { getPageReference, getPageApiName } from 'c/siteUtility';

/**
 * Floating "Ask Greens" button. Lives in glFooter, so it shows on every page.
 * Clicking it goes straight to the Home page (where the Ask Greens card is).
 * It is hidden on the Home page itself and visible on every other page.
 */
export default class GlAskGreensWidget extends NavigationMixin(LightningElement) {
    homeHref = '#';
    currentPageName;
    pageResolved = false; // avoids a flash of the button on Home before the page is known

    @wire(CurrentPageReference)
    handlePageRef(pageRef) {
        if (pageRef) {
            this.currentPageName = pageRef.attributes && pageRef.attributes.name;
            this.pageResolved = true;
        }
    }

    get isHome() {
        const home = getPageApiName('HOME'); // 'Home'
        return !!this.currentPageName && this.currentPageName.toLowerCase() === home.toLowerCase();
    }

    get showWidget() {
        return this.pageResolved && !this.isHome;
    }

    connectedCallback() {
        // Real URL so right-click / open in new tab work
        this[NavigationMixin.GenerateUrl](getPageReference('HOME'))
            .then((url) => {
                this.homeHref = url;
            })
            .catch(() => {});
    }

    handleClick(event) {
        event.preventDefault();
        this[NavigationMixin.Navigate](getPageReference('HOME'));
    }
}