'use strict';

import { APP_CONFIG } from './config.js';
import { FaceDetectionService } from './FaceDetector.js';
import { SmartCropEngine } from './SmartCropEngine.js';
import { ImageExporter } from './ImageExporter.js';
import { FaceAligner } from './FaceAligner.js';
import { FaceCropPipeline } from './FaceCropPipeline.js';
import { FormatHelpers } from './utils/formatHelpers.js';
import { DomElementsModule } from './modules/domElements.js';
import { UploadModule } from './modules/uploadModule.js';
import { FaceDetectionModule } from './modules/faceDetectionModule.js';
import { SmartCropModule } from './modules/smartCropModule.js';
import { ManualCropModule } from './modules/manualCropModule.js';
import { ExportModule } from './modules/exportModule.js';
import { ResetModule } from './modules/resetModule.js';
import { CropPresetModule } from './modules/cropPresetModule.js';
import { StraightenModule } from './modules/straightenModule.js';
import { BatchModule } from './modules/batchModule.js';
import { TabsModule } from './modules/tabsModule.js';


/**
 * ============================================================
 * FACE CROP APP
 * ============================================================
 *
 * Entry point. Holds app state, starts services and binds events.
 * Feature logic lives in ./modules and ./utils and is mixed in
 * below, so every method can use this.state / this.elements.
 */
