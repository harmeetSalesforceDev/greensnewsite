import { LightningElement, track , wire} from 'lwc';
import { NavigationMixin } from 'lightning/navigation';
import findBarristers from '@salesforce/apex/BarristerProfileService.findBarristers';
import{ publish , subscribe, unsubscribe, APPLICATION_SCOPE, MessageContext } from 'lightning/messageService';
import ASK_GREEN_RES from '@salesforce/messageChannel/askGreensRes__c' // Used to send the search results from glAskGreens to glAskGreensResult
import ASK_GREENS from '@salesforce/messageChannel/askGreens__c' // Used to send the search results from glAskGreensResult to glAskGreens
import getBarristers from '@salesforce/apex/GlBarristerListingController.getBarristers';
import getAreasOfPractice from '@salesforce/apex/GlBarristerListingController.getAreasOfPractice';
import searchBarristers from '@salesforce/apex/GlBarristerSearch.getInitialFilters';
import { GREENS_LIST_HELP_MESSAGE } from 'c/askGreensUtility';
import { answerBarristerQuestion } from 'c/glSmartSearchUtils';
import { getRecordPage } from 'c/siteUtility';
import {normalise, identifyBarristerName, identifyPracticeAreaHierarchy, identifyPracticeArea, findMatches, identifyYears, findQualificationMatches , identifyClarification , findGenderMatches , isIndividualBarristerQuestion} from 'c/askGreensUtility';

const SUGGESTIONS = [
    'Is Tiphanie Acreman an Accredited Mediator?',
    'Find a junior barrister who handles insurance disputes',                       
    'Show junior criminal law barristers'
];

const FOLLOWUP_SUGGESTIONS = [
    "Show me all Silks who practice family law",
    "Find a junior barrister who handles insurance disputes",
    "Find a readers"
]

const FOLLOWUP_BARRISTER_QUESTIONS = [
    "What areas does BARRISTERNAME practise in?",
    "How many years at the Bar is BARRISTERNAME?",
    "Is BARRISTERNAME an Accredited Mediator?"
]
export default class GlAskGreens extends NavigationMixin(LightningElement){
    @track messages = []; // {id, role, content, cssClass, skipContext}
    draftText = '';
    isLoading = false;
    none = '-None-';
    intent = {}
    profileCount = 0;
    showFollowUpFilters = false; // true when the main area is recognised and the follow-up filters are shown
    sessionId = 0; // changes on reset so a late reply from the old chat is ignored
    shouldScroll = false;
    criteria = []
    intentobj = {}
    showFollowUpQuestion = false;
    questionedBarristerId = null;
    questionedBarristerObj = {}
    @track chosenSubAreas = []
    @track chosenMainAreas = []

    @track searchFilters = {
        areaOfPracticeAsk : [],
        gender            : this.none,
        barristerTypes    : [],
        minimumYearsAtBar : null,
        maximumYearsAtBar : null,
        exactYearsAtBar   : null,
        seniority         : this.none,
        areaOfPractice    : []
    }
    @track payload = {
        barristers: [],
        isSet: false,
        chat : this.messages,
        criteria : []
    };

    @track followUpQuestions = []

    // ---------- Default suggestions (first item in the chat) ----------
    get suggestions() {
        return SUGGESTIONS.map((text, index) => ({ id: 'sg' + index, text }));
    }

    get suggestionsfollowup() {
        return this.followUpQuestions.map((text, index) => ({ id: 'sg' + index, text }));
    }

    get showSuggestion(){
        return (this.messages.length > 0) ? false : true 
    }

    get showBarristerResponse(){
        if(this.intentobj != {} || this.intentobj == null){
            if(this.intentobj.intent == "BARRISTER_SEARCH"){
                return true;
            }
        }
        return false;
    }

    get showBarristersFollowup(){
        const keys = Object.keys(this.questionedBarristerObj)
        return keys.length > 0 ? true : false
    }

    handleViewProfiles(event){
        event.preventDefault();
        const id = event.currentTarget.dataset.id;
        if (id) {
            this[NavigationMixin.Navigate](getRecordPage(id));
        }
    }

