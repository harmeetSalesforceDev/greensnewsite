import { LightningElement, track , wire} from 'lwc';
import search from '@salesforce/apex/BarristerSmartSearchController.search';
import { publish, MessageContext } from 'lightning/messageService';
import ASK_GREEN_RES from '@salesforce/messageChannel/askGreensRes__c'
import getBarristers from '@salesforce/apex/GlBarristerListingController.getBarristers';
import getAreasOfPractice from '@salesforce/apex/GlBarristerListingController.getAreasOfPractice';
import searchBarristers from '@salesforce/apex/GlBarristerSearch.getInitialFilters';
import { GREENS_LIST_HELP_MESSAGE } from 'c/askGreensUtility';
import {normalise, identifyBarristerName, identifyPracticeAreaHierarchy, identifyPracticeArea, findMatches, identifyYears, findQualificationMatches , identifyClarification , findGenderMatches} from 'c/askGreensUtility';

const SUGGESTIONS = [
    'Find Former Judges',
    'Show junior criminal law barristers',
    'Is Tiphanie Acreman an Accredited Mediator?'
];

export default class GlAskGreens extends LightningElement {
    @track messages = []; // {id, role, content, cssClass, skipContext}
    draftText = '';
    isLoading = false;
    none = '-None-';
    intent = {}
    sessionId = 0; // changes on reset so a late reply from the old chat is ignored
    shouldScroll = false;
    searchFilters = {}
    @track payload = {
        barristers: [],
        isSet: false,
        chat : this.messages
    };

    // ---------- Default suggestions (first item in the chat) ----------
    get suggestions() {
        return SUGGESTIONS.map((text, index) => ({ id: 'sg' + index, text }));
    }

    @wire(MessageContext)
    messageContext;

    handlePublish() {
        publish(this.messageContext, ASK_GREEN_RES, this.payload);
    }

    //------------- glAskGreensPractice component variable ---------------
    @track promptPractices = []
    detectedMainArea = '';        // e.g. 'Criminal' (set when the main area is recognised)
    showPracticePicker = false;   // true while the picker is on screen
    practiceCriteria = null;      // { mainArea, subAreas, mode } sent to the search step

    //-------------- Getting Barristers and Area of Practice from the Apex class ---------------
    pageName = 'barristerPage';
    barristersData = [];
    areasOfPracticeData = [];

    connectedCallback() {
        this.getBarristers();
        this.getAreasOfPractice();
    }


    // ---------- Input ----------
    handleInputChange(event) {
        this.draftText = event.target.value;
    }

    handleKeyUp(event) {
        if (event.key === 'Enter' && !this.isLoading) {
            this.handleSend();
        }
    }

    handleSend() {
        return this.sendQuestion(this.draftText);
    }

    // A suggestion is just a question asked on the user's behalf
    handleSuggestion(event) {
        return this.sendQuestion(event.currentTarget.dataset.text);
    }

