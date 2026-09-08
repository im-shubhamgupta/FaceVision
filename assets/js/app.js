'use strict';
import {

    APP_CONFIG

} from './config.js';


import {

    FaceDetectionService

} from './FaceDetector.js';


const FaceCropApp = {


    /* =====================================================
       APPLICATION STATE
    ===================================================== */

    state: {
       selectedFile: null,
        imageUrl: null,
        detectedFaces: [],
        selectedFaceId: null,
        faceDetector: null
    },


    /* =====================================================
       DOM ELEMENTS
    ===================================================== */

    elements: {


        uploadZone:
            document.getElementById('uploadZone'),


        browseButton:
            document.getElementById('browseButton'),


        imageInput:
            document.getElementById('imageInput'),


        errorMessage:
            document.getElementById('errorMessage'),


        imageResultSection:
            document.getElementById('imageResultSection'),


        imagePreview:
            document.getElementById('imagePreview'),


        resetButton:
            document.getElementById('resetButton'),


        detectFaceButton:
            document.getElementById('detectFaceButton'),


        imageName:
            document.getElementById('imageName'),


        imageSize:
            document.getElementById('imageSize'),


        imageType:
            document.getElementById('imageType'),


        imageWidth:
            document.getElementById('imageWidth'),


        imageHeight:
            document.getElementById('imageHeight'),


        imageResolution:
            document.getElementById('imageResolution'),


        imageAspectRatio:
            document.getElementById('imageAspectRatio'),


        imageOrientation:
            document.getElementById('imageOrientation'),

        imageStage:
            document.getElementById(
                'imageStage'
            ),

        faceOverlay:
            document.getElementById(
                'faceOverlay'
            ),


        faceLoading:
            document.getElementById(
                'faceLoading'
            ),


        faceLoadingText:
            document.getElementById(
                'faceLoadingText'
            ),


        faceResultCard:
            document.getElementById(
                'faceResultCard'
            ),


        faceDetectionSummary:
            document.getElementById(
                'faceDetectionSummary'
            ),


        faceList:
            document.getElementById(
                'faceList'
            ),

    },


    /* =====================================================
       INITIALIZE APPLICATION
    ===================================================== */

    init() {
        this.initializeServices();
        this.bindEvents();

    },


    /* =====================================================
       EVENT BINDING
    ===================================================== */

    bindEvents() {


        this.elements.browseButton.addEventListener(
            'click',
            () => {

                this.elements.imageInput.click();

            }
        );


        this.elements.imageInput.addEventListener(
            'change',
            (event) => {

                const [file] = event.target.files;

                this.handleFile(file);

            }
        );


        this.elements.uploadZone.addEventListener(
            'dragover',
            (event) => {

                event.preventDefault();

                this.elements.uploadZone.classList.add(
                    'is-dragging'
                );

            }
        );


        this.elements.uploadZone.addEventListener(
            'dragleave',
            () => {

                this.elements.uploadZone.classList.remove(
                    'is-dragging'
                );

            }
        );


        this.elements.uploadZone.addEventListener(
            'drop',
            (event) => {

                event.preventDefault();

                this.elements.uploadZone.classList.remove(
                    'is-dragging'
                );


                const [file] = event.dataTransfer.files;

                this.handleFile(file);

            }
        );


        this.elements.resetButton.addEventListener(
            'click',
            () => {

                this.resetApplication();

            }
        );

        this.elements.detectFaceButton.addEventListener(
            'click',
            () => {
                this.detectFaces();
            }
        );

    },
    initializeServices() {

        this.state.faceDetector =
            new FaceDetectionService();

    },

    /* =====================================================
       HANDLE FILE
    ===================================================== */

    async handleFile(file) {


        this.hideError();


        if (!file) {

            return;

        }


        try {

            this.validateFile(file);


            const imageMetadata =
                await this.getImageMetadata(file);


            this.state.selectedFile = file;


            this.displayImage(
                file,
                imageMetadata
            );


        } catch (error) {

            this.showError(
                error.message
            );

        }

    },


    /* =====================================================
       FILE VALIDATION
    ===================================================== */

    validateFile(file) {


        const {

            supportedTypes,

            maxFileSize

        } = APP_CONFIG.upload;


        if (
            !supportedTypes.includes(file.type)
        ) {

            throw new Error(
                'Unsupported image format. Please upload a JPG, PNG, or WEBP image.'
            );

        }


        if (
            file.size > maxFileSize
        ) {

            throw new Error(
                `The selected image exceeds the maximum allowed file size of ${this.formatFileSize(maxFileSize)}.`
            );

        }

    },


    /* =====================================================
       GET IMAGE METADATA
    ===================================================== */

    getImageMetadata(file) {


        return new Promise(
            (resolve, reject) => {


                const imageUrl =
                    URL.createObjectURL(file);


                const image =
                    new Image();


                image.onload = () => {


                    const {

                        minimumWidth,

                        minimumHeight

                    } = APP_CONFIG.upload;


                    if (
                        image.naturalWidth < minimumWidth
                        ||
                        image.naturalHeight < minimumHeight
                    ) {


                        URL.revokeObjectURL(
                            imageUrl
                        );


                        reject(
                            new Error(
                                `Image dimensions must be at least ${minimumWidth} × ${minimumHeight} pixels.`
                            )
                        );


                        return;

                    }


                    const metadata = {

                        width:
                            image.naturalWidth,


                        height:
                            image.naturalHeight,


                        orientation:
                            this.getImageOrientation(
                                image.naturalWidth,
                                image.naturalHeight
                            ),


                        aspectRatio:
                            this.getAspectRatio(
                                image.naturalWidth,
                                image.naturalHeight
                            )

                    };


                    URL.revokeObjectURL(
                        imageUrl
                    );


                    resolve(metadata);

                };


                image.onerror = () => {


                    URL.revokeObjectURL(
                        imageUrl
                    );


                    reject(
                        new Error(
                            'Unable to read the selected image. The file may be corrupted.'
                        )
                    );

                };


                image.src = imageUrl;

            }
        );

    },


    /* =====================================================
       DISPLAY IMAGE
    ===================================================== */

    displayImage(
        file,
        metadata
    ) {


        if (
            this.state.imageUrl
        ) {

            URL.revokeObjectURL(
                this.state.imageUrl
            );

        }


        this.state.imageUrl =
            URL.createObjectURL(file);


        this.elements.imagePreview.src =
            this.state.imageUrl;


        this.elements.imageName.textContent =
            file.name;


        this.elements.imageSize.textContent =
            this.formatFileSize(
                file.size
            );


        this.elements.imageType.textContent =
            file.type;


        this.elements.imageWidth.textContent =
            `${metadata.width} px`;


        this.elements.imageHeight.textContent =
            `${metadata.height} px`;


        this.elements.imageResolution.textContent =
            `${metadata.width} × ${metadata.height}`;


        this.elements.imageAspectRatio.textContent =
            metadata.aspectRatio;


        this.elements.imageOrientation.textContent =
            metadata.orientation;


        this.elements.imageResultSection.hidden =
            false;


        this.elements.detectFaceButton.disabled =
            false;


        this.elements.imageResultSection.scrollIntoView({

            behavior: 'smooth',

            block: 'start'

        });

    },


    /* =====================================================
       IMAGE ORIENTATION
    ===================================================== */

    getImageOrientation(
        width,
        height
    ) {


        if (
            width === height
        ) {

            return 'Square';

        }


        if (
            width > height
        ) {

            return 'Landscape';

        }


        return 'Portrait';

    },


    /* =====================================================
       ASPECT RATIO
    ===================================================== */

    getAspectRatio(
        width,
        height
    ) {


        const divisor =
            this.getGreatestCommonDivisor(
                width,
                height
            );


        return `${width / divisor}:${height / divisor}`;

    },


    /* =====================================================
       GREATEST COMMON DIVISOR
    ===================================================== */

    getGreatestCommonDivisor(
        firstNumber,
        secondNumber
    ) {


        let first =
            Math.abs(firstNumber);


        let second =
            Math.abs(secondNumber);


        while (
            second
        ) {


            const temporary =
                second;


            second =
                first % second;


            first =
                temporary;

        }


        return first;

    },


    /* =====================================================
       FORMAT FILE SIZE
    ===================================================== */

    formatFileSize(bytes) {


        if (
            bytes === 0
        ) {

            return '0 Bytes';

        }


        const units = [

            'Bytes',

            'KB',

            'MB',

            'GB'

        ];


        const unitIndex =
            Math.floor(
                Math.log(bytes)
                /
                Math.log(1024)
            );


        const formattedSize =
            bytes
            /
            Math.pow(
                1024,
                unitIndex
            );


        return `${formattedSize.toFixed(2)} ${units[unitIndex]}`;

    },


    /* =====================================================
       SHOW ERROR
    ===================================================== */

    showError(message) {


        this.elements.errorMessage.textContent =
            message;


        this.elements.errorMessage.hidden =
            false;


        this.elements.errorMessage.scrollIntoView({

            behavior: 'smooth',

            block: 'center'

        });

    },


    /* =====================================================
       HIDE ERROR
    ===================================================== */

    hideError() {


        this.elements.errorMessage.hidden =
            true;


        this.elements.errorMessage.textContent =
            '';

    },


    /* =====================================================
       RESET APPLICATION
    ===================================================== */

    resetApplication() {


        this.hideError();


        this.state.selectedFile =
            null;


        if (
            this.state.imageUrl
        ) {


            URL.revokeObjectURL(
                this.state.imageUrl
            );


            this.state.imageUrl =
                null;

        }

        this.elements.imageInput.value = '';


        this.elements.imagePreview.src = '';


        this.elements.imageResultSection.hidden = true;


        this.elements.detectFaceButton.disabled = true;

        this.state.detectedFaces = [];


        this.state.selectedFaceId = null;


        this.clearFaceDetection();


        this.elements.faceResultCard.hidden =
            true;


        window.scrollTo({

            top: 0,

            behavior: 'smooth'

        });

    },
    async detectFaces() {
        if (!this.state.selectedFile) {

            this.showError(
                'Please upload an image before detecting faces.'
            );

            return;

        }
        try {

            this.hideError();
            this.setFaceLoading(

                true,

                'Loading face detection model...'

            );


            this.elements.detectFaceButton.disabled =
                true;


            await this.waitForImageLoad();


            this.setFaceLoading(

                true,

                'Detecting faces...'

            );


            const faces =
                await this.state.faceDetector.detect(

                    this.elements.imagePreview

                );


            this.state.detectedFaces =
                faces;


            this.handleFaceDetectionResult();


        } catch (error) {

            console.error(
                'Face detection error:',
                error
            );


            this.showError(

                error.message
                ||
                'Face detection failed.'

            );


        } finally {

            this.setFaceLoading(
                false
            );


            this.elements.detectFaceButton.disabled =
                false;

        }

    },

    waitForImageLoad() {


        const image =
            this.elements.imagePreview;


        if (

            image.complete

            &&
            image.naturalWidth > 0
        ) {
            return Promise.resolve();
        }

        return new Promise(

            (resolve, reject) => {


                image.onload =
                    () => resolve();


                image.onerror =
                    () => {

                        reject(

                            new Error(
                                'Unable to load image for face detection.'
                            )

                        );

                    };

            }

        );

    },
    handleFaceDetectionResult() {


        this.clearFaceDetection();


        this.elements.faceResultCard.hidden =
            false;


        const faceCount =
            this.state.detectedFaces.length;


        if (faceCount === 0) {


            this.state.selectedFaceId =
                null;


            this.elements.faceDetectionSummary.textContent =
                'No faces were detected in this image.';


            this.elements.faceList.innerHTML =
                `
                    <div class="face-item">

                        <h4>
                            No Face Detected
                        </h4>

                        <p>
                            Try another image with a clearly visible human face.
                        </p>

                    </div>
                `;


            return;

        }


        /*
        * Automatically select the first detected face.
        */

        this.state.selectedFaceId =
            this.state.detectedFaces[0].id;


        this.elements.faceDetectionSummary.textContent =
            `${faceCount} face${faceCount > 1 ? 's' : ''} detected successfully.`;


        this.renderFaceBoxes();


        this.renderFaceList();

    },
    renderFaceBoxes() {


        this.elements.faceOverlay.innerHTML = '';


        this.state.detectedFaces.forEach(

            (face) => {


                const {

                    originX,

                    originY,

                    width,

                    height

                } = face.boundingBox;


                const faceBox =
                    document.createElement(
                        'button'
                    );


                faceBox.type =
                    'button';


                faceBox.className =
                    'face-box';


                faceBox.dataset.faceId =
                    face.id;


                if (

                    face.id ===
                    this.state.selectedFaceId

                ) {

                    faceBox.classList.add(
                        'is-selected'
                    );

                }


                /*
                * MediaPipe coordinates are based on the
                * natural image dimensions.
                */

                const scaleX =

                    this.elements.imagePreview.clientWidth
                    /
                    this.elements.imagePreview.naturalWidth;


                const scaleY =

                    this.elements.imagePreview.clientHeight
                    /
                    this.elements.imagePreview.naturalHeight;


                faceBox.style.left =
                    `${originX * scaleX}px`;


                faceBox.style.top =
                    `${originY * scaleY}px`;


                faceBox.style.width =
                    `${width * scaleX}px`;


                faceBox.style.height =
                    `${height * scaleY}px`;


                const label =
                    document.createElement(
                        'span'
                    );


                label.className =
                    'face-box-label';


                label.textContent =
                    `Face ${face.id + 1} • ${Math.round(face.confidence * 100)}%`;


                faceBox.appendChild(
                    label
                );


                faceBox.addEventListener(

                    'click',

                    () => {

                        this.selectFace(
                            face.id
                        );

                    }

                );


                this.elements.faceOverlay.appendChild(
                    faceBox
                );

            }

        );

    },
    renderFaceList() {
        this.elements.faceList.innerHTML =
            '';


        this.state.detectedFaces.forEach(

            (face) => {


                const faceItem =
                    document.createElement(
                        'button'
                    );


                faceItem.type =
                    'button';


                faceItem.className =
                    'face-item';


                if (

                    face.id ===
                    this.state.selectedFaceId

                ) {

                    faceItem.classList.add(
                        'is-selected'
                    );

                }


                faceItem.innerHTML =
                    `
                        <h4>
                            Face ${face.id + 1}
                        </h4>

                        <p>
                            Confidence:
                            ${Math.round(face.confidence * 100)}%
                        </p>
                    `;


                faceItem.addEventListener(

                    'click',

                    () => {

                        this.selectFace(
                            face.id
                        );

                    }

                );


                this.elements.faceList.appendChild(
                    faceItem
                );

            }

        );

    },
    selectFace(faceId) {


        this.state.selectedFaceId =
            faceId;


        this.renderFaceBoxes();


        this.renderFaceList();

    },
    clearFaceDetection() {


        this.elements.faceOverlay.innerHTML =
            '';


        this.elements.faceList.innerHTML =
            '';

    },
    setFaceLoading(
    isLoading,
    message = ''
    ) {


        this.elements.faceLoading.hidden =
            !isLoading;


        if (message) {

            this.elements.faceLoadingText.textContent =
                message;

        }

    },

};


/* =========================================================
   START APPLICATION
========================================================= */

FaceCropApp.init();