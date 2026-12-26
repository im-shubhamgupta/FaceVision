'use strict';


/**
 * ============================================================
 * CROP UTILS (Phase 4)
 * ============================================================
 */


/**
 * Keep a crop inside the image (whole pixels).
 * Rounding can push a crop 1px outside the image,
 * which the exporter would reject.
 *
 * Input:  crop {x, y, width, height}, image width / height.
 * Output: new crop object, always at least 1 × 1 px.
 */
export function clampCropInsideImage(crop, imageWidth, imageHeight) {

    const x = Math.min(Math.max(0, Math.round(crop.x)), imageWidth - 1);
    const y = Math.min(Math.max(0, Math.round(crop.y)), imageHeight - 1);


    return {
        x,
        y,
        width: Math.max(1, Math.min(Math.round(crop.width), imageWidth - x)),
        height: Math.max(1, Math.min(Math.round(crop.height), imageHeight - y))
    };
}
