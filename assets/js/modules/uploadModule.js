'use strict';

import { validateImageFile, validateImageSize } from '../utils/imageValidation.js';


/**
 * ============================================================
 * UPLOAD
 * ============================================================
 *
 * Upload, file validation and image metadata.
 *
 * These methods are mixed into FaceCropApp (see app.js),
 * so `this` is the app: use this.state and this.elements.
 */
export const UploadModule = {

    /*
    |--------------------------------------------------------------------------
    | HANDLE FILE
    |--------------------------------------------------------------------------
    */

    handleFile(file) {

        this.clearError();


        const validation =
            this.validateFile(file);


        if (!validation.valid) {

            this.showError(
                validation.message
            );

            return;
        }


        /*
        | Clear previous image state.
        */
        this.resetImageState();


        /*
        | Release the previous image URL (memory leak fix).
        */
        if (this.state.imageUrl) {

            URL.revokeObjectURL(
                this.state.imageUrl
            );
        }


        this.state.selectedFile =
            file;


        // New upload: not straightened.
        this.state.straightenedAngle =
            null;


        this.state.imageUrl =
            URL.createObjectURL(file);


        /*
        | Set handlers before src so no event is missed.
        */
        this.elements.imagePreview.onerror =
            () => {

                this.showError(
                    'This image could not be read. The file may be damaged.'
                );

                this.resetApplication(false);
            };


        this.elements.imagePreview.onload =
            () => {

                const image =
                    this.elements.imagePreview;


                /*
                | Minimum dimension check needs the loaded image.
                */
                const sizeCheck =
                    validateImageSize(image.naturalWidth, image.naturalHeight);

                if (!sizeCheck.valid) {

                    this.showError(
                        sizeCheck.message
                    );

                    this.resetApplication(false);

                    return;
                }


                this.updateImageMetadata();


                this.elements.imageSection.hidden =
                    false;


                this.elements.detectFaceButton.disabled =
                    false;


                this.renderFaceBoxes();
            };


        this.elements.imagePreview.src =
            this.state.imageUrl;
    },


    /*
    |--------------------------------------------------------------------------
    | VALIDATE FILE
    |--------------------------------------------------------------------------
    */

    validateFile(file) {

        // Shared rules: utils/imageValidation.js
        return validateImageFile(file);
    },


    /*
    |--------------------------------------------------------------------------
    | IMAGE METADATA
    |--------------------------------------------------------------------------
    */

    updateImageMetadata() {

        const image =
            this.elements.imagePreview;


        const width =
            image.naturalWidth;


        const height =
            image.naturalHeight;


        const aspectRatio =
            this.calculateAspectRatio(
                width,
                height
            );


        this.elements.metaFileName.textContent =
            this.state.selectedFile.name;


        this.elements.metaFileSize.textContent =
            this.formatFileSize(
                this.state.selectedFile.size
            );


        this.elements.metaMimeType.textContent =
            this.state.selectedFile.type;


        this.elements.metaResolution.textContent =
            `${width} × ${height}`;


        this.elements.metaAspectRatio.textContent =
            aspectRatio;


        this.elements.metaOrientation.textContent =
            this.getOrientation(
                width,
                height
            );
    },
};
