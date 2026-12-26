'use strict';


/**
 * ============================================================
 * TABS (Phase 4)
 * ============================================================
 *
 * Single Image / Batch Processing / Features & Guide.
 * Active tab is kept in the URL hash (#batch) so a refresh
 * or a shared link opens the same tab.
 *
 * These methods are mixed into FaceCropApp (see app.js),
 * so `this` is the app: use this.state and this.elements.
 */
export const TabsModule = {

    /*
    |--------------------------------------------------------------------------
    | INITIALIZE TABS
    |--------------------------------------------------------------------------
    */

    initializeTabs() {

        const hashTab =
            window.location.hash.replace('#', '');

        this.switchTab(
            this.getTabButton(hashTab) ? hashTab : 'single',
            false
        );
    },


    /*
    |--------------------------------------------------------------------------
    | SWITCH TAB
    |--------------------------------------------------------------------------
    |
    | Unknown tab names are ignored.
    */

    switchTab(tabName, updateHash = true) {

        if (!this.getTabButton(tabName)) {
            return;
        }


        this.elements.tabButtons.forEach((button) => {

            const isActive = button.dataset.tab === tabName;

            button.classList.toggle('active', isActive);
            button.setAttribute('aria-selected', String(isActive));
            button.tabIndex = isActive ? 0 : -1;

            // Small screens: tab bar scrolls sideways, keep active tab visible.
            if (isActive) {
                button.scrollIntoView({ block: 'nearest', inline: 'nearest' });
            }
        });


        this.elements.tabPanels.forEach((panel) => {

            panel.hidden = panel.dataset.tabPanel !== tabName;
        });


        if (updateHash) {

            history.replaceState(null, '', `#${tabName}`);
        }


        // Hidden elements have no size: let face boxes / Cropper re-measure.
        if (tabName === 'single') {

            window.dispatchEvent(new Event('resize'));
        }
    },


    /*
    |--------------------------------------------------------------------------
    | KEYBOARD NAVIGATION
    |--------------------------------------------------------------------------
    |
    | Left / Right arrow moves between tabs (accessibility).
    */

    handleTabKeydown(event) {

        if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') {
            return;
        }


        const buttons = this.elements.tabButtons;
        const currentIndex = buttons.indexOf(event.currentTarget);
        const step = event.key === 'ArrowRight' ? 1 : -1;
        const nextButton = buttons[(currentIndex + step + buttons.length) % buttons.length];


        this.switchTab(nextButton.dataset.tab);

        nextButton.focus();
    },


    /*
    |--------------------------------------------------------------------------
    | GET TAB BUTTON
    |--------------------------------------------------------------------------
    */

    getTabButton(tabName) {

        return this.elements.tabButtons.find(
            (button) => button.dataset.tab === tabName
        );
    }
};
