'use strict';

/**
 * ============================================================
 * MANUAL CROP
 * ============================================================
 *
 * Manual crop adjustment with Cropper.js (global from index.html).
 *
 * These methods are mixed into FaceCropApp (see app.js),
 * so `this` is the app: use this.state and this.elements.
 */
export const ManualCropModule = {

    /*
    |--------------------------------------------------------------------------
    | PHASE 4
    | ENABLE MANUAL CROP
    |--------------------------------------------------------------------------
    */

    enableManualCrop() {

        if (!this.state.cropResult) {

            this.showError(
                'Please calculate smart crop first.'
            );

            return;
        }


        /*
        | Cropper.js comes from the CDN.
        */
        if (
            typeof Cropper === 'undefined'
        ) {

            this.showError(
                'Cropper.js library was not loaded. Check index.html.'
            );

            return;
        }


        /*
        | Don't create multiple Cropper instances.
        */
        if (this.state.cropper) {

            return;
        }


        this.clearError();


        /*
        | Hide our custom face boxes.
        | Cropper.js will control the crop UI.
        */
        this.elements.faceOverlay.style.display =
            'none';


        this.elements.cropOverlay.hidden =
            true;


        const outputWidth =
            Number(
                this.elements.cropOutputWidth.value
            );


        const outputHeight =
            Number(
                this.elements.cropOutputHeight.value
            );


        if (
            !outputWidth ||
            !outputHeight
        ) {

            this.showError(
                'Please enter valid crop output dimensions.'
            );


            this.elements.faceOverlay.style.display =
                '';


            return;
        }


        const aspectRatio =
            outputWidth /
            outputHeight;


        try {

            this.state.cropper =
                new Cropper(
                    this.elements.imagePreview,
                    {

                        /*
                        | Keep crop inside image.
                        */
                        viewMode: 1,


                        /*
                        | Allow image movement.
                        */
                        dragMode: 'move',


                        /*
                        | Maintain configured aspect ratio.
                        */
                        aspectRatio:
                            aspectRatio,


                        autoCrop:
                            true,


                        responsive:
                            true,


                        restore:
                            false,


                        guides:
                            true,


                        center:
                            true,


                        highlight:
                            true,


                        background:
                            false,


                        modal:
                            true,


                        movable:
                            true,


                        zoomable:
                            true,


                        rotatable:
                            false,


                        scalable:
                            false,


                        cropBoxMovable:
                            true,


                        cropBoxResizable:
                            true,


                        toggleDragModeOnDblclick:
                            false,


                        /*
                        | Cropper is ready.
                        */
                        ready: () => {

                            /*
                            | Apply the Phase 3
                            | smart crop as the
                            | initial crop area.
                            */
                            this.state.cropper.setData({

                                x:
                                    this.state
                                        .originalSmartCropResult
                                        .x,

                                y:
                                    this.state
                                        .originalSmartCropResult
                                        .y,

                                width:
                                    this.state
                                        .originalSmartCropResult
                                        .width,

                                height:
                                    this.state
                                        .originalSmartCropResult
                                        .height
                            });


                            this.state.manualCropEnabled =
                                true;


                            this.elements.manualCropStatus.textContent =
                                'Manual crop enabled. Drag or resize the crop area.';


                            this.elements.enableManualCropButton.textContent =
                                'Manual Crop Enabled';


                            this.elements.enableManualCropButton.disabled =
                                true;


                            /*
                            | Update coordinates.
                            */
                            this.updateCropFromCropper();
                        },


                        /*
                        | Runs whenever crop changes.
                        */
                        crop: () => {

                            this.updateCropFromCropper();
                        }
                    }
                );


        } catch (error) {

            console.error(
                'Cropper.js initialization failed:',
                error
            );


            this.state.cropper =
                null;


            this.state.manualCropEnabled =
                false;


            this.elements.faceOverlay.style.display =
                '';


            this.showError(
                `Manual crop could not be enabled: ${error.message}`
            );
        }
    },


    /*
    |--------------------------------------------------------------------------
    | PHASE 4
    | UPDATE CROP FROM CROPPER.JS
    |--------------------------------------------------------------------------
    */

    updateCropFromCropper() {

        if (!this.state.cropper) {

            return;
        }


        const cropData =
            this.state.cropper.getData();


        if (!cropData) {

            return;
        }


        const outputWidth =
            Number(
                this.elements.cropOutputWidth.value
            );


        const outputHeight =
            Number(
                this.elements.cropOutputHeight.value
            );


        const targetAspectRatio =
            outputHeight > 0
                ? outputWidth / outputHeight
                : 0;


        const cropResult = {

            x:
                Math.round(
                    cropData.x
                ),

            y:
                Math.round(
                    cropData.y
                ),

            width:
                Math.round(
                    cropData.width
                ),

            height:
                Math.round(
                    cropData.height
                ),

            aspectRatio:
                cropData.height > 0
                    ? Number(
                        (
                            cropData.width /
                            cropData.height
                        ).toFixed(4)
                    )
                    : 0,

            targetAspectRatio:
                Number(
                    targetAspectRatio.toFixed(4)
                )
        };


        /*
        | Save the latest manual crop.
        */
        this.state.cropResult =
            cropResult;


        /*
        | Update UI.
        */
        this.renderCropInformation(
            cropResult
        );


        this.elements.cropStatus.textContent =
            'Manual Crop Updated';


        this.clearExportResult();
    },


    /*
    |--------------------------------------------------------------------------
    | PHASE 4
    | RESET MANUAL CROP
    |--------------------------------------------------------------------------
    */

    resetManualCrop() {

        const originalCrop =
            this.state.originalSmartCropResult;


        if (!originalCrop) {

            return;
        }


        this.clearError();


        /*
        | Restore application state.
        */
        this.state.cropResult =
            {
                ...originalCrop
            };


        this.clearExportResult();


        /*
        | If Cropper.js is active,
        | move Cropper back to original
        | smart crop coordinates.
        */
        if (this.state.cropper) {

            this.state.cropper.setData({

                x:
                    originalCrop.x,

                y:
                    originalCrop.y,

                width:
                    originalCrop.width,

                height:
                    originalCrop.height
            });


            this.renderCropInformation(
                originalCrop
            );


            this.elements.manualCropStatus.textContent =
                'Original smart crop restored.';


            this.elements.cropStatus.textContent =
                'Calculated';


            return;
        }


        /*
        | If manual mode is not active,
        | restore normal orange overlay.
        */
        this.renderCropInformation(
            originalCrop
        );


        this.renderCropOverlay();


        this.elements.manualCropStatus.textContent =
            'Original smart crop restored.';


        this.elements.cropStatus.textContent =
            'Calculated';
    },


    /*
    |--------------------------------------------------------------------------
    | PHASE 4
    | DESTROY CROPPER
    |--------------------------------------------------------------------------
    */

    destroyCropper() {

        if (!this.state.cropper) {

            /*
            | Make sure face overlay is visible.
            */
            if (this.elements.faceOverlay) {

                this.elements.faceOverlay.style.display =
                    '';
            }


            return;
        }


        try {

            this.state.cropper.destroy();

        } catch (error) {

            console.warn(
                'Cropper.js destroy warning:',
                error
            );
        }


        this.state.cropper =
            null;


        this.state.manualCropEnabled =
            false;


        /*
        | Show normal face boxes again.
        */
        this.elements.faceOverlay.style.display =
            '';


        /*
        | Reset manual crop button.
        */
        this.elements.enableManualCropButton.textContent =
            'Enable Manual Crop';


        this.elements.enableManualCropButton.disabled =
            false;
    },
};
