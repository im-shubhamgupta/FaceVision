'use strict';

import { APP_CONFIG } from '../config.js';


/**
 * ============================================================
 * CROP PRESETS (Phase 3)
 * ============================================================
 *
 * Preset list (avatar, portrait, passport ...) and face position.
 * A preset sets output size, face padding and face position.
 * Options come from APP_CONFIG.smartCrop.presets / facePositions.
 *
 * These methods are mixed into FaceCropApp (see app.js),
 * so `this` is the app: use this.state and this.elements.
 */
export const CropPresetModule = {

    /*
    |--------------------------------------------------------------------------
    | INITIALIZE CROP PRESETS
    |--------------------------------------------------------------------------
    */

    initializeCropPresets() {

        const { presets, facePositions, defaultPreset } =
            APP_CONFIG.smartCrop;


        this.fillSelectOptions(
            this.elements.cropPreset,
            [
                ...Object.entries(presets).map(
                    ([key, preset]) => ({ value: key, label: preset.label })
                ),
                { value: 'custom', label: 'Custom size' }
            ]
        );


        this.fillSelectOptions(
            this.elements.cropFacePosition,
            Object.values(facePositions).map(
                (position) => ({ value: position.value, label: position.label })
            )
        );


        this.applyCropPreset(defaultPreset);
    },


    /*
    |--------------------------------------------------------------------------
    | FILL SELECT OPTIONS
    |--------------------------------------------------------------------------
    |
    | options: [{ value, label }]. Uses textContent (no HTML injection).
    */

    fillSelectOptions(selectElement, options) {

        selectElement.innerHTML = '';

        options.forEach((option) => {

            const element = document.createElement('option');

            element.value = option.value;
            element.textContent = option.label;

            selectElement.appendChild(element);
        });
    },


    /*
    |--------------------------------------------------------------------------
    | APPLY CROP PRESET
    |--------------------------------------------------------------------------
    |
    | 'custom' keeps the current size and padding.
    | Unknown keys are ignored.
    */

    applyCropPreset(presetKey) {

        const preset =
            APP_CONFIG.smartCrop.presets[presetKey];


        this.elements.cropPreset.value =
            preset ? presetKey : 'custom';


        if (!preset) {
            return;
        }


        const engineConfig =
            this.state.smartCropEngine.config;

        engineConfig.horizontalPadding = preset.horizontalPadding;
        engineConfig.verticalPadding = preset.verticalPadding;
        engineConfig.faceVerticalPosition = preset.faceVerticalPosition;


        this.elements.cropOutputWidth.value = preset.outputWidth;
        this.elements.cropOutputHeight.value = preset.outputHeight;
        this.elements.cropFacePosition.value = String(preset.faceVerticalPosition);


        // Also clears an old crop, because the target changed.
        this.updateCropConfiguration();
    },


    /*
    |--------------------------------------------------------------------------
    | UPDATE FACE POSITION
    |--------------------------------------------------------------------------
    */

    updateFacePosition() {

        const value =
            Number(this.elements.cropFacePosition.value);


        if (!Number.isFinite(value) || value <= 0 || value >= 1) {
            return;
        }


        this.state.smartCropEngine.config.faceVerticalPosition =
            value;


        if (this.state.cropResult) {

            this.clearCropResult();
        }
    }
};
