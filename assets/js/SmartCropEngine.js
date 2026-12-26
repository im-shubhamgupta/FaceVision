'use strict';

import { APP_CONFIG } from './config.js';

/**
 * SmartCropEngine
 *
 * Responsible for calculating a crop rectangle
 * around a selected face.
 *
 * This class does NOT:
 * - modify the image
 * - generate a new image
 * - download anything
 *
 * It only calculates:
 *
 * x
 * y
 * width
 * height
 */
export class SmartCropEngine {

    constructor(config = APP_CONFIG.smartCrop) {
        this.config = config;
    }

    /**
     * Calculate smart crop for a selected face.
     *
     * @param {Object} face
     * @param {Object} image
     *
     * @returns {Object}
     */
    calculate(face, image) {

        if (!face || !face.boundingBox) {
            throw new Error('A valid face is required for smart crop.');
        }

        if (!image || !image.width || !image.height) {
            throw new Error('Valid image dimensions are required.');
        }

        const imageWidth = image.width;
        const imageHeight = image.height;

        const faceBox = face.boundingBox;

        const targetAspectRatio =
            this.getTargetAspectRatio();

        /*
         * Face center.
         */
        const faceCenterX =
            faceBox.originX + (faceBox.width / 2);

        const faceCenterY =
            faceBox.originY + (faceBox.height / 2);

        /*
         * Calculate minimum crop size required
         * to keep the face with padding.
         */
        const minimumCropWidth =
            faceBox.width *
            (1 + (this.config.horizontalPadding * 2));

        const minimumCropHeight =
            faceBox.height *
            (1 + (this.config.verticalPadding * 2));

        /*
         * Start with the minimum required dimensions.
         */
        let cropWidth = minimumCropWidth;
        let cropHeight = minimumCropHeight;

        /*
         * Adjust dimensions according to
         * target aspect ratio.
         *
         * Example:
         *
         * target = 400 / 500
         *         = 0.8
         */
        if (cropWidth / cropHeight < targetAspectRatio) {

            /*
             * Crop is too tall.
             * Increase width.
             */
            cropWidth =
                cropHeight * targetAspectRatio;

        } else {

            /*
             * Crop is too wide.
             * Increase height.
             */
            cropHeight =
                cropWidth / targetAspectRatio;
        }

        /*
         * Make sure crop fits inside the image.
         */
        const maximumCropSize =
            this.fitCropInsideImage(
                cropWidth,
                cropHeight,
                imageWidth,
                imageHeight,
                targetAspectRatio
            );

        cropWidth = maximumCropSize.width;
        cropHeight = maximumCropSize.height;

        /*
         * Center crop around face.
         */
        let cropX =
            faceCenterX - (cropWidth / 2);

        /*
         * faceVerticalPosition: where the face center sits
         * in the crop (0.5 = middle, 0.4 = higher, more body below).
         */
        let cropY =
            faceCenterY - (cropHeight * (this.config.faceVerticalPosition ?? 0.5));

        /*
         * Keep crop inside image boundaries.
         */
        const positionedCrop =
            this.keepCropInsideImage(
                cropX,
                cropY,
                cropWidth,
                cropHeight,
                imageWidth,
                imageHeight
            );

        cropX = positionedCrop.x;
        cropY = positionedCrop.y;

        /*
         * Return normalized crop result.
         */
        return {
            x: Math.round(cropX),
            y: Math.round(cropY),
            width: Math.round(cropWidth),
            height: Math.round(cropHeight),

            aspectRatio:
                Number(
                    (cropWidth / cropHeight).toFixed(4)
                ),

            targetAspectRatio:
                Number(
                    targetAspectRatio.toFixed(4)
                ),

            face: {
                x: Math.round(faceBox.originX),
                y: Math.round(faceBox.originY),
                width: Math.round(faceBox.width),
                height: Math.round(faceBox.height)
            }
        };
    }

    /**
     * Get configured target aspect ratio.
     */
    getTargetAspectRatio() {

        if (
            !this.config.outputWidth ||
            !this.config.outputHeight
        ) {
            throw new Error(
                'Smart crop output dimensions are not configured.'
            );
        }

        return (
            this.config.outputWidth /
            this.config.outputHeight
        );
    }

    /**
     * Ensure crop does not exceed image dimensions.
     */
    fitCropInsideImage(
        cropWidth,
        cropHeight,
        imageWidth,
        imageHeight,
        targetAspectRatio
    ) {

        /*
         * If crop is already inside image,
         * nothing needs to change.
         */
        if (
            cropWidth <= imageWidth &&
            cropHeight <= imageHeight
        ) {
            return {
                width: cropWidth,
                height: cropHeight
            };
        }

        /*
         * Try to fit using image width.
         */
        cropWidth = imageWidth;
        cropHeight =
            cropWidth / targetAspectRatio;

        /*
         * If height is still too large,
         * fit using image height.
         */
        if (cropHeight > imageHeight) {

            cropHeight = imageHeight;

            cropWidth =
                cropHeight * targetAspectRatio;
        }

        /*
         * Final safety check.
         */
        cropWidth =
            Math.min(cropWidth, imageWidth);

        cropHeight =
            Math.min(cropHeight, imageHeight);

        return {
            width: cropWidth,
            height: cropHeight
        };
    }

    /**
     * Keep crop rectangle completely
     * inside the original image.
     */
    keepCropInsideImage(
        x,
        y,
        width,
        height,
        imageWidth,
        imageHeight
    ) {

        /*
         * Prevent negative X.
         */
        if (x < 0) {
            x = 0;
        }

        /*
         * Prevent negative Y.
         */
        if (y < 0) {
            y = 0;
        }

        /*
         * Prevent crop going beyond right edge.
         */
        if (x + width > imageWidth) {
            x = imageWidth - width;
        }

        /*
         * Prevent crop going beyond bottom edge.
         */
        if (y + height > imageHeight) {
            y = imageHeight - height;
        }

        /*
         * Final protection.
         */
        x = Math.max(0, x);
        y = Math.max(0, y);

        return {
            x,
            y
        };
    }
}