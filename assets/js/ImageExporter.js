'use strict';

import { APP_CONFIG } from './config.js';


/**
 * ============================================================
 * IMAGE EXPORTER
 * ============================================================
 *
 * Responsible for:
 *
 * 1. Creating Canvas
 * 2. Drawing the selected crop
 * 3. Resizing output
 * 4. Converting Canvas to Blob
 * 5. Creating downloadable image
 *
 * This class does NOT:
 *
 * - Detect faces
 * - Select faces
 * - Calculate smart crop
 * - Control Cropper.js
 * - Manipulate application UI
 *
 * It only handles image generation/export.
 */
export class ImageExporter {

    constructor(config = APP_CONFIG.imageExport) {

        this.config =
            config;
    }


    /*
    |--------------------------------------------------------------------------
    | EXPORT IMAGE
    |--------------------------------------------------------------------------
    */

    async export(
        imageElement,
        crop,
        outputWidth,
        outputHeight,
        format,
        quality
    ) {

        /*
        | Validate image.
        */
        this.validateImage(
            imageElement
        );


        /*
        | Validate crop.
        */
        this.validateCrop(
            crop,
            imageElement.naturalWidth,
            imageElement.naturalHeight
        );


        /*
        | Validate output dimensions.
        */
        this.validateOutputDimensions(
            outputWidth,
            outputHeight
        );


        /*
        | Normalize format.
        */
        const outputFormat =
            this.normalizeFormat(
                format
            );


        /*
        | Normalize quality.
        */
        const outputQuality =
            this.normalizeQuality(
                quality
            );


        /*
        | Create Canvas.
        */
        const canvas =
            document.createElement(
                'canvas'
            );


        canvas.width =
            Math.round(
                outputWidth
            );


        canvas.height =
            Math.round(
                outputHeight
            );


        const context =
            canvas.getContext(
                '2d',
                {
                    alpha:
                        outputFormat !== 'image/jpeg'
                }
            );


        if (!context) {

            throw new Error(
                'Unable to create Canvas 2D context.'
            );
        }


        /*
        | Improve image rendering quality.
        */
        context.imageSmoothingEnabled =
            true;


        context.imageSmoothingQuality =
            'high';


        /*
        | JPEG does not support transparency.
        |
        | Fill background before drawing.
        */
        if (
            outputFormat ===
            'image/jpeg'
        ) {

            context.fillStyle =
                '#ffffff';

            context.fillRect(
                0,
                0,
                canvas.width,
                canvas.height
            );
        }


        /*
        | Draw the selected portion
        | of the original image.
        |
        | Source:
        |
        | crop.x
        | crop.y
        | crop.width
        | crop.height
        |
        | Destination:
        |
        | 0
        | 0
        | outputWidth
        | outputHeight
        */
        context.drawImage(

            imageElement,

            crop.x,
            crop.y,
            crop.width,
            crop.height,

            0,
            0,
            canvas.width,
            canvas.height
        );


        /*
        | Convert Canvas into Blob.
        */
        const blob =
            await this.canvasToBlob(
                canvas,
                outputFormat,
                outputQuality
            );


        /*
        | Create object URL.
        */
        const url =
            URL.createObjectURL(
                blob
            );


        return {

            blob,

            url,

            width:
                canvas.width,

            height:
                canvas.height,

            format:
                outputFormat,

            quality:
                outputQuality,

            size:
                blob.size
        };
    }


    /*
    |--------------------------------------------------------------------------
    | VALIDATE IMAGE
    |--------------------------------------------------------------------------
    */

    validateImage(imageElement) {

        if (!imageElement) {

            throw new Error(
                'Image element is required.'
            );
        }


        if (
            !imageElement.naturalWidth ||
            !imageElement.naturalHeight
        ) {

            throw new Error(
                'Image is not loaded correctly.'
            );
        }
    }


    /*
    |--------------------------------------------------------------------------
    | VALIDATE CROP
    |--------------------------------------------------------------------------
    */

