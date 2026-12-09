import { LightningElement } from 'lwc';
import { GENDER_RULES , GREENS_LIST_HELP_MESSAGE } from 'c/askGreensUtility';
import {normalise, identifyBarristerName, identifyPracticeAreaHierarchy, identifyPracticeArea, findMatches, identifyYears, findQualificationMatches , identifyClarification} from 'c/askGreensUtility';
export default class AskGreensIntent extends LightningElement {
    question = '';
    intent = null;
    clarificationQuestion = '';

    get hasIntent() {
        return this.intent !== null;
    }

    get intentJson() {
        return this.intent
            ? JSON.stringify(this.intent, null, 2)
            : '';
    }

    handleQuestionChange(event) {
        this.question = event.target.value;
    }

    handleIdentify() {
        this.intent = this.identifyIntent(this.question);
        this.clarificationQuestion =
            this.intent.clarificationQuestion || '';
    }

    handleClear() {
        this.question = '';
        this.intent = null;
        this.clarificationQuestion = '';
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

        const genderMatches = findMatches(
            question,
            GENDER_RULES
        );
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

}