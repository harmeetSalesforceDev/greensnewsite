import { LightningElement, wire } from 'lwc';
import { NavigationMixin, CurrentPageReference } from 'lightning/navigation';
import isGuest from '@salesforce/user/isGuest';
import { LOGO_URL, getNavItems, getPageReference } from 'c/siteUtility';
import { loadStyle } from 'lightning/platformResourceLoader';
import glNewWebsiteDesign from '@salesforce/resourceUrl/glNewWebsiteDesign';
export default class GlHeader extends NavigationMixin(LightningElement) {
    cssLoaded = false;
    logoUrl = LOGO_URL;
    isGuestUser = isGuest;
    menuOpen = false;
    pathReq = 0;
    currentPageName;
    currentPath;
    urls = {}; // apiName -> generated URL (for right-click / open in new tab)

    @wire(CurrentPageReference)
    handlePageRef(pageRef) {
        this.currentPageName = pageRef?.attributes?.name;
        this.currentPath = '';
        if (!pageRef) {
            return;
        }
        // Build the current URL from the page reference itself (same way the nav hrefs are built),
        // instead of window.location, which can still be the previous page while navigating.
        const req = ++this.pathReq;
        this[NavigationMixin.GenerateUrl](pageRef)
            .then((url) => {
                if (req === this.pathReq) {
                    this.currentPath = this.normalizePath(url);
                }
            })
            .catch(() => {});
    }

    connectedCallback() {
        this.generateUrls();
    }

    // Pre-generate real hrefs so links behave like normal anchors
    async generateUrls() {
        const targets = [
            ...getNavItems().map((i) => ({ name: i.apiName, ref: i.pageReference })),
            { name: 'Home', ref: getPageReference('HOME') }
        ];
        const entries = await Promise.all(
            targets.map(async (t) => {
                try {
                    return [t.name, await this[NavigationMixin.GenerateUrl](t.ref)];
                } catch (e) {
                    return [t.name, '#'];
                }
            })
        );
        this.urls = Object.fromEntries(entries);
    }

    get navItems() {
        return getNavItems().map((item) => {
            console.log('this.urls ' + JSON.stringify(this.urls))
            const href = this.urls[item.apiName] || '#';
            const active = this.isActive(item.apiName, href);
            console.log('apiname ' + item.apiName )
            console.log('active ' + active )
            return {
                ...item,
                href,
                cssClass: active ? 'nav-link active' : 'nav-link',
                ariaCurrent: active ? 'page' : null
            };
        });
    }

    // Active when the page API name matches, or (fallback) the URL path matches
    isActive(apiName, href) {
        if (
            this.currentPageName &&
            this.currentPageName.toLowerCase() === apiName.toLowerCase()
        ) {
            return true;
        }
        if (href && href !== '#' && this.currentPath) {
            const target = this.normalizePath(href);
            if (!target) {
                return false;
            }
            // The site root ("/s/") is a prefix of EVERY page ("/s/anything"),
            // so for root-level links only an exact match counts.
            if (this.isRootPath(target)) {
                return this.currentPath === target;
            }
            // Other pages: exact match, or a sub page ("/s/barristers/detail")
            return this.currentPath === target || this.currentPath.startsWith(target + '/');
        }
        return false;
    }

    // "/", "/s" or "/<site>/s" (after normalizePath) = the site home page
    isRootPath(path) {
        return path === '' || path === '/' || /\/s$/.test(path);
    }


    normalizePath(url) {
        if (!url) return '';
        const path = url.split('?')[0].split('#')[0];
        return path.length > 1 ? path.replace(/\/+$/, '').toLowerCase() : path;
    }

    get homeHref() {
        return this.urls.Home || '#';
    }

    get menuClass() {
        return this.menuOpen ? 'nav is-open' : 'nav';
    }

    get menuButtonLabel() {
        return this.menuOpen ? 'Close menu' : 'Open menu';
    }

    // ---- Handlers ----
    handleHomeClick(event) {
        event.preventDefault();
        this.navigateTo(getPageReference('HOME'));
    }

    handleNavClick(event) {
        event.preventDefault();
        const apiName = event.currentTarget.dataset.api;
        this.navigateTo({
            type: 'comm__namedPage',
            attributes: { name: apiName }
        });
    }

    handleLogin() {
        this.navigateTo({
            type: 'comm__loginPage',
            attributes: { actionName: 'login' }
        });
    }

    handleSignup() {
        this.navigateTo({
            type: 'comm__loginPage',
            attributes: { actionName: 'register' }
        });
    }

    handleSearch() {
        // No search page was specified: parent pages/flows can listen for this
        this.dispatchEvent(new CustomEvent('searchclick'));
    }

    toggleMenu() {
        this.menuOpen = !this.menuOpen;
    }

    navigateTo(pageReference) {
        this.menuOpen = false;
        this[NavigationMixin.Navigate](pageReference);
    }

     renderedCallback() {
        if (this.cssLoaded) {
            return;
        }

        this.cssLoaded = true;

        loadStyle(this, glNewWebsiteDesign)
            .then(() => {
                console.log('Static resource CSS loaded');
            })
            .catch(error => {
                console.error('Error loading CSS:', error);
            });
    }
}