'use strict';

import { APP_CONFIG } from '../config.js';
import { FormatHelpers } from './formatHelpers.js';


/**
 * ============================================================
 * IMAGE VALIDATION (Phase 4)
 * ============================================================
 *
 * Shared by the single-image upload, batch and the public API.
 * Each function returns { valid: boolean, message?: string }.
 * Messages are safe to show to the user.
 */


/**
 * File checks before reading the image: exists, type, size.
 */
export function validateImageFile(file) {

    const { supportedTypes, maxFileSize } = APP_CONFIG.upload;


    if (!file) {
        return { valid: false, message: 'Please select an image.' };
    }


    if (!supportedTypes.includes(file.type)) {
        return { valid: false, message: 'Unsupported file type. Please use JPG, PNG or WEBP.' };
    }


    if (file.size > maxFileSize) {
        return {
            valid: false,
            message: `File size must be less than ${FormatHelpers.formatFileSize(maxFileSize)}.`
        };
    }


    return { valid: true };
}


/**
 * Dimension check after the image is loaded.
 */
export function validateImageSize(width, height) {

    const { minimumWidth, minimumHeight } = APP_CONFIG.upload;


    if (width < minimumWidth || height < minimumHeight) {
        return {
            valid: false,
            message: `Image is too small. Minimum size is ${minimumWidth} × ${minimumHeight}px.`
        };
    }


    return { valid: true };
}
