'use strict';

import { APP_CONFIG } from './config.js';
import { FaceCropPipeline } from './FaceCropPipeline.js';


/**
 * ============================================================
 * FACE CROP PUBLIC API (Phase 4)
 * ============================================================
 *
 * Small, stable API for other pages (e.g. a Laravel profile form).
 * No UI: give a File, get back a cropped File ready for FormData.
 *
 * Usage (in a <script type="module">):
 *
 *   import { processImage } from '/path/to/assets/js/FaceCropApi.js';
 *
 *   const result = await processImage(file, { preset: 'avatar' });
 *
 *   if (result.status === 'done') {
 *       formData.append('photo', result.file);
 *   } else {
 *       showMessage(result.message);
 *   }
 */


// One pipeline per page: the face model is loaded once and reused.
let pipeline = null;


function getPipeline() {

    if (!pipeline) {
        pipeline = new FaceCropPipeline();
    }

    return pipeline;
}


/**
 * Crop the main (largest) face of an image.
 *
 * Input:
 *   file     File from <input type="file"> or drag & drop.
 *   options  {
 *     preset:     'profile' | 'avatar' | 'portrait' | 'social' | 'passportIndia'
 *                 or { outputWidth, outputHeight, horizontalPadding,
 *                      verticalPadding, faceVerticalPosition }
 *                 (default: APP_CONFIG.smartCrop.defaultPreset)
 *     format:     'image/jpeg' | 'image/png' | 'image/webp' (default: JPEG)
 *     quality:    0..1 for JPEG / WEBP (default: 0.92)
 *     straighten: auto-straighten tilted faces (default: true)
 *   }
 *
 * Output (never throws):
 *   {
 *     status:  'done' | 'no-face' | 'error',
 *     message: user-safe text when status is not 'done',
 *     file:    cropped File (only when 'done'), e.g. "photo-cropped.jpg",
 *     width, height, faceCount, straightenedAngle, isUpscaled
 *   }
 *
 * Edge cases: unsupported type, > max size, < min size, damaged file,
 * no face -> status 'error' / 'no-face' with a message, never an exception.
 * The first call downloads the face model (needs internet).
 */
export async function processImage(file, options = {}) {

    const result = await getPipeline().process(file, options);


    // The API returns a File, so the preview URL is not needed.
    if (result.url) {
        URL.revokeObjectURL(result.url);
    }


    if (result.status !== 'done') {

        return {
            status: result.status,
            message: result.message
        };
    }


    const fileName =
        getPipeline().imageExporter.createFileName(file.name, result.format);


    return {
        status: 'done',
        message: '',
        file: new File([result.blob], fileName, { type: result.format }),
        width: result.width,
        height: result.height,
        faceCount: result.faceCount,
        straightenedAngle: result.straightenedAngle ?? null,
        isUpscaled: result.isUpscaled
    };
}


/**
 * Available presets, e.g. to build a <select>.
 *
 * Output: [{ key, label, outputWidth, outputHeight }]
 */
export function getPresets() {

    return Object.entries(APP_CONFIG.smartCrop.presets).map(
        ([key, preset]) => ({
            key,
            label: preset.label,
            outputWidth: preset.outputWidth,
            outputHeight: preset.outputHeight
        })
    );
}
