'use strict';

/**
 * ============================================================
 * SMART CROP
 * ============================================================
 *
 * Automatic crop around the selected face, crop overlay and crop info.
 *
 * These methods are mixed into FaceCropApp (see app.js),
 * so `this` is the app: use this.state and this.elements.
 */
export const SmartCropModule = {

    /*
    |--------------------------------------------------------------------------
    | UPDATE CROP CONFIGURATION
    |--------------------------------------------------------------------------
    */

    updateCropConfiguration() {

        const width =
            Number(
                this.elements.cropOutputWidth.value
            );


        const height =
            Number(
                this.elements.cropOutputHeight.value
            );


        if (
            !width ||
            !height ||
            width <= 0 ||
            height <= 0
        ) {

            return;
        }


        if (!this.state.smartCropEngine) {

            return;
        }


        this.state.smartCropEngine.config.outputWidth =
            width;


        this.state.smartCropEngine.config.outputHeight =
            height;


        const ratio =
            width / height;


        this.elements.cropTargetAspectRatio.textContent =
            ratio.toFixed(2);


        /*
        | If crop already exists, the old crop
        | is no longer valid.
        */
        if (this.state.cropResult) {

            this.clearCropResult();
        }
    },


    /*
    |--------------------------------------------------------------------------
    | CALCULATE SMART CROP
    |--------------------------------------------------------------------------
    */

    calculateSmartCrop() {

        const selectedFace =
            this.state.detectedFaces.find(
                (face) =>
                    face.id ===
                    this.state.selectedFaceId
            );


        if (!selectedFace) {

            this.showError(
                'Please select a face first.'
            );

            return;
        }


        const image = {

            width:
                this.elements.imagePreview.naturalWidth,

            height:
                this.elements.imagePreview.naturalHeight
        };


        try {

            const cropResult =
                this.state.smartCropEngine.calculate(
                    selectedFace,
                    image
                );


            console.log(
                'Smart Crop Result:',
                cropResult
            );


            /*
            | Current crop.
            */
            this.state.cropResult =
                {
                    ...cropResult
                };


            /*
            | Keep original smart crop.
            | This is used by Reset Manual Crop.
            */
            this.state.originalSmartCropResult =
                {
                    ...cropResult
                };


            /*
            | Make sure an old Cropper instance
            | does not remain active.
            */
            this.destroyCropper();


            /*
            | Show Phase 4 controls.
            */
            this.elements.manualCropControls.hidden =
                false;


            this.elements.manualCropStatus.textContent =
                'Smart crop calculated. You can now enable manual adjustment.';


            /*
            | Show Phase 5 export section.
            */
            this.clearExportResult();

            this.elements.imageExportSection.hidden =
                false;


            this.state.manualCropEnabled =
                false;


            /*
            | Show crop information.
            */
            this.renderCropInformation(
                cropResult
            );


            /*
            | Show orange crop overlay.
            */
            this.renderCropOverlay();


            this.elements.cropStatus.textContent =
                'Calculated';


        } catch (error) {

            console.error(
                'Smart crop failed:',
                error
            );


            this.showError(
                `Smart crop failed: ${error.message}`
            );
        }
    },


    /*
    |--------------------------------------------------------------------------
    | RENDER SMART CROP OVERLAY
    |--------------------------------------------------------------------------
    */

    renderCropOverlay() {

        const crop =
            this.state.cropResult;


        if (!crop) {

            this.elements.cropOverlay.hidden =
                true;

            return;
        }


        const image =
            this.elements.imagePreview;


        if (
            !image.naturalWidth ||
            !image.naturalHeight
        ) {

            return;
        }


        const scaleX =
            image.clientWidth /
            image.naturalWidth;


        const scaleY =
            image.clientHeight /
            image.naturalHeight;


        this.elements.cropOverlay.style.left =
            `${crop.x * scaleX}px`;


        this.elements.cropOverlay.style.top =
            `${crop.y * scaleY}px`;


        this.elements.cropOverlay.style.width =
            `${crop.width * scaleX}px`;


        this.elements.cropOverlay.style.height =
            `${crop.height * scaleY}px`;


        this.elements.cropOverlay.hidden =
            false;
    },


    /*
    |--------------------------------------------------------------------------
    | RENDER CROP INFORMATION
    |--------------------------------------------------------------------------
    */

    renderCropInformation(crop) {

        this.elements.cropInformation.hidden =
            false;


        this.elements.cropX.textContent =
            `${Math.round(crop.x)}px`;


        this.elements.cropY.textContent =
            `${Math.round(crop.y)}px`;


        this.elements.cropWidth.textContent =
            `${Math.round(crop.width)}px`;


        this.elements.cropHeight.textContent =
            `${Math.round(crop.height)}px`;


        this.elements.cropAspectRatio.textContent =
            Number(
                crop.aspectRatio
            ).toFixed(2);


        this.updateCropQualityWarning(
            crop
        );
    },


    /*
    |--------------------------------------------------------------------------
    | CROP QUALITY WARNING
    |--------------------------------------------------------------------------
    |
    | If the crop is smaller than the output size,
    | the image is upscaled and will look blurry.
    */

    updateCropQualityWarning(crop) {

        const outputWidth =
            Number(this.elements.cropOutputWidth.value);

        const outputHeight =
            Number(this.elements.cropOutputHeight.value);


        const isUpscaled =
            crop.width < outputWidth ||
            crop.height < outputHeight;


        this.elements.cropQualityWarning.hidden =
            !isUpscaled;


        this.elements.cropQualityWarning.textContent =
            isUpscaled
                ? `Low resolution: the crop is only ${Math.round(crop.width)} × ${Math.round(crop.height)}px but the output is ${outputWidth} × ${outputHeight}px, so the final image may look blurry. Use a higher-resolution photo or a smaller output size.`
                : '';
    },


    /*
    |--------------------------------------------------------------------------
    | CLAMP CROP TO IMAGE
    |--------------------------------------------------------------------------
    |
    | Rounding can push a crop 1px outside the image.
    | Keep it inside so the exporter does not reject it.
    */

    clampCropToImage(crop, imageWidth, imageHeight) {

        const x =
            Math.min(Math.max(0, Math.round(crop.x)), imageWidth - 1);

        const y =
            Math.min(Math.max(0, Math.round(crop.y)), imageHeight - 1);


        return {

            x,

            y,

            width:
                Math.max(1, Math.min(Math.round(crop.width), imageWidth - x)),

            height:
                Math.max(1, Math.min(Math.round(crop.height), imageHeight - y))
        };
    },
};
