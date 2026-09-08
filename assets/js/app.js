'use strict';


const FaceCropApp = {


    /* =====================================================
       APPLICATION STATE
    ===================================================== */

    state: {

        selectedFile: null,

        imageUrl: null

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
            document.getElementById('imageOrientation')

    },


    /* =====================================================
       INITIALIZE APPLICATION
    ===================================================== */

    init() {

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


        this.elements.imageInput.value =
            '';


        this.elements.imagePreview.src =
            '';


        this.elements.imageResultSection.hidden =
            true;


        this.elements.detectFaceButton.disabled =
            true;


        window.scrollTo({

            top: 0,

            behavior: 'smooth'

        });

    }

};


/* =========================================================
   START APPLICATION
========================================================= */

FaceCropApp.init();