    @wire(MessageContext)
    messageContext;

    handlePublish() {
        publish(this.messageContext, ASK_GREEN_RES, this.payload);
    }

    subscription = null;

    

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
        this.subscribeToChannel();
        this.getBarristers();
        this.getAreasOfPractice();
    }

    subscribeToChannel() {
        if (!this.subscription) {
            this.subscription = subscribe(
                this.messageContext,
                ASK_GREENS,
                (message) => this.handleMessage(message),
                { scope: APPLICATION_SCOPE }
            );
        }
    }

     handleMessage(message) {
        const type = message?.actionType
        switch(type) {
            case "criteriaChanged":
                this.removeCriteria(message?.resultChanges)
                break;
            case "addCurrentSearch":
                this.sendQuestion(message?.prompt)
                break;
            case "newSearch":
                this.handleReset()
                this.sendQuestion(message?.prompt)
                break;
            case "clearSearch":
                this.handleReset()
                break;
        }
    }

     unsubscribeFromChannel() {
        unsubscribe(this.subscription);
        this.subscription = null;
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
        if(event.currentTarget.dataset.type == "followup"){ this.showFollowUpQuestion = false} 
        this.sendQuestion(event.currentTarget.dataset.text);
    }

    scrollToMessage(index) {
        const messageId = this.messages[this.messages.length - index].id;

        window.setTimeout(() => {
            const element = this.template.querySelector(
                `[data-id="${messageId}"]`
            );

            if (element) {
                const parent = element.parentElement;

                const elementPosition = element.getBoundingClientRect();
                const parentPosition = parent.getBoundingClientRect();

                parent.scrollTop += elementPosition.top - parentPosition.top;
            }
        }, 100);
    }

    // ---------- Chat ----------
    async sendQuestion(text) {
        const question = (text || '').trim();
        if (!question || this.isLoading) return;

        const session = this.sessionId;
        this.addMessage('user', question);
        this.draftText = '';
        this.isLoading = true;
        this.showFollowUpFilters = false;
        this.showFollowUpQuestion = false;

        try {
            const res = this.identifyIntent(question);
            this.intentobj = res;
            // If user is intent to search about particular barrister.
            if(res.intent == "BARRISTER_SEARCH"){
                this.showFollowUpFilters = false;
                console.log(JSON.stringify(res))
                console.log('Message' , JSON.stringify(this.messages))
                const isBarristerFound = res.requiresClarification ? false : true
                if(!isBarristerFound){
                    this.addMessage('assistant' , res.clarificationQuestion) 
                    this.questionedBarristerObj = {}
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                    return;
                }
                if(res.isNameProvided) { this.questionedBarristerId = res.filters.Id }
                await this.handleBarristerQuestions(res , question);
                return;
            }
            this.questionedBarristerId = null // Refresh the barrister Id so that follow up again start with the barrister name.
            this.questionedBarristerObj = {}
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
            this.chosenSubAreas = this.chosenSubAreas.concat(promptSubAreas)
            this.promptPractices = areasWithoutSubAreas
            this.intent = res;

            // Assinging the filter values
            this.searchFilters.areaOfPracticeAsk = this.searchFilters.areaOfPracticeAsk.concat(subAreasIds)
            this.searchFilters.gender            = (this.intent.filters.gender == null) ? this.searchFilters.gender : this.intent.filters.gender
            this.searchFilters.barristerTypes    = (this.intent.filters.qualifications.length == 0) ? this.searchFilters.barristerTypes : this.intent.filters.qualifications
            this.searchFilters.minimumYearsAtBar = this.intent.filters.minimumYearsAtBar
            this.searchFilters.maximumYearsAtBar = this.intent.filters.maximumYearsAtBar
            this.searchFilters.exactYearsAtBar   = this.intent.filters.exactYearsAtBar
            console.log('Response ' + JSON.stringify(res))
            if(areasWithoutSubAreas.length > 0){ 
                //window.scrollTo({ top: 0, behavior: 'smooth' });
                areasWithoutSubAreas[0].isDisplayed = true 
                this.scrollToMessage(1)
                window.scrollTo({ top: 0, behavior: 'smooth' });
                return;
            }
            // Chat only adds when area or subarea choosed
            if(promptSubAreas.length > 0){
                this.addMessage('assistant', promptSubAreas.join(' + '));
            }
            
            await this.runSearch();
            
            
            
        } catch (error) {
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
            this.isLoading = false;
        }
    }

    async handleBarristerQuestions(intentObj , question){
         try{
            let barristerDetail = {}
            if(!this.questionedBarristerId){
                this.addMessage('assistant' , 'Please mention the name of the barrister.')
                this.questionedBarristerObj = {}
                window.scrollTo({ top: 0, behavior: 'smooth' });
                return;
            }
            // This logic is used so that if user ask follow up questions without the name so need to call apex again call when barrister name is changed by user
            if(this.questionedBarristerObj){
                if(this.questionedBarristerObj.id == this.questionedBarristerId){
                    barristerDetail = this.questionedBarristerObj
                }else{
                    barristerDetail = await findBarristers({ recordId: intentObj.filters.Id });
                }

            }else{
                barristerDetail = await findBarristers({ recordId: intentObj.filters.Id });
            }

            this.questionedBarristerObj = barristerDetail
           
            const result = answerBarristerQuestion(
                question,
                barristerDetail
            );

            console.log('Barristers Related data : ' + JSON.stringify(barristerDetail))
            this.addMessage('assistant' , result.answer)
            let followUpQuestions = FOLLOWUP_BARRISTER_QUESTIONS.map(item =>
                item.replace('BARRISTERNAME', barristerDetail.name)
            );
            this.followUpQuestions = followUpQuestions
            this.showFollowUpQuestion = true;
            this.scrollToMessage(2)
            window.scrollTo({ top: 0, behavior: 'smooth' });
            
            return;
        }catch(error){
            console.log('Error in getBarristers : ' + JSON.stringify(error))
            return;
        }

    }

    handleReset() {
        this.sessionId++;
        this.messages = [];
        this.draftText = '';
        this.isLoading = false;
        this.payload.isSet = false;
        this.searchFilters = {
            areaOfPracticeAsk : [],
            gender            : this.none,
            barristerTypes    : [],
            minimumYearsAtBar : null,
            maximumYearsAtBar : null,
            exactYearsAtBar   : null,
            seniority         : this.none,
            areaOfPractice    : []
        }
        this.promptPractices = []
        this.showFollowUpFilters = false;
        this.chosenSubAreas = [];
        this.chosenMainAreas = [];
        this.showFollowUpQuestion = false
        this.intentobj = {}
        this.criteria = []
        this.questionedBarristerId = null
        this.questionedBarristerObj = {}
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
                cssClass: role === 'user' ? 'message user-message' : 'banner'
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

        const barristerResult = identifyBarristerName(
            rawQuestion,
            this.barristersData
        );

        const isIndividualQuestion =
                    isIndividualBarristerQuestion(question);

        // Check whether the question contains a pronoun instead of a name.
        const hasPronounInsteadOfName =
            /\b(he|she|him|her|they|them|his|hers|their)\b/i.test(question);

        // Determine whether a barrister name was actually provided.
       const isNameProvided =
            barristerResult.name !== null ||
            barristerResult.suggestedName !== null ||
            (
                barristerResult.requiresClarification &&
                !isIndividualQuestion
            );

        // Accept the suggested barrister name when an exact match is unavailable.
        if (!barristerResult.name && barristerResult.suggestedName) {
            barristerResult.name = barristerResult.suggestedName;
            barristerResult.suggestedName = null;
            barristerResult.requiresClarification = false;
            barristerResult.clarificationQuestion = null;
        }

        // Pronoun-based searches should not require a barrister name.
        if (hasPronounInsteadOfName && !barristerResult.name) {
            barristerResult.requiresClarification = false;
            barristerResult.clarificationQuestion = null;
        }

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

        // Determine search intent.
        const isBarristerSearch =
            isNameProvided ||
            isIndividualQuestion;

        const hasPracticeArea = practiceAreas.some(
            area => area.mainArea ||
                (area.subAreas && area.subAreas.length > 0)
        );

        const hasYearsFilter =
            yearsFilter.minimumYearsAtBar !== null ||
            yearsFilter.maximumYearsAtBar !== null ||
            yearsFilter.exactYearsAtBar !== null;

        const hasRecognizedAttribute =
            barristerResult.name !== null ||
            hasPracticeArea ||
            genderMatches.length > 0 ||
            hasYearsFilter ||
            qualifications.length > 0 ||
            isIndividualQuestion;

        const needsPracticeAreaClarification =
            practiceAreaResult.requiresClarification &&
            !hasPracticeArea;

        let requiresClarification = false;
        let finalClarificationQuestion = null;

        if (
        barristerResult.requiresClarification &&
        isNameProvided
        ) {
            requiresClarification = true;
            finalClarificationQuestion =
                barristerResult.clarificationQuestion;

        } else if (clarification !== null) {
            requiresClarification = true;
            finalClarificationQuestion = clarification;

        } else if (
            needsPracticeAreaClarification &&
            !hasRecognizedAttribute
        ) {
            requiresClarification = true;
            finalClarificationQuestion =
                practiceAreaResult.clarificationQuestion;

        } else if (!hasRecognizedAttribute) {
            requiresClarification = true;
            finalClarificationQuestion = GREENS_LIST_HELP_MESSAGE;
        }

        return {
            intent: isBarristerSearch
                ? 'BARRISTER_SEARCH'
                : 'LIST_SEARCH',

            isNameProvided,

            operator: 'AND',

            filters: {
                barristerName: barristerResult.name,
                suggestedBarristerName: null,
                profileUrl: barristerResult.profileUrl,
                Id: barristerResult.Id,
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
        if(mode == "all"){ subAreas.push(mainArea) }  // Need to add the mainArea to map to get the all barristers.
        subAreas.forEach((item) => {
           let practiceObj = this.areasOfPracticeData.find((area) => area.name === item);
            if(practiceObj){
                subAreasIds.push(practiceObj.id);
            }
        });
        let chosenPractice = []
        if(mode == "all"){
            this.chosenMainAreas.push(mainArea)       
           // this.chosenSubAreas = this.chosenSubAreas.concat(mainArea)
            this.searchFilters.areaOfPractice = this.searchFilters.areaOfPractice.concat(subAreasIds)
        }else{
            this.chosenSubAreas = this.chosenSubAreas.concat(subAreas)
            this.searchFilters.areaOfPracticeAsk = this.searchFilters.areaOfPracticeAsk.concat(subAreasIds)
        }
        // When user demands for multiple areas in one prompt here this logic again call the glAskGreensPractice component to ask the user select its sub-areas.
        this.promptPractices = this.promptPractices.filter((item) => item.isDisplayed == false)
        if(this.promptPractices.length > 0){ 
            this.promptPractices[0].isDisplayed = true 
            return;
        }
        chosenPractice = this.chosenMainAreas.concat(this.chosenSubAreas)
        this.addMessage('assistant', chosenPractice.join(' + '));
        await this.runSearch();
    }

    async runSearch() {
        try {
            console.log('searchFilters==> ' + JSON.stringify(this.searchFilters))
            const data = await searchBarristers({ jsonString: JSON.stringify(this.searchFilters) });
            const criteriaResponse =  this.buildCriteria();
            this.payload.criteria = criteriaResponse.criteria
            // Out of scope reply to the user
            if(this.intentobj.requiresClarification && this.intentobj.intent == "LIST_SEARCH"){
                this.addMessage('assistant', 'I\'m the Greens List barrister search — I can help you find barristers by name, seniority, years at the bar, gender, accreditations (like Silk, Reader, Mediator, Arbitrator), or area of practice.');
                this.showFollowUpFilters = false;
                this.followUpQuestions = FOLLOWUP_SUGGESTIONS
                this.showFollowUpQuestion  = true;
                window.scrollTo({ top: 0, behavior: 'smooth' });
                return;
            }

            if(criteriaResponse.criteria.length == 0){
                this.payload.barristers = []
                this.handlePublish();
                return;
            }
            console.log('glBarristerListing: search resultss', JSON.stringify(this.searchFilters));
            this.payload.barristers = data;
            this.payload.isSet = true;
            this.payload.chat = this.draftText;
            this.handlePublish();
            this.profileCount = data.length;
            this.showFollowUpFilters = true; // hide the follow-up filters after the search is run
            window.setTimeout(() => {
                const element = this.template.querySelector('c-gl-ask-follow-filters');
            if (element) {
                element.scrollIntoView({
                    behavior: 'smooth',
                    block: 'start',
                    inline: 'nearest',
                    container: 'nearest'
                });
            }
            }, 100); 
        
        } catch (e) {
            console.error('glBarristerListing: search error', e);
        } 
    }

    // Scrolls ONLY the chat box so that the target sits at its top (the page does not move)
    scrollChatTo(selector) {
        const chat = this.template.querySelector('[data-id="chat"]');
        const target = this.template.querySelector(selector);
        if (!chat || !target) return;

        // position of the target inside the chat's scrollable content
        const top =
            target.getBoundingClientRect().top -
            chat.getBoundingClientRect().top +
            chat.scrollTop;

        const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        chat.scrollTo({
            top: Math.max(0, top - 8), // small gap above the element
            behavior: reduceMotion ? 'auto' : 'smooth'
        });
    }

    buildCriteria(){
        let criteria = []
        // Main Areas
        this.chosenMainAreas.forEach((item) => {
            let practiceObj = this.areasOfPracticeData.find((area) => area.name === item);
            if(practiceObj){
                criteria.push({label : item , value : practiceObj.id , type : "mainArea"})
            }
        })

        // Sub Areas
        this.chosenSubAreas.forEach((item) => {
            let practiceObj = this.areasOfPracticeData.find((area) => area.name === item);
            if(practiceObj){
                criteria.push({label : item , value : practiceObj.id , type : "subArea"})
            }
        })

        // Gender
        if(this.searchFilters.gender != this.none){
            criteria.push({label : this.searchFilters.gender , value : this.searchFilters.gender, type : "gender"})
        }

        //Seniority
        if(this.searchFilters.seniority != this.none){
            criteria.push({label : this.searchFilters.seniority , value : this.searchFilters.seniority , type : "seniority"})
        }

        // Accredition
            this.searchFilters.barristerTypes.forEach((item) => {
                criteria.push({label : item , value : item , type : "accredition"})
        })
        
        // User defined years filter criteria
        if(this.searchFilters.minimumYearsAtBar || this.searchFilters.maximumYearsAtBar || this.searchFilters.exactYearsAtBar){
            const yearsCriteria = this.handleUserDefinedYears()
            criteria.push(yearsCriteria)
        }

        // Remove duplicate areas and subareas when user write in the prompt
        criteria = [
            ...new Map(criteria.map(item => [item.value, item])).values()
        ];

        let response = { isIdentical : false , criteria : criteria}
        
        if(this.criteria.length == criteria.length){
            // This identical check due to some one already selected one criteria let say "junior" and then again pmompt I need junior barristers then we sure it intent is relavent not out of scope.
            const isIdentical = JSON.stringify(this.criteria) === JSON.stringify(criteria);
            if(isIdentical){
                response.isIdentical = true;
            }
        }
        this.criteria = criteria
        console.log('intent==> ' + response.isIdentical)
        console.log('Criteria== > ' + JSON.stringify(criteria))
        return response;
    }

    removeCriteria(removeObj){
        console.log(JSON.stringify(removeObj))
        const type = removeObj?.type
        const removedFilter = removeObj?.label
        switch(type) {
            case "mainArea":
                // Need to get the all the sub areas because I have added a sub areas while querying so need to remove all the sub areas related to that.
                let subAreaIds = []
                subAreaIds = this.getAllSubareas(removeObj.label)
                this.searchFilters.areaOfPractice = this.searchFilters.areaOfPractice.filter(item => !subAreaIds.includes(item))
                this.chosenMainAreas = this.chosenMainAreas.filter(item => item != removeObj.label)
                break;
            case "subArea":
                this.searchFilters.areaOfPracticeAsk = this.searchFilters.areaOfPracticeAsk.filter(item => item != removeObj.value)
                this.chosenSubAreas = this.chosenSubAreas.filter(item => item != removeObj.label)
                break;
            case "gender":
                this.searchFilters.gender = this.none
                break;
            case "seniority":
                this.searchFilters.seniority = this.none
                break;
            case "accredition":
                this.searchFilters.barristerTypes = this.searchFilters.barristerTypes.filter(item => item != removeObj.value)
                break;
            case "yearsUserDefined":
                this.searchFilters.maximumYearsAtBar = null
                this.searchFilters.minimumYearsAtBar = null
                this.searchFilters.exactYearsAtBar = null
                break;
        }

        this.addMessage('assistant' , 'I\u2019ve removed the filter \u201C' + removedFilter + '\u201D and refreshed the profiles automatically.')
        this.runSearch()
    }

    handleUserDefinedYears(){
        if(this.searchFilters.minimumYearsAtBar && this.searchFilters.maximumYearsAtBar){
            return {label : `Between ${this.searchFilters.minimumYearsAtBar} - ${this.searchFilters.maximumYearsAtBar}` , value :  `${this.searchFilters.maximumYearsAtBar} - ${this.searchFilters.minimumYearsAtBar}` , type : "yearsUserDefined"}
        }
        if(this.searchFilters.minimumYearsAtBar){
            return {label :  `More than ${this.searchFilters.minimumYearsAtBar}` , value :  this.searchFilters.minimumYearsAtBar , type : "yearsUserDefined"}
        }

        if(this.searchFilters.maximumYearsAtBar){
            return {label :  `Less than ${this.searchFilters.maximumYearsAtBar}` , value :  this.searchFilters.maximumYearsAtBar , type : "yearsUserDefined"}
        }

        if(this.searchFilters.exactYearsAtBar){
            return {label :  `Having ${this.searchFilters.exactYearsAtBar}` , value : this.searchFilters.exactYearsAtBar , type : "yearsUserDefined"}
        }
    }

    handleFilters(event) {
        console.log('Filters changed: ' + JSON.stringify(event.detail));
        const filters = event.detail;
        if(filters.isYearsBarChanged && filters.yearsBar != ""  ){
            this.searchFilters.seniority         = filters.yearsBar
            this.searchFilters.minimumYearsAtBar = null;
            this.searchFilters.maximumYearsAtBar = null;
            this.searchFilters.exactYearsAtBar   = null;
        }

        if(filters.isSeniorityChanged && filters.seniority != ""){
            let barristerTypes = [];
            barristerTypes = this.searchFilters.barristerTypes;
            if(!barristerTypes.includes(filters.seniority)){
                barristerTypes.push(filters.seniority);
            }
            this.searchFilters.barristerTypes = barristerTypes;
        }

        if(filters.isAccreditationChanged && filters.accreditation != ""){
            let barristerTypes = [];
            barristerTypes = this.searchFilters.barristerTypes;
            if(!barristerTypes.includes(filters.accreditation)){
                barristerTypes.push(filters.accreditation);
            }
            this.searchFilters.barristerTypes = barristerTypes;
        }

        if(filters.isGenderChanged && filters.gender != ""){
           this.searchFilters.gender = filters.gender;
        }

        console.log('searchFilters after filters changed : ' + JSON.stringify(this.searchFilters))

        this.runSearch();
    }

    getAllSubareas(areaName){
        const subAreas = this.areasOfPracticeData.filter(item => item.parent == areaName)
        let subAreaIds = []
        subAreas.forEach(item => {
            subAreaIds.push(item.id)
        });
        return subAreaIds;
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

    async getRelatedPractices() {
        try{
            const data = await findBarristers({ recordId: '00396000001k7XMAAY' });
            this.barrister = data;
            console.log('Barristers : ' + JSON.stringify(data))
        }catch(error){
            console.log('Error in getBarristers : ' + JSON.stringify(error))
        }
    }
}