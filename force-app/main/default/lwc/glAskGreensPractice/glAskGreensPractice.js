import { LightningElement, api } from 'lwc';
import { PRACTICE_AREA_HIERARCHY } from 'c/askGreensUtility';

/**
 * Child of glAskGreens.
 * Receives the recognised main area (e.g. "Criminal") and lists its sub-areas from
 * PRACTICE_AREA_HIERARCHY = [{ mainArea: 'Criminal', subAreas: ['...', '...'] }, ...].
 * The two buttons at the bottom send the result with ONE event, 'subareasselected':
 *   "No further preference - show all matches" -> detail: { mainArea, subAreas: [all sub-areas], mode: 'all' }
 *   "Apply selected sub-areas"                 -> detail: { mainArea, subAreas: [selected],      mode: 'selected' }
 */
export default class GlAskGreensPractice extends LightningElement {
    _mainArea = '';
    selected = []; // selected sub-area names

    @api
    get mainArea() {
        return this._mainArea;
    }
    set mainArea(value) {
        const next = (value || '').trim();
        if (next.toLowerCase() !== this._mainArea.toLowerCase()) {
            this.selected = []; // a different main area starts with nothing selected
        }
        this._mainArea = next;
    }

    /** Selected sub-areas, in the same order as the list (for the parent to read) */
    @api
    get selectedSubAreas() {
        return this.subAreaNames.filter((name) => this.selected.includes(name));
    }

    // ---------- Sub-areas of the main area ----------
    get hierarchyEntry() {
        const wanted = this._mainArea.toLowerCase();
        return (PRACTICE_AREA_HIERARCHY || []).find(
            (item) => (item.mainArea || '').toLowerCase() === wanted
        );
    }

    get subAreaNames() {
        const entry = this.hierarchyEntry;
        return entry && Array.isArray(entry.subAreas) ? entry.subAreas : [];
    }

    get tiles() {
        const picked = new Set(this.selected);
        return this.subAreaNames.map((name) => {
            const isSelected = picked.has(name);
            return {
                name,
                isSelected,
                ariaPressed: String(isSelected),
                tileClass: isSelected ? 'tile is-selected' : 'tile'
            };
        });
    }

    get hasSubAreas() {
        return this.subAreaNames.length > 0;
    }

    // ---------- Selection ----------
    handleToggle(event) {
        const name = event.currentTarget.dataset.name;
        this.selected = this.selected.includes(name)
            ? this.selected.filter((n) => n !== name)
            : [...this.selected, name];
    }

    get canonicalMainArea() {
        return this.hierarchyEntry ? this.hierarchyEntry.mainArea : this._mainArea;
    }

    get isApplyDisabled() {
        return this.selected.length === 0;
    }

    // "No further preference - show all matches": the main area with ALL of its sub-areas
    handleNoPreference() {
        this.sendResult([...this.subAreaNames], 'all');
    }

    // "Apply selected sub-areas": only what the visitor ticked
    handleApply() {
        if (this.isApplyDisabled) {
            return;
        }
        this.sendResult(this.selectedSubAreas, 'selected');
    }

    sendResult(subAreas, mode) {
        this.dispatchEvent(
            new CustomEvent('subareasselected', {
                detail: { mainArea: this.canonicalMainArea, subAreas, mode }
            })
        );
    }
}