    // ---------- Chat ----------
    async sendQuestion(text) {
        const question = (text || '').trim();
        if (!question || this.isLoading) return;

        const session = this.sessionId;
        this.addMessage('user', question);
        this.draftText = '';
        this.isLoading = true;

        try {
            if (session !== this.sessionId) return; // chat was reset while waiting
            const res = this.identifyIntent(question);
            let areasWithoutSubAreas = []
            let promptSubAreas = []
            if(res.filters.practiceAreas?.length > 0){
                const selectedAreas = res.filters.practiceAreas
                selectedAreas.forEach((item) => {
                    if(item.subAreas.length == 0){
                        // If the main area is recognised but no sub-area is recognised, then we will prompt the user to select a sub-area from the recognised main area.
                        areasWithoutSubAreas.push({mainArea : item.mainArea , isDisplayed : false})
                    }else{
                        // If the main area is recognised and sub-areas are recognised, then we will use the recognised sub-areas for the search.
                        promptSubAreas = promptSubAreas.concat(item.subAreas)
                    }
                });
            }

            // Mapping the actual sub-area names to their corresponding IDs from the areasOfPracticeData
            let subAreasIds = []
            promptSubAreas.forEach((item) => {
                let practiceObj = this.areasOfPracticeData.find((area) => area.name === item);
                if(practiceObj){
                    subAreasIds.push(practiceObj.id);
                }
            });
            this.promptPractices = areasWithoutSubAreas
            this.intent = res;

            const filters = {
                areaOfPracticeAsk : subAreasIds,
                gender            : (this.intent.filters.gender == null) ? this.none : this.intent.filters.gender,
                barristerTypes    : this.intent.filters.qualifications,
                minimumYearsAtBar : this.intent.filters.minimumYearsAtBar,
                maximumYearsAtBar : this.intent.filters.maximumYearsAtBar,
                exactYearsAtBar   : this.intent.filters.exactYearsAtBar
            }
            console.log('filters : ' + JSON.stringify(filters))
            console.log('Response ' + JSON.stringify(res))
            this.searchFilters = filters
            if(areasWithoutSubAreas.length > 0){ 
                areasWithoutSubAreas[0].isDisplayed = true 
                return;
            }
            
            await this.runSearch();

            //this.addMessage('assistant', JSON.stringify(res));
            
        } catch (error) {
            if (session !== this.sessionId) return;
            const errorText =
                error && error.body && error.body.message
                    ? error.body.message
                    : 'Something went wrong calling the search.';
            // keep the failed question and the error out of later requests
            this.messages = this.messages.map((m, i) =>
                i === this.messages.length - 1 ? { ...m, skipContext: true } : m
            );
            this.addMessage('assistant', errorText, true);
        } finally {
            if (session === this.sessionId) {
                this.isLoading = false;
            }
        }
    }

    handleReset() {
        this.sessionId++;
        this.messages = [];
        this.draftText = '';
        this.isLoading = false;
        this.payload.isSet = false;
        this.searchFilters = {}
        this.promptPractices = []
        this.handlePublish();
    }

    addMessage(role, content, skipContext = false) {
        this.messages = [
            ...this.messages,
            {
                id: this.messages.length + '-' + Date.now(),
                role,
                content,
                skipContext,
                cssClass: role === 'user' ? 'message user-message' : 'message assistant-message'
            }
        ];
        this.shouldScroll = true; // applied after the next render
    }

    // ---------- Template helpers ----------
    get hasMessages() {
        return this.messages.length > 0;
    }

    get isSendDisabled() {
        return this.isLoading || !this.draftText.trim();
    }

    renderedCallback() {
        if (this.shouldScroll) {
            this.shouldScroll = false;
            const chat = this.template.querySelector('[data-id="chat"]');
            if (chat) {
                chat.scrollTop = chat.scrollHeight;
            }
        }
    }