    validateCrop(
        crop,
        imageWidth,
        imageHeight
    ) {

        if (!crop) {

            throw new Error(
                'Crop coordinates are required.'
            );
        }


        const values = [
            crop.x,
            crop.y,
            crop.width,
            crop.height
        ];


        if (
            values.some(
                value =>
                    !Number.isFinite(
                        Number(value)
                    )
            )
        ) {

            throw new Error(
                'Crop coordinates contain invalid values.'
            );
        }


        if (
            crop.width <= 0 ||
            crop.height <= 0
        ) {

            throw new Error(
                'Crop width and height must be greater than zero.'
            );
        }


        /*
        | Crop must remain inside image.
        */
        if (
            crop.x < 0 ||
            crop.y < 0
        ) {

            throw new Error(
                'Crop cannot start outside the image.'
            );
        }


        if (
            crop.x + crop.width >
            imageWidth
        ) {

            throw new Error(
                'Crop exceeds the image width.'
            );
        }


        if (
            crop.y + crop.height >
            imageHeight
        ) {

            throw new Error(
                'Crop exceeds the image height.'
            );
        }
    }


    /*
    |--------------------------------------------------------------------------
    | VALIDATE OUTPUT DIMENSIONS
    |--------------------------------------------------------------------------
    */

    validateOutputDimensions(
        width,
        height
    ) {

        const outputWidth =
            Number(width);

        const outputHeight =
            Number(height);


        if (
            !Number.isFinite(
                outputWidth
            ) ||
            !Number.isFinite(
                outputHeight
            )
        ) {

            throw new Error(
                'Output dimensions must be valid numbers.'
            );
        }


        if (
            outputWidth <= 0 ||
            outputHeight <= 0
        ) {

            throw new Error(
                'Output width and height must be greater than zero.'
            );
        }


        if (
            outputWidth >
            this.config.maxWidth
        ) {

            throw new Error(
                `Output width cannot exceed ${this.config.maxWidth}px.`
            );
        }


        if (
            outputHeight >
            this.config.maxHeight
        ) {

            throw new Error(
                `Output height cannot exceed ${this.config.maxHeight}px.`
            );
        }
    }


    /*
    |--------------------------------------------------------------------------
    | NORMALIZE FORMAT
    |--------------------------------------------------------------------------
    */

    normalizeFormat(format) {

        if (
            !this.config.supportedFormats
                .includes(format)
        ) {

            throw new Error(
                'Unsupported image export format.'
            );
        }


        return format;
    }


    /*
    |--------------------------------------------------------------------------
    | NORMALIZE QUALITY
    |--------------------------------------------------------------------------
    */

    normalizeQuality(quality) {

        const value =
            Number(
                quality
            );


        if (
            !Number.isFinite(value)
        ) {

            return this.config.defaultQuality;
        }


        return Math.min(
            1,
            Math.max(
                0,
                value
            )
        );
    }


    /*
    |--------------------------------------------------------------------------
    | CANVAS → BLOB
    |--------------------------------------------------------------------------
    */

    canvasToBlob(
        canvas,
        format,
        quality
    ) {

        return new Promise(
            (resolve, reject) => {

                canvas.toBlob(
                    (blob) => {

                        if (!blob) {

                            reject(
                                new Error(
                                    'Unable to generate image blob.'
                                )
                            );

                            return;
                        }


                        resolve(
                            blob
                        );
                    },

                    format,

                    quality
                );
            }
        );
    }


    /*
    |--------------------------------------------------------------------------
    | FILE EXTENSION
    |--------------------------------------------------------------------------
    */

    getFileExtension(format) {

        switch (format) {

            case 'image/jpeg':
                return 'jpg';

            case 'image/png':
                return 'png';

            case 'image/webp':
                return 'webp';

            default:
                return 'jpg';
        }
    }


    /*
    |--------------------------------------------------------------------------
    | MIME LABEL
    |--------------------------------------------------------------------------
    */

    getFormatLabel(format) {

        switch (format) {

            case 'image/jpeg':
                return 'JPEG';

            case 'image/png':
                return 'PNG';

            case 'image/webp':
                return 'WEBP';

            default:
                return format;
        }
    }


    /*
    |--------------------------------------------------------------------------
    | CREATE FILE NAME
    |--------------------------------------------------------------------------
    */

    createFileName(
        originalFileName,
        format
    ) {

        const originalName =
            originalFileName
                ? originalFileName
                    .replace(
                        /\.[^/.]+$/,
                        ''
                    )
                : 'face-crop';


        const extension =
            this.getFileExtension(
                format
            );


        return `${originalName}-cropped.${extension}`;
    }
}