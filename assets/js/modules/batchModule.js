'use strict';

import { APP_CONFIG } from '../config.js';
import { SmartCropEngine } from '../SmartCropEngine.js';
import { createZip } from '../utils/zipBuilder.js';


/**
 * ============================================================
 * BATCH PROCESSING (Phase 3)
 * ============================================================
 *
 * Crops many images with the same preset and exports a ZIP.
 * Per image: validate -> detect -> largest face -> auto straighten
 * (if tilted) -> smart crop -> export.
 * Images are processed one by one to keep memory low.
 * Independent from the single-image flow (own crop engine).
 *
 * These methods are mixed into FaceCropApp (see app.js),
 * so `this` is the app: use this.state and this.elements.
 */
export const BatchModule = {

    /*
    |--------------------------------------------------------------------------
    | INITIALIZE BATCH
    |--------------------------------------------------------------------------
    */

    initializeBatch() {

        const { presets, defaultPreset } =
            APP_CONFIG.smartCrop;


        this.fillSelectOptions(
            this.elements.batchPreset,
            Object.entries(presets).map(
                ([key, preset]) => ({ value: key, label: preset.label })
            )
        );


        this.elements.batchPreset.value =
            defaultPreset;
    },


    /*
    |--------------------------------------------------------------------------
    | SELECT BATCH FILES
    |--------------------------------------------------------------------------
    */

    selectBatchFiles(fileList) {

        const files =
            Array.from(fileList || []);

        const maxFiles =
            APP_CONFIG.batch.maxFiles;


        if (!files.length) {
            return;
        }


        this.clearBatch();


        if (files.length > maxFiles) {

            this.elements.batchStatus.textContent =
                `Too many images (${files.length}). Please select up to ${maxFiles} images at a time.`;

            return;
        }


        this.state.batch.files =
            files;

        this.elements.batchStatus.textContent =
            `${files.length} image${files.length === 1 ? '' : 's'} selected. Click "Process Images".`;

        this.elements.batchProcessButton.disabled = false;

        this.elements.batchClearButton.disabled = false;
    },


    /*
    |--------------------------------------------------------------------------
    | PROCESS BATCH
    |--------------------------------------------------------------------------
    */

    async processBatch() {

        const files =
            this.state.batch.files;


        if (this.state.batch.isRunning || !files.length) {
            return;
        }


        const preset =
            APP_CONFIG.smartCrop.presets[this.elements.batchPreset.value];

        if (!preset) {
            return;
        }


        // Own engine copy: batch settings never change the single-image crop.
        const settings = {
            preset,
            engine: new SmartCropEngine({ ...APP_CONFIG.smartCrop, ...preset }),
            format: this.elements.batchFormat.value,
            quality: Number(this.elements.batchQuality.value) / 100
        };


        this.clearBatchResults();

        this.setBatchRunning(true);


        for (let index = 0; index < files.length; index++) {

            this.elements.batchStatus.textContent =
                `Processing ${index + 1} / ${files.length}: ${files[index].name}`;


            const result =
                await this.processBatchFile(files[index], settings);

            this.state.batch.results.push(result);

            this.renderBatchResult(result);
        }


        this.setBatchRunning(false);


        const results = this.state.batch.results;
        const doneCount = results.filter((item) => item.status === 'done').length;
        const noFaceCount = results.filter((item) => item.status === 'no-face').length;
        const errorCount = results.filter((item) => item.status === 'error').length;


        this.elements.batchStatus.textContent =
            `Finished: ${doneCount} cropped · ${noFaceCount} no face · ${errorCount} failed.`;

        this.elements.batchDownloadButton.disabled =
            doneCount === 0;
    },


    /*
    |--------------------------------------------------------------------------
    | PROCESS ONE BATCH FILE
    |--------------------------------------------------------------------------
    |
    | Never throws: always returns a result object
    | { fileName, status: done | no-face | error, message, ... }.
    */

    async processBatchFile(file, settings) {

        const result = {
            fileName: file.name,
            status: 'error',
            message: ''
        };

        const objectUrls = [];


        try {

            const validation =
                this.validateFile(file);

            if (!validation.valid) {

                result.message = validation.message;

                return result;
            }


            let image =
                await this.loadImageFromBlob(file, objectUrls);


            const { minimumWidth, minimumHeight } =
                APP_CONFIG.upload;

            if (image.naturalWidth < minimumWidth || image.naturalHeight < minimumHeight) {

                result.message = `Too small (minimum ${minimumWidth} × ${minimumHeight}px).`;

                return result;
            }


            const faces =
                await this.state.faceDetector.detect(image);

            if (!faces.length) {

                result.status = 'no-face';
                result.message = 'No face detected.';

                return result;
            }


            // Largest face = main person.
            let face = faces.reduce(
                (largest, item) =>
                    item.boundingBox.width * item.boundingBox.height >
                    largest.boundingBox.width * largest.boundingBox.height
                        ? item
                        : largest
            );

            result.faceCount = faces.length;


            const straightened =
                await this.straightenForBatch(image, face, file.type, objectUrls);

            if (straightened) {

                image = straightened.image;
                face = straightened.face;
                result.straightenedAngle = straightened.angle;
            }


            const crop = this.clampCropToImage(
                settings.engine.calculate(
                    face,
                    { width: image.naturalWidth, height: image.naturalHeight }
                ),
                image.naturalWidth,
                image.naturalHeight
            );


            const exported =
                await this.state.imageExporter.export(
                    image,
                    crop,
                    settings.preset.outputWidth,
                    settings.preset.outputHeight,
                    settings.format,
                    settings.quality
                );


            result.status = 'done';
            result.blob = exported.blob;
            result.url = exported.url;
            result.format = exported.format;
            result.isUpscaled =
                crop.width < settings.preset.outputWidth ||
                crop.height < settings.preset.outputHeight;

            return result;

        } catch (error) {

            console.error(
                'Batch image failed:',
                { file: file.name, message: error.message }
            );

            // userMessage = safe text we wrote; anything else stays generic.
            result.message = error.userMessage || 'Could not be processed.';

            return result;

        } finally {

            // Source images are no longer needed; keep only the output URL.
            objectUrls.forEach((url) => URL.revokeObjectURL(url));
        }
    },


    /*
    |--------------------------------------------------------------------------
    | STRAIGHTEN FOR BATCH
    |--------------------------------------------------------------------------
    |
    | Returns { image, face, angle } or null when not needed / not possible.
    */

    async straightenForBatch(image, face, mimeType, objectUrls) {

        const aligner = this.state.faceAligner;
        const detector = this.state.faceDetector;

        const measuredAngle = aligner.getTiltAngle(face);


        if (!aligner.needsStraighten(measuredAngle)) {
            return null;
        }


        const angle =
            await aligner.refineAngle(
                image,
                face,
                measuredAngle,
                (canvas) => detector.detectSingle(canvas)
            );

        const rotated =
            await aligner.rotateImage(image, angle, mimeType);

        const expectedCenter =
            aligner.mapPoint(
                aligner.getFaceCenter(face),
                angle,
                image.naturalWidth,
                image.naturalHeight,
                rotated.width,
                rotated.height
            );


        const rotatedImage =
            await this.loadImageFromBlob(rotated.blob, objectUrls);

        const sameFace =
            aligner.findNearestFace(
                await detector.detect(rotatedImage),
                expectedCenter
            );


        // Face lost after rotation: keep the original image.
        if (!sameFace) {
            return null;
        }


        return { image: rotatedImage, face: sameFace, angle };
    },


    /*
    |--------------------------------------------------------------------------
    | LOAD IMAGE FROM BLOB
    |--------------------------------------------------------------------------
    |
    | Throws when the file is not a readable image.
    | Object URL is added to objectUrls so the caller can revoke it.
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
    },


    /*
    |--------------------------------------------------------------------------
    | RENDER BATCH RESULT
    |--------------------------------------------------------------------------
    |
    | Uses textContent only: file names come from the user.
    */

    renderBatchResult(result) {

        const item = document.createElement('div');

        item.className = 'batch-item';


        if (result.url) {

            const preview = document.createElement('img');

            preview.className = 'batch-item-preview';
            preview.src = result.url;
            preview.alt = `Cropped ${result.fileName}`;

            item.appendChild(preview);

        } else {

            const empty = document.createElement('div');

            empty.className = 'batch-item-empty';
            empty.textContent = 'No output';

            item.appendChild(empty);
        }


        const name = document.createElement('div');

        name.className = 'batch-item-name';
        name.textContent = result.fileName;
        name.title = result.fileName;

        item.appendChild(name);


        const status = document.createElement('div');
        const notes = [];

        let statusClass = 'batch-status-done';


        if (result.status === 'done') {

            notes.push('Cropped');

            if (result.faceCount > 1) {
                notes.push(`largest of ${result.faceCount} faces`);
                statusClass = 'batch-status-warning';
            }

            if (result.straightenedAngle) {
                notes.push(`straightened ${Math.abs(result.straightenedAngle).toFixed(1)}°`);
            }

            if (result.isUpscaled) {
                notes.push('low resolution');
                statusClass = 'batch-status-warning';
            }

        } else {

            notes.push(result.message || 'Failed.');

            statusClass = result.status === 'no-face'
                ? 'batch-status-warning'
                : 'batch-status-error';
        }


        status.className = `batch-item-status ${statusClass}`;
        status.textContent = notes.join(' · ');

        item.appendChild(status);


        this.elements.batchResults.appendChild(item);

        this.elements.batchResults.hidden = false;
    },


    /*
    |--------------------------------------------------------------------------
    | DOWNLOAD BATCH ZIP
    |--------------------------------------------------------------------------
    */

    async downloadBatchZip() {

        const exporter = this.state.imageExporter;
        const usedNames = new Set();


        // Unique names inside the ZIP (two "photo.jpg" -> photo-cropped-2.jpg).
        const files = this.state.batch.results
            .filter((item) => item.status === 'done')
            .map((item) => {

                const baseName = exporter.createFileName(item.fileName, item.format);

                let name = baseName;
                let counter = 2;

                while (usedNames.has(name)) {
                    name = baseName.replace(/(\.[^.]+)$/, `-${counter}$1`);
                    counter++;
                }

                usedNames.add(name);

                return { name, blob: item.blob };
            });


        if (!files.length) {
            return;
        }


        this.elements.batchDownloadButton.disabled = true;


        try {

            const zip = await createZip(files);
            const url = URL.createObjectURL(zip);
            // Local time, e.g. 202612261508.
            const now = new Date();
            const pad = (value) => String(value).padStart(2, '0');
            const stamp = `${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}${pad(now.getHours())}${pad(now.getMinutes())}`;

            const link = document.createElement('a');

            link.href = url;
            link.download = `face-crops-${stamp}.zip`;

            document.body.appendChild(link);
            link.click();
            link.remove();

            // Give the browser time to start the download.
            setTimeout(() => URL.revokeObjectURL(url), 10000);

        } catch (error) {

            console.error(
                'ZIP creation failed:',
                { message: error.message }
            );

            this.elements.batchStatus.textContent =
                'The ZIP file could not be created. Please try again.';

        } finally {

            this.elements.batchDownloadButton.disabled = false;
        }
    },


    /*
    |--------------------------------------------------------------------------
    | SET BATCH RUNNING
    |--------------------------------------------------------------------------
    */

    setBatchRunning(isRunning) {

        this.state.batch.isRunning = isRunning;

        this.elements.batchSelectButton.disabled = isRunning;
        this.elements.batchProcessButton.disabled = isRunning;
        this.elements.batchClearButton.disabled = isRunning;
        this.elements.batchPreset.disabled = isRunning;
        this.elements.batchFormat.disabled = isRunning;
        this.elements.batchQuality.disabled = isRunning;

        if (isRunning) {
            this.elements.batchDownloadButton.disabled = true;
        }
    },


    /*
    |--------------------------------------------------------------------------
    | CLEAR BATCH RESULTS
    |--------------------------------------------------------------------------
    |
    | Removes outputs only; the selected files stay.
    */

    clearBatchResults() {

        this.state.batch.results.forEach((item) => {

            if (item.url) {
                URL.revokeObjectURL(item.url);
            }
        });


        this.state.batch.results = [];

        this.elements.batchResults.innerHTML = '';
        this.elements.batchResults.hidden = true;
        this.elements.batchDownloadButton.disabled = true;
    },


    /*
    |--------------------------------------------------------------------------
    | CLEAR BATCH
    |--------------------------------------------------------------------------
    */

    clearBatch() {

        if (this.state.batch.isRunning) {
            return;
        }


        this.clearBatchResults();

        this.state.batch.files = [];

        this.elements.batchFileInput.value = '';
        this.elements.batchProcessButton.disabled = true;
        this.elements.batchClearButton.disabled = true;
        this.elements.batchStatus.textContent = 'No images selected.';
    }
};