const FaceCropApp = {

    /*
    |--------------------------------------------------------------------------
    | APPLICATION STATE
    |--------------------------------------------------------------------------
    */

    state: {

        selectedFile: null,

        imageUrl: null,

        detectedFaces: [],

        selectedFaceId: null,

        faceDetector: null,

        smartCropEngine: null,

        /*
        | Phase 3
        */
        cropResult: null,

        /*
        | Phase 4
        | Original smart crop is kept separately so that
        | manual crop can always be reset.
        */
        originalSmartCropResult: null,

        /*
        | Phase 4
        */
        cropper: null,

        manualCropEnabled: false,

        /*
        | Phase 5
        */
        imageExporter: null,

        exportResult: null,

        /*
        | Phase 3
        */
        faceAligner: null,

        // Phase 4: automatic flow shared by batch and the public API.
        cropPipeline: null,

        // Angle used for the last straighten (null = not straightened).
        straightenedAngle: null,

        // Batch processing: selected files and their results.
        batch: {
            files: [],
            results: [],
            isRunning: false
        }
    },


    /*
    |--------------------------------------------------------------------------
    | DOM ELEMENTS
    |--------------------------------------------------------------------------
    */

    elements: {},


    /*
    |--------------------------------------------------------------------------
    | INITIALIZE APPLICATION
    |--------------------------------------------------------------------------
    */

    init() {

        this.cacheElements();

        this.initializeServices();

        this.bindEvents();

        // Applies the default preset and updates crop configuration.
        this.initializeCropPresets();

        this.initializeBatch();

        this.initializeTabs();
    },


    /*
    |--------------------------------------------------------------------------
    | INITIALIZE SERVICES
    |--------------------------------------------------------------------------
    */

    initializeServices() {

        this.state.faceDetector =
            new FaceDetectionService();


        this.state.smartCropEngine =
            new SmartCropEngine(
                APP_CONFIG.smartCrop
            );


        this.state.imageExporter =
            new ImageExporter(
                APP_CONFIG.imageExport
            );


        this.state.faceAligner =
            new FaceAligner(
                APP_CONFIG.faceAlignment
            );


        // Shares the same detector, so the model loads only once.
        this.state.cropPipeline =
            new FaceCropPipeline({
                faceDetector: this.state.faceDetector,
                faceAligner: this.state.faceAligner,
                imageExporter: this.state.imageExporter
            });
    },


    /*
    |--------------------------------------------------------------------------
    | EVENT BINDING
    |--------------------------------------------------------------------------
    */

    bindEvents() {

        /*
        | Browse button
        */
        this.elements.browseButton.addEventListener(
            'click',
            () => {

                this.elements.fileInput.click();
            }
        );


        /*
        | File input
        */
        this.elements.fileInput.addEventListener(
            'change',
            (event) => {

                const file =
                    event.target.files?.[0];

                if (file) {

                    this.handleFile(file);
                }
            }
        );


        /*
        | Drag over
        */
        this.elements.dropZone.addEventListener(
            'dragover',
            (event) => {

                event.preventDefault();

                this.elements.dropZone
                    .classList.add('drag-over');
            }
        );


        /*
        | Drag leave
        */
        this.elements.dropZone.addEventListener(
            'dragleave',
            () => {

                this.elements.dropZone
                    .classList.remove('drag-over');
            }
        );


        /*
        | Drop
        */
        this.elements.dropZone.addEventListener(
            'drop',
            (event) => {

                event.preventDefault();

                this.elements.dropZone
                    .classList.remove('drag-over');

                const file =
                    event.dataTransfer.files?.[0];

                if (file) {

                    this.handleFile(file);
                }
            }
        );


        /*
        | Detect faces
        */
        this.elements.detectFaceButton.addEventListener(
            'click',
            () => {

                this.detectFaces();
            }
        );


        /*
        | Auto crop
        */
        this.elements.autoCropButton.addEventListener(
            'click',
            () => {

                this.calculateSmartCrop();
            }
        );


        /*
        | Phase 4:
        | Enable manual crop
        */
        this.elements.enableManualCropButton.addEventListener(
            'click',
            () => {

                this.enableManualCrop();
            }
        );


        /*
        | Phase 4:
        | Reset manual crop
        */
        this.elements.resetManualCropButton.addEventListener(
            'click',
            () => {

                this.resetManualCrop();
            }
        );


        /*
        | Phase 3: preset and face position
        */
        this.elements.cropPreset.addEventListener(
            'change',
            () => {

                this.applyCropPreset(this.elements.cropPreset.value);
            }
        );


        /*
        | Phase 4: tabs
        */
        this.elements.tabButtons.forEach((button) => {

            button.addEventListener(
                'click',
                () => {

                    this.switchTab(button.dataset.tab);
                }
            );


            button.addEventListener(
                'keydown',
                (event) => {

                    this.handleTabKeydown(event);
                }
            );
        });


        /*
        | Phase 3: batch processing
        */
        this.elements.batchSelectButton.addEventListener(
            'click',
            () => {

                this.elements.batchFileInput.click();
            }
        );


        this.elements.batchFileInput.addEventListener(
            'change',
            (event) => {

                this.selectBatchFiles(event.target.files);
            }
        );


        this.elements.batchProcessButton.addEventListener(
            'click',
            () => {

                this.processBatch();
            }
        );


        this.elements.batchDownloadButton.addEventListener(
            'click',
            () => {

                this.downloadBatchZip();
            }
        );


        this.elements.batchClearButton.addEventListener(
            'click',
            () => {

                this.clearBatch();
            }
        );


        this.elements.straightenFaceButton.addEventListener(
            'click',
            () => {

                this.straightenFace();
            }
        );


        this.elements.cropFacePosition.addEventListener(
            'change',
            () => {

                this.updateFacePosition();
            }
        );


        /*
        | Output width
        | Typing a size by hand switches the preset to "Custom".
        */
        this.elements.cropOutputWidth.addEventListener(
            'input',
            () => {

                this.elements.cropPreset.value = 'custom';

                this.updateCropConfiguration();
            }
        );


        /*
        | Output height
        */
        this.elements.cropOutputHeight.addEventListener(
            'input',
            () => {

                this.elements.cropPreset.value = 'custom';

                this.updateCropConfiguration();
            }
        );


        /*
        | Phase 5:
        | Generate and download final image
        */
        this.elements.generateImageButton.addEventListener(
            'click',
            () => {

                this.generateImage();
            }
        );


        this.elements.downloadImageButton.addEventListener(
            'click',
            () => {

                this.downloadImage();
            }
        );


        /*
        | Format or quality change makes
        | the generated image outdated.
        */
        this.elements.exportFormat.addEventListener(
            'change',
            () => {

                this.clearExportResult();
            }
        );


        this.elements.exportQuality.addEventListener(
            'input',
            () => {

                this.clearExportResult();
            }
        );


        /*
        | Reset application
        */
        this.elements.resetButton.addEventListener(
            'click',
            () => {

                this.resetApplication();
            }
        );


        /*
        | Window resize
        */
        window.addEventListener(
            'resize',
            () => {

                /*
                | Cropper.js handles its own resize.
                */
                if (this.state.cropper) {

                    return;
                }


                if (
                    this.state.detectedFaces.length
                ) {

                    this.renderFaceBoxes();


                    if (this.state.cropResult) {

                        this.renderCropOverlay();
                    }
                }
            }
        );
    },


    /*
    |--------------------------------------------------------------------------
    | ERROR HANDLING
    |--------------------------------------------------------------------------
    */

    showError(message) {

        this.elements.errorMessage.textContent =
            message;


        this.elements.errorMessage.hidden =
            false;
    },


    clearError() {

        this.elements.errorMessage.textContent =
            '';


        this.elements.errorMessage.hidden =
            true;
    }
};


/*
|--------------------------------------------------------------------------
| COMBINE FEATURE MODULES
|--------------------------------------------------------------------------
*/

Object.assign(
    FaceCropApp,
    FormatHelpers,
    DomElementsModule,
    UploadModule,
    FaceDetectionModule,
    SmartCropModule,
    ManualCropModule,
    ExportModule,
    ResetModule,
    CropPresetModule,
    StraightenModule,
    BatchModule,
    TabsModule
);

/*
|--------------------------------------------------------------------------
| START APPLICATION
|--------------------------------------------------------------------------
*/

document.addEventListener(
    'DOMContentLoaded',
    () => {

        FaceCropApp.init();
    }
);