    identifyIntent(rawQuestion) {
        const question = normalise(rawQuestion);
        const qualificationAnyOf = [];
        const barristerResult = identifyBarristerName(rawQuestion);
        const practiceAreas = identifyPracticeAreaHierarchy(question);
        const practiceAreaResult = identifyPracticeArea(question);
        practiceAreaResult.practiceAreas.forEach(mainArea => {
            const existingArea = practiceAreas.find(
                item => item.mainArea === mainArea
            );

            if (!existingArea) {
                practiceAreas.push({
                    mainArea,
                    subAreas: []
                });
            }
        });

        const genderMatches = findGenderMatches(question);
        const yearsFilter = identifyYears(question);
        const qualifications = findQualificationMatches(question);
        const clarification = identifyClarification(question);

        const isBarristerSearch =
                barristerResult.name !== null ||
                barristerResult.suggestedName !== null ||
                barristerResult.requiresClarification;

        const hasPracticeArea = practiceAreas.some( area => area.mainArea || (area.subAreas && area.subAreas.length > 0));

        const hasYearsFilter =
            yearsFilter.minimumYearsAtBar !== null ||
            yearsFilter.maximumYearsAtBar !== null ||
            yearsFilter.exactYearsAtBar !== null;

        const hasRecognizedAttribute =
            barristerResult.name !== null ||
            hasPracticeArea ||
            genderMatches.length > 0 ||
            hasYearsFilter ||
            qualifications.length > 0;
           
        // Only ask for practice-area clarification if the hierarchy
        // did not already identify a valid area or sub-area.
        const needsPracticeAreaClarification =
            practiceAreaResult.requiresClarification &&
            !hasPracticeArea;

        let requiresClarification = false;
        let finalClarificationQuestion = null;

        if (barristerResult.requiresClarification) {
            requiresClarification = true;
            finalClarificationQuestion =
                barristerResult.clarificationQuestion;

        } else if (needsPracticeAreaClarification) {
            requiresClarification = true;
            finalClarificationQuestion =
                practiceAreaResult.clarificationQuestion;

        } else if (clarification !== null) {
            requiresClarification = true;
            finalClarificationQuestion = clarification;

        } else if (!hasRecognizedAttribute) {
            // No supported search attribute was identified.
            requiresClarification = true;
            finalClarificationQuestion = GREENS_LIST_HELP_MESSAGE;
        }

        return {
            intent: isBarristerSearch
                ? 'BARRISTER_SEARCH'
                : 'LIST_SEARCH',
            operator: 'AND',
            filters: {
                barristerName: barristerResult.name,
                suggestedBarristerName: null,
                profileUrl: barristerResult.profileUrl,
                practiceAreas: practiceAreas,
                gender: genderMatches.length === 1
                    ? genderMatches[0]
                    : null,
                minimumYearsAtBar: yearsFilter.minimumYearsAtBar,
                minimumYearsExclusive: yearsFilter.minimumYearsExclusive,
                maximumYearsAtBar: yearsFilter.maximumYearsAtBar,
                maximumYearsExclusive: yearsFilter.maximumYearsExclusive,
                exactYearsAtBar: yearsFilter.exactYearsAtBar,
                qualifications,
                qualificationAnyOf
            },

            requiresClarification,
            clarificationQuestion: finalClarificationQuestion
        };
    }

    async handleSubAreasSelected(event) {
        const { mainArea, subAreas, mode } = event.detail;
        let subAreasIds = []
        subAreas.forEach((item) => {
           let practiceObj = this.areasOfPracticeData.find((area) => area.name === item);
           if(practiceObj){
               subAreasIds.push(practiceObj.id);
           }
        });

        console.log(JSON.stringify(event.detail))
        console.log('subAreasIds : ' + JSON.stringify(subAreasIds))
        this.searchFilters.areaOfPracticeAsk = this.searchFilters.areaOfPracticeAsk.concat(subAreasIds)
        console.log('searchFilters after area of practice : ' + JSON.stringify(this.searchFilters))
        // When user demands for multiple areas in one prompt here this logic again call the glAskGreensPractice component to ask the user select its sub-areas.
        this.promptPractices = this.promptPractices.filter((item) => item.isDisplayed == false)
        if(this.promptPractices.length > 0){ 
            this.promptPractices[0].isDisplayed = true 
            return;
        }
        await this.runSearch();
    }

    async runSearch() {
         try {
        const data = await searchBarristers({ jsonString: JSON.stringify(this.searchFilters) });  
        console.log('glBarristerListing: search resultss', JSON.stringify(data));
        this.payload.barristers = data;
        this.payload.isSet = true;
        this.payload.chat = this.draftText;
        this.handlePublish();
        } catch (e) {
            console.error('glBarristerListing: search error', e);
        } 
    }



    

    async getBarristers() {
        try{
            const data = await getBarristers({ searchTerm: '' });
            this.barristersData = data;
            console.log('Barristers : ' + JSON.stringify(data))
        }catch(error){
            console.log('Error in getBarristers : ' + JSON.stringify(error))
        }
    }

    async getAreasOfPractice() {
        try{
            const data = await getAreasOfPractice({ searchTerm: '' });
            this.areasOfPracticeData = data;
            console.log('Areas of Practice : ' + JSON.stringify(data))
        }catch(error){
            console.log('Error in getAreasOfPractice : ' + JSON.stringify(error))
        }
    }
}