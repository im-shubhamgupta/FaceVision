'use strict';

/**
 * ============================================================
 * RESET
 * ============================================================
 *
 * Clears crop, image and full application state.
 *
 * These methods are mixed into FaceCropApp (see app.js),
 * so `this` is the app: use this.state and this.elements.
 */
export const ResetModule = {

    /*
    |--------------------------------------------------------------------------
    | CLEAR CROP RESULT
    |--------------------------------------------------------------------------
    */

    clearCropResult() {

        /*
        | This function now exists in the complete
        | app.js, so there is no need to add it separately.
        */
        this.destroyCropper();


        this.state.cropResult =
            null;


        this.state.originalSmartCropResult =
            null;


        this.state.manualCropEnabled =
            false;


        /*
        | Hide orange crop overlay.
        */
        this.elements.cropOverlay.hidden =
            true;


        /*
        | Hide crop information.
        */
        this.elements.cropInformation.hidden =
            true;


        /*
        | Hide Phase 4 controls.
        */
        this.elements.manualCropControls.hidden =
            true;


        /*
        | Reset Phase 4 status.
        */
        this.elements.manualCropStatus.textContent =
            'Manual crop is not enabled.';


        this.elements.enableManualCropButton.textContent =
            'Enable Manual Crop';


        this.elements.enableManualCropButton.disabled =
            false;


        /*
        | Hide Phase 5 export section.
        */
        this.clearExportResult();

        this.elements.imageExportSection.hidden =
            true;


        /*
        | Show face boxes again.
        */
        this.elements.faceOverlay.style.display =
            '';
    },


    /*
    |--------------------------------------------------------------------------
    | RESET IMAGE STATE
    |--------------------------------------------------------------------------
    */

    resetImageState() {

        this.destroyCropper();


        this.state.detectedFaces =
            [];


        this.state.selectedFaceId =
            null;


        this.state.cropResult =
            null;


        this.state.originalSmartCropResult =
            null;


        this.state.manualCropEnabled =
            false;


        this.elements.faceOverlay.innerHTML =
            '';


        this.elements.faceOverlay.style.display =
            '';


        this.elements.faceResult.hidden =
            true;


        this.elements.smartCropSettings.hidden =
            true;


        this.elements.cropOverlay.hidden =
            true;


        this.elements.cropInformation.hidden =
            true;


        this.elements.manualCropControls.hidden =
            true;


        this.elements.faceTiltPanel.hidden =
            true;


        this.elements.manualCropStatus.textContent =
            'Manual crop is not enabled.';


        this.elements.enableManualCropButton.textContent =
            'Enable Manual Crop';


        this.elements.enableManualCropButton.disabled =
            false;


        this.clearExportResult();

        this.elements.imageExportSection.hidden =
            true;
    },


    /*
    |--------------------------------------------------------------------------
    | RESET APPLICATION
    |--------------------------------------------------------------------------
    */

    resetApplication(clearErrorMessage = true) {

        /*
        | Destroy Cropper.js first.
        */
        this.destroyCropper();


        /*
        | Release object URL.
        */
        if (this.state.imageUrl) {

            URL.revokeObjectURL(
                this.state.imageUrl
            );
        }


        /*
        | Reset state.
        */
        this.state.selectedFile =
            null;


        this.state.imageUrl =
            null;


        this.state.detectedFaces =
            [];


        this.state.selectedFaceId =
            null;


        this.state.cropResult =
            null;


        this.state.originalSmartCropResult =
            null;


        this.state.manualCropEnabled =
            false;


        this.state.straightenedAngle =
            null;


        this.elements.faceTiltPanel.hidden =
            true;


        /*
        | Reset file input.
        */
        this.elements.fileInput.value =
            '';


        /*
        | Reset image.
        | Remove handlers first, otherwise an empty src fires onerror.
        */
        this.elements.imagePreview.onload =
            null;

        this.elements.imagePreview.onerror =
            null;

        this.elements.imagePreview.removeAttribute(
            'src'
        );


        /*
        | Hide sections.
        */
        this.elements.imageSection.hidden =
            true;


        this.elements.faceResult.hidden =
            true;


        this.elements.smartCropSettings.hidden =
            true;


        this.elements.cropOverlay.hidden =
            true;


        this.elements.cropInformation.hidden =
            true;


        this.elements.manualCropControls.hidden =
            true;


        /*
        | Clear face overlay.
        */
        this.elements.faceOverlay.innerHTML =
            '';


        this.elements.faceOverlay.style.display =
            '';


        /*
        | Reset manual crop UI.
        */
        this.elements.manualCropStatus.textContent =
            'Manual crop is not enabled.';


        this.elements.enableManualCropButton.textContent =
            'Enable Manual Crop';


        this.elements.enableManualCropButton.disabled =
            false;


        /*
        | Reset metadata.
        */
        this.elements.metaFileName.textContent =
            '-';


        this.elements.metaFileSize.textContent =
            '-';


        this.elements.metaMimeType.textContent =
            '-';


        this.elements.metaResolution.textContent =
            '-';


        this.elements.metaAspectRatio.textContent =
            '-';


        this.elements.metaOrientation.textContent =
            '-';


        /*
        | Reset buttons.
        */
        this.elements.detectFaceButton.disabled =
            false;


        this.elements.autoCropButton.disabled =
            true;


        /*
        | Reset Phase 5 export.
        */
        this.clearExportResult();

        this.elements.imageExportSection.hidden =
            true;


        if (clearErrorMessage) {

            this.clearError();
        }
    },
};
