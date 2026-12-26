'use strict';

import { APP_CONFIG } from './config.js';
import { FaceDetectionService } from './FaceDetector.js';
import { FaceAligner } from './FaceAligner.js';
import { SmartCropEngine } from './SmartCropEngine.js';
import { ImageExporter } from './ImageExporter.js';
import { validateImageFile, validateImageSize } from './utils/imageValidation.js';
import { clampCropInsideImage } from './utils/cropUtils.js';


/**
 * ============================================================
 * FACE CROP PIPELINE (Phase 4)
 * ============================================================
 *
 * Full automatic flow for ONE image, without any UI:
 * validate -> load -> detect -> largest face -> straighten (optional)
 * -> smart crop -> export.
 *
 * Used by batch processing and by the public API (FaceCropApi.js).
 */
export class FaceCropPipeline {

    /**
     * Services can be passed in (to share the loaded model with the app)
     * or are created here.
     */
    constructor({ faceDetector, faceAligner, imageExporter } = {}) {

        this.faceDetector = faceDetector ?? new FaceDetectionService();
        this.faceAligner = faceAligner ?? new FaceAligner(APP_CONFIG.faceAlignment);
        this.imageExporter = imageExporter ?? new ImageExporter(APP_CONFIG.imageExport);
    }


    /**
     * Process one image file.
     *
     * Input:
     *   file    File / Blob with a type (image/jpeg, image/png, image/webp)
     *   options {
     *     preset:     preset key ('avatar') or preset object (default: config default)
     *     format:     'image/jpeg' | 'image/png' | 'image/webp' (default: config)
     *     quality:    0..1 (default: config)
     *     straighten: true | false (default: true)
     *   }
     *
     * Output (never throws, always an object):
     *   { status: 'done' | 'no-face' | 'error', message,
     *     blob, url, format, width, height,
     *     faceCount, straightenedAngle, isUpscaled }
     *
     *   url is an object URL: call URL.revokeObjectURL(url) when done.
     *   message is always safe to show to the user.
     */
    async process(file, options = {}) {

        const result = {
            status: 'error',
            message: ''
        };

        const objectUrls = [];


        try {

            const preset = this.resolvePreset(options.preset);

            if (!preset) {

                result.message = 'Unknown crop preset.';

                return result;
            }


            const fileCheck = validateImageFile(file);

            if (!fileCheck.valid) {

                result.message = fileCheck.message;

                return result;
            }


            let image = await this.loadImageFromBlob(file, objectUrls);


            const sizeCheck = validateImageSize(image.naturalWidth, image.naturalHeight);

            if (!sizeCheck.valid) {

                result.message = sizeCheck.message;

                return result;
            }


            const faces = await this.faceDetector.detect(image);

            if (!faces.length) {

                result.status = 'no-face';
                result.message = 'No face detected.';

                return result;
            }


            // Largest face = main person.
            let face = this.findLargestFace(faces);

            result.faceCount = faces.length;


            if (options.straighten !== false) {

                const straightened =
                    await this.straightenImage(image, face, file.type, objectUrls);

                if (straightened) {

                    image = straightened.image;
                    face = straightened.face;
                    result.straightenedAngle = straightened.angle;
                }
            }


            // Own engine per call: never changes the UI crop settings.
            const engine = new SmartCropEngine({ ...APP_CONFIG.smartCrop, ...preset });

            const crop = clampCropInsideImage(
                engine.calculate(face, { width: image.naturalWidth, height: image.naturalHeight }),
                image.naturalWidth,
                image.naturalHeight
            );


            const exported = await this.imageExporter.export(
                image,
                crop,
                preset.outputWidth,
                preset.outputHeight,
                options.format ?? APP_CONFIG.imageExport.defaultFormat,
                options.quality ?? APP_CONFIG.imageExport.defaultQuality
            );


            Object.assign(result, {
                status: 'done',
                message: '',
                blob: exported.blob,
                url: exported.url,
                format: exported.format,
                width: exported.width,
                height: exported.height,
                isUpscaled: crop.width < preset.outputWidth || crop.height < preset.outputHeight
            });

            return result;

        } catch (error) {

            console.error(
                'Face crop pipeline failed:',
                { message: error.message }
            );

            // userMessage = safe text we wrote; anything else stays generic.
            result.message = error.userMessage || 'Could not be processed.';

            return result;

        } finally {

            // Source images are no longer needed; keep only the output URL.
            objectUrls.forEach((url) => URL.revokeObjectURL(url));
        }
    }


    /**
     * Preset key or object -> preset object, or null if unknown.
     */
    resolvePreset(preset) {

        const { presets, defaultPreset } = APP_CONFIG.smartCrop;


        if (preset && typeof preset === 'object') {

            return preset.outputWidth > 0 && preset.outputHeight > 0
                ? { ...presets[defaultPreset], ...preset }
                : null;
        }


        return presets[preset ?? defaultPreset] ?? null;
    }


    /**
     * Face with the biggest bounding box area.
     */
    findLargestFace(faces) {

        return faces.reduce(
            (largest, face) =>
                face.boundingBox.width * face.boundingBox.height >
                largest.boundingBox.width * largest.boundingBox.height
                    ? face
                    : largest
        );
    }


    /**
     * Straighten when the face is tilted.
     * Returns { image, face, angle } or null when not needed / not possible.
     */
    async straightenImage(image, face, mimeType, objectUrls) {

        const aligner = this.faceAligner;
        const detector = this.faceDetector;

        const measuredAngle = aligner.getTiltAngle(face);


        if (!aligner.needsStraighten(measuredAngle)) {
            return null;
        }


        const angle = await aligner.refineAngle(
            image,
            face,
            measuredAngle,
            (canvas) => detector.detectSingle(canvas)
        );

        const rotated = await aligner.rotateImage(image, angle, mimeType);

        const expectedCenter = aligner.mapPoint(
            aligner.getFaceCenter(face),
            angle,
            image.naturalWidth,
            image.naturalHeight,
            rotated.width,
            rotated.height
        );


        const rotatedImage = await this.loadImageFromBlob(rotated.blob, objectUrls);

        const sameFace = aligner.findNearestFace(
            await detector.detect(rotatedImage),
            expectedCenter
        );


        // Face lost after rotation: keep the original image.
        if (!sameFace) {
            return null;
        }


        return { image: rotatedImage, face: sameFace, angle };
    }


    /**
     * Blob -> decoded <img>. Object URL is added to objectUrls
     * so the caller can revoke it.
     * Throws (with userMessage) when the image cannot be read.
     */
    async loadImageFromBlob(blob, objectUrls) {

        const url = URL.createObjectURL(blob);

        objectUrls.push(url);


        const image = new Image();

        image.src = url;


        try {

            await image.decode();

        } catch (error) {

            const readError = new Error('Image decode failed.');

            readError.userMessage = 'The image could not be read. The file may be damaged.';

            throw readError;
        }


        return image;
    }
}
