import { LightningElement, track } from 'lwc';
import search from '@salesforce/apex/BarristerSmartSearchController.search';

const SUGGESTIONS = [
    'Find planning barristers',
    'Show junior criminal law barristers',
    'Is Tiphanie Acreman an Accredited Mediator?'
];

export default class GlAskGreens extends LightningElement {
    @track messages = []; // {id, role, content, cssClass, skipContext}
    draftText = '';
    isLoading = false;

    sessionId = 0; // changes on reset so a late reply from the old chat is ignored
    shouldScroll = false;

    // ---------- Default suggestions (first item in the chat) ----------
    get suggestions() {
        return SUGGESTIONS.map((text, index) => ({ id: 'sg' + index, text }));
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

        // The chat so far (failed turns left out) plus this question
        const conversation = [
            ...this.messages.filter((m) => !m.skipContext).map((m) => ({ role: m.role, content: m.content })),
            { role: 'user', content: question }
        ];

        this.addMessage('user', question);
        this.draftText = '';
        this.isLoading = true;

        try {
            const response = await search({ conversation });
            if (session !== this.sessionId) return; // chat was reset while waiting
            console.log(response)
            
         
            this.addMessage('assistant', response.message);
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
}