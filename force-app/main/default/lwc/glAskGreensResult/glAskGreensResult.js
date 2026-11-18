import { LightningElement } from 'lwc';

// Same site, so the image loads without extra trusted-site setup. Used only to test photo rendering.
const DEMO_PHOTO = 'https://www.greenslist.com.au/resource/1692780038000/co_logo';

/**
 * DEMO DATA for glBarristercards. Same shape as the Contact records the cards expect:
 * Id, Name, Barrister_Photo_Small__c (URL or rich text <img>), Bar_Role_Date__c, QC_Date__c.
 * QC_Date__c set   -> "SILKS / QC & SC" section
 * QC_Date__c empty -> "SENIOR / JUNIOR" section
 */
const DEMO_BARRISTERS = [
    { Id: '003DEMO000000001', Name: 'Alexandra Wolfe KC', Bar_Role_Date__c: '1994-03-15', QC_Date__c: '2012-11-20', Barrister_Photo_Small__c: DEMO_PHOTO },
    { Id: '003DEMO000000002', Name: 'Michael Tan KC', Bar_Role_Date__c: '1988-08-01', QC_Date__c: '2008-06-30' },
    { Id: '003DEMO000000003', Name: 'Priya Raman SC', Bar_Role_Date__c: '2001-02-10', QC_Date__c: '2019-05-05', Barrister_Photo_Small__c: '<p><img src="' + DEMO_PHOTO + '" alt="demo"></p>' },
    { Id: '003DEMO000000004', Name: 'Daniel Brooks', Bar_Role_Date__c: '2011-07-22', Barrister_Photo_Small__c: DEMO_PHOTO },
    { Id: '003DEMO000000005', Name: 'Sophie Marchetti', Bar_Role_Date__c: '2016-09-12' },
    { Id: '003DEMO000000006', Name: 'Jonathan Hale', Bar_Role_Date__c: '2021-03-01' },
    { Id: '003DEMO000000007', Name: 'Emily Nguyen' }, // no dates, no photo: tests the fallbacks
    { Id: '003DEMO000000008', Name: 'Thomas O\u2019Connell', Bar_Role_Date__c: '2005-11-30' }
];

export default class GlAskGreensResult extends LightningElement {
    // ---- Hardcoded content (no backend) ----
    eyebrow = 'Ask Greens Results';
    title = 'Matching profiles';
    description =
        'Every profile below meets the selected criteria and is displayed alphabetically. Ask Greens does not rank, recommend or prefer any barrister.';
    profileCount = 56;
    criteria = ['Crimes Against the Person', 'Junior barrister'];

    barristers = DEMO_BARRISTERS;
    draftText = '';

    get criteriaItems() {
        return this.criteria.map((text) => ({ key: text, text }));
    }

    get hasCriteria() {
        return this.criteria.length > 0;
    }

    get isSendDisabled() {
        return !this.draftText.trim();
    }

    // ---- UI-only interactions ----
    handleInput(event) {
        this.draftText = event.target.value;
    }

    handleKeyUp(event) {
        if (event.key === 'Enter') {
            this.handleSend();
        }
    }

    handleSend() {
        const text = this.draftText.trim();
        if (!text) return;
        this.dispatchEvent(new CustomEvent('continuesearch', { detail: { text } }));
        this.draftText = '';
    }

    handleClearSearch(event) {
        event.preventDefault();
        this.criteria = [];
        this.dispatchEvent(new CustomEvent('clearsearch'));
    }

    handleViewProfile(event) {
        // eslint-disable-next-line no-console
        console.log('View profile (demo):', event.detail.id, event.detail.name);
    }
}