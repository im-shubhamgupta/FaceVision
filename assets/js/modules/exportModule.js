'use strict';

/**
 * ============================================================
 * IMAGE EXPORT
 * ============================================================
 *
 * Generate the final image, preview and download.
 *
 * These methods are mixed into FaceCropApp (see app.js),
 * so `this` is the app: use this.state and this.elements.
 */
export const ExportModule = {

    /*
    |--------------------------------------------------------------------------
    | PHASE 5
    | GENERATE FINAL IMAGE
    |--------------------------------------------------------------------------
    */

    async generateImage() {

        if (!this.state.cropResult) {

            this.showError(
                'Please calculate smart crop first.'
            );

            return;
        }


        this.clearError();

        this.clearExportResult();


        const image =
            this.elements.imagePreview;

        const format =
            this.elements.exportFormat.value;

        /*
        | UI quality is 10-100, exporter expects 0-1.
        */
        const quality =
            Number(this.elements.exportQuality.value) / 100;

        const crop =
            this.clampCropToImage(
                this.state.cropResult,
                image.naturalWidth,
                image.naturalHeight
            );


        this.elements.generateImageButton.disabled =
            true;

        this.elements.exportStatus.textContent =
            'Generating...';


        try {

            const result =
                await this.state.imageExporter.export(
                    image,
                    crop,
                    Number(this.elements.cropOutputWidth.value),
                    Number(this.elements.cropOutputHeight.value),
                    format,
                    quality
                );


            this.state.exportResult =
                result;


            this.elements.exportPreview.src =
                result.url;

            this.elements.exportPreviewWrapper.hidden =
                false;

            this.elements.exportDimensions.textContent =
                `${result.width} × ${result.height}`;

            this.elements.exportFormatLabel.textContent =
                this.state.imageExporter.getFormatLabel(result.format);

            this.elements.exportFileSize.textContent =
                this.formatFileSize(result.size);

            this.elements.downloadImageButton.disabled =
                false;

            this.elements.exportStatus.textContent =
                'Generated';

        } catch (error) {

            console.error(
                'Image export failed:',
                error
            );

            this.elements.exportStatus.textContent =
                'Failed';

            this.showError(
                `Image could not be generated: ${error.message}`
            );

        } finally {

            this.elements.generateImageButton.disabled =
                false;
        }
    },


    /*
    |--------------------------------------------------------------------------
    | PHASE 5
    | DOWNLOAD FINAL IMAGE
    |--------------------------------------------------------------------------
    */

    downloadImage() {

        const result =
            this.state.exportResult;


        if (!result) {

            this.showError(
                'Please generate the final image first.'
            );

            return;
        }


        const link =
            document.createElement('a');

        link.href =
            result.url;

        link.download =
            this.state.imageExporter.createFileName(
                this.state.selectedFile?.name,
                result.format
            );


        document.body.appendChild(link);

        link.click();

        link.remove();
    },


    /*
    |--------------------------------------------------------------------------
    | PHASE 5
    | CLEAR EXPORT RESULT
    |--------------------------------------------------------------------------
    |
    | Called when crop, format or quality changes,
    | so an outdated image is never downloaded.
    */

    clearExportResult() {

        if (this.state.exportResult) {

            URL.revokeObjectURL(
                this.state.exportResult.url
            );
        }


        this.state.exportResult =
            null;

        this.elements.exportPreview.removeAttribute(
            'src'
        );

        this.elements.exportPreviewWrapper.hidden =
            true;

        this.elements.exportDimensions.textContent =
            '-';

        this.elements.exportFormatLabel.textContent =
            '-';

        this.elements.exportFileSize.textContent =
            '-';

        this.elements.downloadImageButton.disabled =
            true;

        this.elements.exportStatus.textContent =
            'Ready';
    },
};
