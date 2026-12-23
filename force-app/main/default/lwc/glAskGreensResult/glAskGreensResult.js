import { LightningElement ,wire , track } from 'lwc';
import { publish , subscribe, unsubscribe, APPLICATION_SCOPE, MessageContext } from 'lightning/messageService';
import ASK_GREEN_RES from '@salesforce/messageChannel/askGreensRes__c' // Used to get the search results from glAskGreens to glAskGreensResult
import ASK_GREENS from '@salesforce/messageChannel/askGreens__c' // Used to send the search results from glAskGreensResult to glAskGreens
import search from '@salesforce/apex/BarristerSmartSearchController.search';
export default class GlAskGreensResult extends LightningElement {
    // ---- Hardcoded content (no backend) ----
    eyebrow = 'Ask Greens Results';
    title = 'Matching profiles';
    description =
        'Every profile below meets the selected criteria and is displayed alphabetically. Ask Greens does not rank, recommend or prefer any barrister.';
    profileCount = 56;
    criteria = [];
    isAskGreenSearch = false; // Set to true when the search is initiated from glAskGreens component
    @track barristers = []
    draftText = '';
    @track conversation = [];
    isLoading = false;
    showChoice = false;

    get criteriaItems() {
        return this.criteria.map((obj, index) => ({
            key: index + '-' + obj.label,
            index,
            label : obj.label,
            value : obj.value,
            type : obj.type,
            removeLabel: 'Remove criterion: ' + obj.label
        }));
    }

    get hasCriteria() {
        return this.criteria.length > 0;
    }

    get isSendDisabled() {
        return !this.draftText.trim();
    }

    get barristerCount(){
        return this.barristers.length;
    }

    subscription = null;

    @wire(MessageContext)
    messageContext;

    connectedCallback() {
        this.subscribeToChannel();
    }

    disconnectedCallback() {
        this.unsubscribeFromChannel();
    }

    subscribeToChannel() {
        if (!this.subscription) {
            this.subscription = subscribe(
                this.messageContext,
                ASK_GREEN_RES,
                (message) => this.handleMessage(message),
                { scope: APPLICATION_SCOPE }
            );
        }
    }

    unsubscribeFromChannel() {
        unsubscribe(this.subscription);
        this.subscription = null;
    }

    // Send a reply back to the publisher
    handleReply() {
        const payload = {
            source: 'from glAskGreensResult',
        };
        publish(this.messageContext, ASK_GREENS, payload);
    }

     handleMessage(message) {
        console.log('Received message from glAskGreens:', JSON.stringify(message));
       this.isAskGreenSearch = message.isSet;
       this.barristers = message.barristers;
       this.conversation = Array.isArray(message.chat) ? message.chat : [];
       this.draftText = this.conversation.length > 0 ? this.conversation[this.conversation.length - 1].content : '';
       this.criteria = message.criteria
       setTimeout(() => {
        this.scrollToComponentTop();
       }, 500);
    }

    // Scrolls the page so the top of this component is at the top of the screen
    scrollToComponentTop() {
        const top = this.template.querySelector('.page');
        if (!top) return;

        const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        top.scrollIntoView({
            behavior: reduceMotion ? 'auto' : 'smooth',
            block: 'start'
        });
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

    async handleSend() {
         try {
            this.showChoice = true;
           // this.isLoading = true;
           // console.log('this.conversation:', JSON.stringify(this.conversation[this.conversation.length - 1]));
           // const conversation = [{ role: 'user', content: this.draftText }];
          //  const response = await search({ conversation });
         //   this.barristers = response.barristers;
        } catch (error) {
            console.error('Error occurred while fetching barristers:', JSON.stringify(error));
        } finally {
           this.isLoading = false;
        }
    }

    handleClearSearch(event) {
        event.preventDefault();
        this.criteria = [];
        const payload = {
            actionType : "clearSearch",
        }
        publish(this.messageContext, ASK_GREENS, payload);
        
    }

    handleViewProfile(event) {
        // eslint-disable-next-line no-console
        console.log('View profile (demo):', event.detail.id, event.detail.name);
    }

    handleRemoveCriterion(event) {
        const index = Number(event.currentTarget.dataset.index);
        console.log('type : ' + event.currentTarget.dataset.type + ' value : ' + event.currentTarget.dataset.value)
        const removed = this.criteria[index];
        if (removed === undefined) return;

        this.criteria = this.criteria.filter((_, i) => i !== index);

        const payload = {
            actionType : "criteriaChanged",
            resultChanges: {type : event.currentTarget.dataset.type , value : event.currentTarget.dataset.value , label : event.currentTarget.dataset.label}
        };
        publish(this.messageContext, ASK_GREENS, payload);
    }

    // "Add to the current search": earlier conversation + this question
    handleAddToCurrent() {
        this.showChoice = false
        const payload = {
            actionType : "addCurrentSearch",
            prompt : this.draftText
        }
        publish(this.messageContext, ASK_GREENS, payload);
    }

    // "Start a new search": only this question
    handleStartNew() {
        this.showChoice = false;
        const payload = {
            actionType : "newSearch",
            prompt : this.draftText
        }
        publish(this.messageContext, ASK_GREENS, payload);
        
    }

    // "Go back": close the panel, keep the text in the input
    handleGoBack() {
        this.showChoice = false;
    }
}