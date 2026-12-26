'use strict';

import { APP_CONFIG } from './config.js';


/**
 * ============================================================
 * FACE ALIGNER (Phase 3)
 * ============================================================
 *
 * Straightens a tilted face using the two eye landmarks
 * returned by MediaPipe (keypoints 0 and 1).
 *
 * Responsible for:
 * - calculating face tilt angle
 * - rotating the whole image so the eyes are level
 * - mapping a point to the rotated image
 * - finding the same face again after rotation
 *
 * This class does NOT touch the UI.
 */
export class FaceAligner {

    constructor(config = APP_CONFIG.faceAlignment) {

        this.config = config;
    }


    /**
     * Tilt angle of the eye line in degrees.
     *
     * Input:  face with landmarks [{x, y}] in image pixels.
     * Output: angle in -90..90 (positive = right side lower),
     *         or null when eye landmarks are missing.
     */
    getTiltAngle(face) {

        const eyeA = face?.landmarks?.[0];
        const eyeB = face?.landmarks?.[1];


        if (!eyeA || !eyeB) {
            return null;
        }


        let angle =
            Math.atan2(eyeB.y - eyeA.y, eyeB.x - eyeA.x) * (180 / Math.PI);


        // Eye order can be either way; keep angle in -90..90.
        if (angle > 90) {
            angle -= 180;
        }

        if (angle < -90) {
            angle += 180;
        }


        return angle;
    }


    /**
     * True when the tilt is big enough to fix
     * and small enough for landmarks to be trusted.
     */
    needsStraighten(angle) {

        if (!Number.isFinite(angle)) {
            return false;
        }

        const absoluteAngle = Math.abs(angle);

        return (
            absoluteAngle >= this.config.minimumAngle &&
            absoluteAngle <= this.config.maximumAngle
        );
    }


    /**
     * Improve the tilt angle. Eye landmarks under-report tilt,
     * so we rotate only the face region, measure the remaining
     * tilt and add it - repeated up to refinePasses times.
     *
     * Input:  detectSingle(canvas) -> Promise<faces> (no tiling).
     * Output: corrected angle (falls back to the input angle).
     */
    async refineAngle(imageElement, face, angle, detectSingle) {

        const center = this.getFaceCenter(face);

        // Square region around the face, max 640px for speed.
        const regionSize = Math.max(face.boundingBox.width, face.boundingBox.height) * 2.5;
        const canvasSize = Math.round(Math.min(regionSize, 640));
        const scale = canvasSize / regionSize;

        let totalAngle = angle;


        for (let pass = 0; pass < this.config.refinePasses; pass++) {

            const canvas = document.createElement('canvas');

            canvas.width = canvasSize;
            canvas.height = canvasSize;

            const context = canvas.getContext('2d');

            context.translate(canvasSize / 2, canvasSize / 2);
            context.rotate(-totalAngle * (Math.PI / 180));
            context.scale(scale, scale);
            context.drawImage(imageElement, -center.x, -center.y);


            const faces = await detectSingle(canvas);

            const sameFace = this.findNearestFace(
                faces,
                { x: canvasSize / 2, y: canvasSize / 2 }
            );

            const remaining = sameFace ? this.getTiltAngle(sameFace) : null;


            if (remaining === null) {
                break;
            }

            totalAngle += remaining;

            if (Math.abs(remaining) < this.config.refineTolerance) {
                break;
            }
        }


        // Safety: never return a wild angle.
        return Math.abs(totalAngle) <= this.config.maximumAngle * 1.5
            ? totalAngle
            : angle;
    }


    /**
     * Rotate the whole image by -angle so the eyes become level.
     * The canvas grows to fit the rotated image; corners are white.
     *
     * Output: { blob, width, height }
     * Throws: when canvas or blob creation fails.
     */
    async rotateImage(imageElement, angle, mimeType = 'image/jpeg') {

        const radians = -angle * (Math.PI / 180);

        const sourceWidth = imageElement.naturalWidth;
        const sourceHeight = imageElement.naturalHeight;

        const cos = Math.abs(Math.cos(radians));
        const sin = Math.abs(Math.sin(radians));

        const width = Math.round((sourceWidth * cos) + (sourceHeight * sin));
        const height = Math.round((sourceWidth * sin) + (sourceHeight * cos));


        const canvas = document.createElement('canvas');

        canvas.width = width;
        canvas.height = height;


        const context = canvas.getContext('2d');

        if (!context) {
            throw new Error('Unable to create Canvas 2D context.');
        }


        context.fillStyle = '#ffffff';
        context.fillRect(0, 0, width, height);

        context.imageSmoothingEnabled = true;
        context.imageSmoothingQuality = 'high';

        context.translate(width / 2, height / 2);
        context.rotate(radians);
        context.drawImage(imageElement, -sourceWidth / 2, -sourceHeight / 2);


        const blob = await new Promise((resolve) => {

            canvas.toBlob(resolve, mimeType, this.config.imageQuality);
        });


        if (!blob) {
            throw new Error('Unable to create the straightened image.');
        }


        return { blob, width, height };
    }


    /**
     * Where a point of the original image ends up
     * in the rotated image (same maths as rotateImage).
     */
    mapPoint(point, angle, sourceWidth, sourceHeight, rotatedWidth, rotatedHeight) {

        const radians = -angle * (Math.PI / 180);

        const dx = point.x - (sourceWidth / 2);
        const dy = point.y - (sourceHeight / 2);


        return {
            x: (dx * Math.cos(radians)) - (dy * Math.sin(radians)) + (rotatedWidth / 2),
            y: (dx * Math.sin(radians)) + (dy * Math.cos(radians)) + (rotatedHeight / 2)
        };
    }


    /**
     * Face whose center is closest to the point, or null.
     */
    findNearestFace(faces, point) {

        let nearestFace = null;
        let nearestDistance = Infinity;


        faces.forEach((face) => {

            const box = face.boundingBox;

            const distance = Math.hypot(
                (box.originX + (box.width / 2)) - point.x,
                (box.originY + (box.height / 2)) - point.y
            );


            if (distance < nearestDistance) {

                nearestDistance = distance;
                nearestFace = face;
            }
        });


        return nearestFace;
    }


    /**
     * Center point of a face bounding box.
     */
    getFaceCenter(face) {

        const box = face.boundingBox;

        return {
            x: box.originX + (box.width / 2),
            y: box.originY + (box.height / 2)
        };
    }
}
