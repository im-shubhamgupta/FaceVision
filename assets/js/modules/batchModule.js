'use strict';

import { APP_CONFIG } from '../config.js';
import { createZip } from '../utils/zipBuilder.js';


/**
 * ============================================================
 * BATCH PROCESSING (Phase 3)
 * ============================================================
 *
 * Crops many images with the same preset and exports a ZIP.
 * Each image goes through FaceCropPipeline (validate -> detect ->
 * largest face -> auto straighten -> smart crop -> export).
 * Images are processed one by one to keep memory low.
 * Independent from the single-image crop settings.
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


        // Pipeline options (see FaceCropPipeline.process).
        const options = {
            preset: this.elements.batchPreset.value,
            format: this.elements.batchFormat.value,
            quality: Number(this.elements.batchQuality.value) / 100,
            straighten: true
        };


        this.clearBatchResults();

        this.setBatchRunning(true);


        for (let index = 0; index < files.length; index++) {

            this.elements.batchStatus.textContent =
                `Processing ${index + 1} / ${files.length}: ${files[index].name}`;


            const result = {
                fileName: files[index].name,
                ...await this.state.cropPipeline.process(files[index], options)
            };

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
