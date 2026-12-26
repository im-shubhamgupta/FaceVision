'use strict';

import { APP_CONFIG } from './config.js';
import { FaceDetectionService } from './FaceDetector.js';
import { SmartCropEngine } from './SmartCropEngine.js';


/**
 * ============================================================
 * FACEVISION APPLICATION
 * ============================================================
 */

const FaceCropApp = {

    /**
     * ========================================================
     * APPLICATION STATE
     * ========================================================
     */

    state: {

        selectedFile: null,

        imageUrl: null,

        detectedFaces: [],

        selectedFaceId: null,

        faceDetector: null,

        smartCropEngine: null,

        cropResult: null,

        /*
        * Phase 4:
        * Cropper.js instance.
        */
        cropper: null,

        /*
        * Phase 4:
        * Whether manual crop mode is enabled.
        */
        manualCropEnabled: false
    },


    /**
     * ========================================================
     * DOM ELEMENTS
     * ========================================================
     */

    elements: {},


    /**
     * ========================================================
     * INITIALIZE APPLICATION
     * ========================================================
     */

    init() {

        this.cacheElements();

        this.bindEvents();

        this.initializeServices();
    },


    /**
     * ========================================================
     * CACHE DOM ELEMENTS
     * ========================================================
     */

    cacheElements() {

        this.elements = {

            fileInput:
                document.getElementById('fileInput'),

            browseButton:
                document.getElementById('browseButton'),

            dropZone:
                document.getElementById('dropZone'),

            errorMessage:
                document.getElementById('errorMessage'),

            imageSection:
                document.getElementById('imageSection'),

            imageStage:
                document.getElementById('imageStage'),

            imagePreview:
                document.getElementById('imagePreview'),

            faceOverlay:
                document.getElementById('faceOverlay'),

            cropOverlay:
                document.getElementById('cropOverlay'),

            faceLoading:
                document.getElementById('faceLoading'),

            faceLoadingText:
                document.getElementById('faceLoadingText'),

            metaFileName:
                document.getElementById('metaFileName'),

            metaFileSize:
                document.getElementById('metaFileSize'),

            metaMimeType:
                document.getElementById('metaMimeType'),

            metaResolution:
                document.getElementById('metaResolution'),

            metaAspectRatio:
                document.getElementById('metaAspectRatio'),

            metaOrientation:
                document.getElementById('metaOrientation'),

            detectFaceButton:
                document.getElementById('detectFaceButton'),

            faceResult:
                document.getElementById('faceResult'),

            faceCount:
                document.getElementById('faceCount'),

            faceList:
                document.getElementById('faceList'),

            smartCropSettings:
                document.getElementById('smartCropSettings'),

            cropOutputWidth:
                document.getElementById('cropOutputWidth'),

            cropOutputHeight:
                document.getElementById('cropOutputHeight'),

            cropTargetAspectRatio:
                document.getElementById('cropTargetAspectRatio'),

            autoCropButton:
                document.getElementById('autoCropButton'),

            cropStatus:
                document.getElementById('cropStatus'),

            cropInformation:
                document.getElementById('cropInformation'),

            cropX:
                document.getElementById('cropX'),

            cropY:
                document.getElementById('cropY'),

            cropWidth:
                document.getElementById('cropWidth'),

            cropHeight:
                document.getElementById('cropHeight'),

            cropAspectRatio:
                document.getElementById('cropAspectRatio'),
              /*
            * Phase 4 elements.
            */
            manualCropControls:
                document.getElementById('manualCropControls'),

            enableManualCropButton:
                document.getElementById('enableManualCropButton'),

            resetManualCropButton:
                document.getElementById('resetManualCropButton'),

            manualCropStatus:
                document.getElementById('manualCropStatus'),

            resetButton:
                document.getElementById('resetButton')
        };
    },


    /**
     * ========================================================
     * INITIALIZE SERVICES
     * ========================================================
     */

    initializeServices() {

        this.state.faceDetector =
            new FaceDetectionService();

        this.state.smartCropEngine =
            new SmartCropEngine(
                APP_CONFIG.smartCrop
            );
    },


    /**
     * ========================================================
     * EVENT BINDING
     * ========================================================
     */

    bindEvents() {

        /*
         * Browse button.
         */
        this.elements.browseButton.addEventListener(
            'click',
            () => {
                this.elements.fileInput.click();
            }
        );


        /*
         * File input.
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
         * Drag over.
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
         * Drag leave.
         */
        this.elements.dropZone.addEventListener(
            'dragleave',
            () => {

                this.elements.dropZone
                    .classList.remove('drag-over');
            }
        );


        /*
         * Drop.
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
         * Detect faces.
         */
        this.elements.detectFaceButton.addEventListener(
            'click',
            () => {
                this.detectFaces();
            }
        );


        /*
         * Auto crop.
         */
        this.elements.autoCropButton.addEventListener(
            'click',
            () => {
                this.calculateSmartCrop();
            }
        );


        /*
         * Output width change.
         */
        this.elements.cropOutputWidth.addEventListener(
            'input',
            () => {
                this.updateCropConfiguration();
            }
        );


        /*
         * Output height change.
         */
        this.elements.cropOutputHeight.addEventListener(
            'input',
            () => {
                this.updateCropConfiguration();
            }
        );


        /*
         * Reset.
         */
        this.elements.resetButton.addEventListener(
            'click',
            () => {
                this.resetApplication();
            }
        );
        /*
        * Auto crop.
        */
        this.elements.autoCropButton.addEventListener(
            'click',
            () => {
                this.calculateSmartCrop();
            }
        );


        /*
        * Phase 4:
        * Enable manual crop.
        */
        this.elements.enableManualCropButton.addEventListener(
            'click',
            () => {
                this.enableManualCrop();
            }
        );


        /*
        * Phase 4:
        * Reset manual crop.
        */
        this.elements.resetManualCropButton.addEventListener(
            'click',
            () => {
                this.resetManualCrop();
            }
        );


        /*
         * Re-render face boxes when window size changes.
         */
        window.addEventListener(
            'resize',
            () => {

                if (this.state.detectedFaces.length) {

                    this.renderFaceBoxes();

                    if (this.state.cropResult) {
                        this.renderCropOverlay();
                    }
                }
            }
        );
    },


    /**
     * ========================================================
     * FILE HANDLING
     * ========================================================
     */

    handleFile(file) {

        this.clearError();

        const validation =
            this.validateFile(file);

        if (!validation.valid) {

            this.showError(
                validation.message
            );

            return;
        }

        this.resetImageState();

        this.state.selectedFile = file;

        this.state.imageUrl =
            URL.createObjectURL(file);

        this.elements.imagePreview.src =
            this.state.imageUrl;

        this.elements.imagePreview.onload =
            () => {

                this.updateImageMetadata();

                this.elements.imageSection.hidden =
                    false;

                this.elements.detectFaceButton.disabled =
                    false;

                /*
                 * Render image dependent elements.
                 */
                this.renderFaceBoxes();
            };
    },


    /**
     * ========================================================
     * FILE VALIDATION
     * ========================================================
     */

    validateFile(file) {

        if (!file) {

            return {
                valid: false,
                message: 'Please select an image.'
            };
        }


        if (
            !APP_CONFIG.upload.supportedTypes
                .includes(file.type)
        ) {

            return {
                valid: false,
                message:
                    'Unsupported file type. Please use JPG, PNG or WEBP.'
            };
        }


        if (
            file.size >
            APP_CONFIG.upload.maxFileSize
        ) {

            return {
                valid: false,
                message:
                    'File size must be less than 10 MB.'
            };
        }

        return {
            valid: true
        };
    },


    /**
     * ========================================================
     * IMAGE METADATA
     * ========================================================
     */

    updateImageMetadata() {

        const image =
            this.elements.imagePreview;

        const width =
            image.naturalWidth;

        const height =
            image.naturalHeight;

        const aspectRatio =
            this.calculateAspectRatio(
                width,
                height
            );


        this.elements.metaFileName.textContent =
            this.state.selectedFile.name;

        this.elements.metaFileSize.textContent =
            this.formatFileSize(
                this.state.selectedFile.size
            );

        this.elements.metaMimeType.textContent =
            this.state.selectedFile.type;

        this.elements.metaResolution.textContent =
            `${width} × ${height}`;

        this.elements.metaAspectRatio.textContent =
            aspectRatio;

        this.elements.metaOrientation.textContent =
            this.getOrientation(
                width,
                height
            );
    },


    /**
     * ========================================================
     * ASPECT RATIO
     * ========================================================
     */

    calculateAspectRatio(width, height) {

        if (!width || !height) {
            return '-';
        }

        const gcd =
            this.getGCD(
                width,
                height
            );

        return `${width / gcd}:${height / gcd}`;
    },


    /**
     * ========================================================
     * GCD
     * ========================================================
     */

    getGCD(a, b) {

        while (b !== 0) {

            const temp = b;

            b = a % b;

            a = temp;
        }

        return a;
    },


    /**
     * ========================================================
     * ORIENTATION
     * ========================================================
     */

    getOrientation(width, height) {

        if (width === height) {
            return 'Square';
        }

        if (width > height) {
            return 'Landscape';
        }

        return 'Portrait';
    },


    /**
     * ========================================================
     * FILE SIZE
     * ========================================================
     */

    formatFileSize(bytes) {

        if (!bytes) {
            return '0 Bytes';
        }

        const units = [
            'Bytes',
            'KB',
            'MB',
            'GB'
        ];

        const index =
            Math.floor(
                Math.log(bytes) /
                Math.log(1024)
            );

        return (
            `${(
                bytes /
                Math.pow(1024, index)
            ).toFixed(2)} ${units[index]}`
        );
    },


    /**
     * ========================================================
     * FACE DETECTION
     * ========================================================
     */

    async detectFaces() {

        if (
            !this.elements.imagePreview.src
        ) {

            this.showError(
                'Please upload an image first.'
            );

            return;
        }

        this.clearError();

        this.setFaceLoading(
            true,
            'Preparing face detection...'
        );

        this.elements.detectFaceButton.disabled =
            true;

        try {

            /*
             * Make sure image is loaded.
             */
            await this.waitForImageLoad();


            this.setFaceLoading(
                true,
                'Detecting faces...'
            );


            /*
             * MediaPipe face detection.
             */
            const faces =
                await this.state.faceDetector.detect(
                    this.elements.imagePreview
                );


            console.log(
                'Detected Faces:',
                faces
            );


            this.state.detectedFaces =
                faces;


            /*
             * Automatically select first face.
             */
            if (faces.length > 0) {

                this.state.selectedFaceId =
                    faces[0].id;

            } else {

                this.state.selectedFaceId =
                    null;
            }


            /*
             * Render face boxes.
             */
            this.renderFaceBoxes();


            /*
             * Render face result.
             */
            this.renderFaceResult();


            /*
             * Show smart crop section
             * only when at least one face exists.
             */
            this.elements.smartCropSettings.hidden =
                faces.length === 0;


            this.elements.autoCropButton.disabled =
                faces.length === 0;


            /*
             * Reset previous crop.
             */
            this.clearCropResult();


        } catch (error) {

            console.error(
                'Face detection failed:',
                error
            );

            this.showError(
                `Face detection failed: ${error.message}`
            );

        } finally {

            this.elements.detectFaceButton.disabled =
                false;

            this.setFaceLoading(
                false
            );
        }
    },


    /**
     * ========================================================
     * WAIT FOR IMAGE
     * ========================================================
     */

    waitForImageLoad() {

        const image =
            this.elements.imagePreview;

        if (image.complete && image.naturalWidth > 0) {
            return Promise.resolve();
        }

        return new Promise(
            (resolve, reject) => {

                image.addEventListener(
                    'load',
                    resolve,
                    {
                        once: true
                    }
                );

                image.addEventListener(
                    'error',
                    () => {

                        reject(
                            new Error(
                                'Unable to load image.'
                            )
                        );
                    },
                    {
                        once: true
                    }
                );
            }
        );
    },


    /**
     * ========================================================
     * FACE LOADING
     * ========================================================
     */

    setFaceLoading(
        isLoading,
        message = 'Preparing face detection...'
    ) {

        this.elements.faceLoading.hidden =
            !isLoading;

        this.elements.faceLoadingText.textContent =
            message;
    },


    /**
     * ========================================================
     * RENDER FACE BOXES
     * ========================================================
     */

    renderFaceBoxes() {

        const overlay =
            this.elements.faceOverlay;

        const image =
            this.elements.imagePreview;


        overlay.innerHTML = '';


        if (
            !image.naturalWidth ||
            !image.naturalHeight
        ) {
            return;
        }


        const displayedWidth =
            image.clientWidth;

        const displayedHeight =
            image.clientHeight;


        const naturalWidth =
            image.naturalWidth;

        const naturalHeight =
            image.naturalHeight;


        if (
            !displayedWidth ||
            !displayedHeight
        ) {
            return;
        }


        /*
         * Convert natural image coordinates
         * to displayed coordinates.
         */
        const scaleX =
            displayedWidth /
            naturalWidth;

        const scaleY =
            displayedHeight /
            naturalHeight;


        this.state.detectedFaces.forEach(
            (face) => {

                const box =
                    face.boundingBox;


                const faceElement =
                    document.createElement('div');


                faceElement.className =
                    'face-box';


                if (
                    face.id ===
                    this.state.selectedFaceId
                ) {

                    faceElement.classList.add(
                        'selected'
                    );
                }


                /*
                 * Position face box.
                 */
                faceElement.style.left =
                    `${box.originX * scaleX}px`;

                faceElement.style.top =
                    `${box.originY * scaleY}px`;

                faceElement.style.width =
                    `${box.width * scaleX}px`;

                faceElement.style.height =
                    `${box.height * scaleY}px`;


                /*
                 * Label.
                 */
                const label =
                    document.createElement('div');


                label.className =
                    'face-box-label';


                label.textContent =
                    `Face ${face.id + 1} · ${(
                        face.confidence * 100
                    ).toFixed(1)}%`;


                faceElement.appendChild(
                    label
                );


                /*
                 * Click face box to select it.
                 */
                faceElement.addEventListener(
                    'click',
                    (event) => {

                        event.stopPropagation();

                        this.selectFace(
                            face.id
                        );
                    }
                );


                overlay.appendChild(
                    faceElement
                );
            }
        );
    },


    /**
     * ========================================================
     * FACE RESULT
     * ========================================================
     */

    renderFaceResult() {

        const faces =
            this.state.detectedFaces;


        this.elements.faceResult.hidden =
            false;


        this.elements.faceCount.textContent =
            `${faces.length} ${
                faces.length === 1
                    ? 'face'
                    : 'faces'
            }`;


        this.elements.faceList.innerHTML = '';


        if (faces.length === 0) {

            this.elements.faceList.innerHTML = `
                <div class="message message-error">
                    No faces were detected in this image.
                </div>
            `;

            return;
        }


        faces.forEach(
            (face) => {

                const item =
                    document.createElement('button');


                item.type = 'button';

                item.className =
                    'face-item';


                if (
                    face.id ===
                    this.state.selectedFaceId
                ) {

                    item.classList.add(
                        'selected'
                    );
                }


                const confidence =
                    (
                        face.confidence * 100
                    ).toFixed(1);


                const box =
                    face.boundingBox;


                item.innerHTML = `
                    <div class="face-item-top">

                        <span class="face-item-title">
                            Face ${face.id + 1}
                        </span>

                        <span class="face-confidence">
                            ${confidence}%
                        </span>

                    </div>

                    <div class="face-item-details">
                        Position:
                        ${Math.round(box.originX)},
                        ${Math.round(box.originY)}
                        ·
                        Size:
                        ${Math.round(box.width)}
                        ×
                        ${Math.round(box.height)}
                    </div>
                `;


                item.addEventListener(
                    'click',
                    () => {

                        this.selectFace(
                            face.id
                        );
                    }
                );


                this.elements.faceList.appendChild(
                    item
                );
            }
        );
    },


    /**
     * ========================================================
     * SELECT FACE
     * ========================================================
     */

    selectFace(faceId) {

        const face =
            this.state.detectedFaces.find(
                (item) =>
                    item.id === faceId
            );


        if (!face) {
            return;
        }


        this.state.selectedFaceId =
            faceId;


        /*
         * Re-render selected face.
         */
        this.renderFaceBoxes();

        this.renderFaceResult();


        /*
         * Reset crop when selected face changes.
         *
         * This is important because the previous crop
         * belongs to the previous face.
         */
        this.clearCropResult();


        this.elements.cropStatus.textContent =
            'Ready';
    },


    /**
     * ========================================================
     * UPDATE CROP CONFIGURATION
     * ========================================================
     */

    updateCropConfiguration() {

        const width =
            Number(
                this.elements.cropOutputWidth.value
            );

        const height =
            Number(
                this.elements.cropOutputHeight.value
            );


        if (
            !width ||
            !height ||
            width <= 0 ||
            height <= 0
        ) {
            return;
        }


        /*
         * Update engine configuration.
         */
        this.state.smartCropEngine.config.outputWidth =
            width;

        this.state.smartCropEngine.config.outputHeight =
            height;


        const ratio =
            width / height;


        this.elements.cropTargetAspectRatio.textContent =
            ratio.toFixed(2);


        /*
         * If a crop already exists,
         * clear it because configuration changed.
         */
        this.clearCropResult();
    },


    /**
     * ========================================================
     * CALCULATE SMART CROP
     * ========================================================
     */

    calculateSmartCrop() {

        const selectedFace =
            this.state.detectedFaces.find(
                (face) =>
                    face.id ===
                    this.state.selectedFaceId
            );


        if (!selectedFace) {

            this.showError(
                'Please select a face first.'
            );

            return;
        }


        const image = {

            width:
                this.elements.imagePreview.naturalWidth,

            height:
                this.elements.imagePreview.naturalHeight
        };


        try {

            /*
             * Calculate crop.
             */
            const cropResult =
                this.state.smartCropEngine.calculate(
                    selectedFace,
                    image
                );


            console.log(
                'Smart Crop Result:',
                cropResult
            );


            this.state.cropResult =
                cropResult;

            /*
            * Phase 4:
            * Destroy any previous Cropper.js instance.
            */
            this.destroyCropper();


            /*
            * Enable manual crop controls.
            */
            this.elements.manualCropControls.hidden =
                false;

            this.elements.manualCropStatus.textContent =
                'Smart crop calculated. You can now enable manual adjustment.';

            this.state.manualCropEnabled =
                false;

            /*
             * Display crop information.
             */
            this.renderCropInformation(
                cropResult
            );


            /*
             * Display crop overlay.
             */
            this.renderCropOverlay();


            this.elements.cropStatus.textContent =
                'Calculated';


        } catch (error) {

            console.error(
                'Smart crop failed:',
                error
            );

            this.showError(
                `Smart crop failed: ${error.message}`
            );
        }
    },


    /**
     * ========================================================
     * RENDER CROP OVERLAY
     * ========================================================
     */

    renderCropOverlay() {

        const crop =
            this.state.cropResult;


        if (!crop) {

            this.elements.cropOverlay.hidden =
                true;

            return;
        }


        const image =
            this.elements.imagePreview;


        const scaleX =
            image.clientWidth /
            image.naturalWidth;


        const scaleY =
            image.clientHeight /
            image.naturalHeight;


        /*
         * Convert original image coordinates
         * into displayed coordinates.
         */
        this.elements.cropOverlay.style.left =
            `${crop.x * scaleX}px`;

        this.elements.cropOverlay.style.top =
            `${crop.y * scaleY}px`;

        this.elements.cropOverlay.style.width =
            `${crop.width * scaleX}px`;

        this.elements.cropOverlay.style.height =
            `${crop.height * scaleY}px`;


        this.elements.cropOverlay.hidden =
            false;
    },


    /**
     * ========================================================
     * RENDER CROP INFORMATION
     * ========================================================
     */

    renderCropInformation(crop) {

        this.elements.cropInformation.hidden =
            false;


        this.elements.cropX.textContent =
            `${crop.x}px`;


        this.elements.cropY.textContent =
            `${crop.y}px`;


        this.elements.cropWidth.textContent =
            `${crop.width}px`;


        this.elements.cropHeight.textContent =
            `${crop.height}px`;


        this.elements.cropAspectRatio.textContent =
            crop.aspectRatio.toFixed(2);
    },


    /**
     * ========================================================
     * CLEAR CROP RESULT
     * ========================================================
     */

    clearCropResult() {

        this.state.cropResult =
            null;


        this.elements.cropOverlay.hidden =
            true;


        this.elements.cropInformation.hidden =
            true;
    },


    /**
     * ========================================================
     * RESET IMAGE STATE
     * ========================================================
     */

    resetImageState() {

        this.state.detectedFaces =
            [];

        this.state.selectedFaceId =
            null;

        this.state.cropResult =
            null;


        this.elements.faceOverlay.innerHTML =
            '';


        this.elements.faceResult.hidden =
            true;


        this.elements.smartCropSettings.hidden =
            true;


        this.elements.cropOverlay.hidden =
            true;


        this.elements.cropInformation.hidden =
            true;
    },


    /**
     * ========================================================
     * RESET APPLICATION
     * ========================================================
     */

    resetApplication() {

        /*
         * Revoke object URL.
         */
        if (this.state.imageUrl) {

            URL.revokeObjectURL(
                this.state.imageUrl
            );
        }


        this.state.selectedFile =
            null;

        this.state.imageUrl =
            null;

        this.state.detectedFaces =
            [];

        this.state.selectedFaceId =
            null;

        this.state.cropResult =
            null;


        /*
         * Reset file input.
         */
        this.elements.fileInput.value =
            '';


        /*
         * Reset image.
         */
        this.elements.imagePreview.src =
            '';


        /*
         * Hide sections.
         */
        this.elements.imageSection.hidden =
            true;

        this.elements.faceResult.hidden =
            true;

        this.elements.smartCropSettings.hidden =
            true;

        this.elements.cropOverlay.hidden =
            true;

        this.elements.cropInformation.hidden =
            true;


        /*
         * Clear overlays.
         */
        this.elements.faceOverlay.innerHTML =
            '';


        /*
         * Clear metadata.
         */
        this.elements.metaFileName.textContent =
            '-';

        this.elements.metaFileSize.textContent =
            '-';

        this.elements.metaMimeType.textContent =
            '-';

        this.elements.metaResolution.textContent =
            '-';

        this.elements.metaAspectRatio.textContent =
            '-';

        this.elements.metaOrientation.textContent =
            '-';


        /*
         * Reset buttons.
         */
        this.elements.detectFaceButton.disabled =
            false;

        this.elements.autoCropButton.disabled =
            true;


        this.clearError();
    },


    /**
     * ========================================================
     * ERROR HANDLING
     * ========================================================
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


/**
 * ============================================================
 * START APPLICATION
 * ============================================================
 */

document.addEventListener(
    'DOMContentLoaded',
    () => {

        FaceCropApp.init();

    }
);