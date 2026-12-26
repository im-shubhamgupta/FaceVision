'use strict';

/**
 * ============================================================
 * FACE DETECTION
 * ============================================================
 *
 * Runs face detection and draws face boxes / face list.
 *
 * These methods are mixed into FaceCropApp (see app.js),
 * so `this` is the app: use this.state and this.elements.
 */
export const FaceDetectionModule = {

    /*
    |--------------------------------------------------------------------------
    | FACE DETECTION
    |--------------------------------------------------------------------------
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
            | Make sure image is completely loaded.
            */
            await this.waitForImageLoad();


            this.setFaceLoading(
                true,
                'Detecting faces...'
            );


            /*
            | MediaPipe detection.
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
            | Select first detected face.
            */
            if (faces.length > 0) {

                this.state.selectedFaceId =
                    faces[0].id;

            } else {

                this.state.selectedFaceId =
                    null;
            }


            /*
            | Render face boxes.
            */
            this.renderFaceBoxes();


            /*
            | Render face list.
            */
            this.renderFaceResult();


            /*
            | Smart crop is available only
            | when at least one face exists.
            */
            this.elements.smartCropSettings.hidden =
                faces.length === 0;


            this.elements.autoCropButton.disabled =
                faces.length === 0;


            /*
            | Clear previous crop.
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


    /*
    |--------------------------------------------------------------------------
    | WAIT FOR IMAGE
    |--------------------------------------------------------------------------
    */

    waitForImageLoad() {

        const image =
            this.elements.imagePreview;


        if (
            image.complete &&
            image.naturalWidth > 0
        ) {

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


    /*
    |--------------------------------------------------------------------------
    | FACE LOADING
    |--------------------------------------------------------------------------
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


    /*
    |--------------------------------------------------------------------------
    | RENDER FACE BOXES
    |--------------------------------------------------------------------------
    */

    renderFaceBoxes() {

        const overlay =
            this.elements.faceOverlay;


        const image =
            this.elements.imagePreview;


        overlay.innerHTML =
            '';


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
                    document.createElement(
                        'div'
                    );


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


                faceElement.style.left =
                    `${box.originX * scaleX}px`;


                faceElement.style.top =
                    `${box.originY * scaleY}px`;


                faceElement.style.width =
                    `${box.width * scaleX}px`;


                faceElement.style.height =
                    `${box.height * scaleY}px`;


                const label =
                    document.createElement(
                        'div'
                    );


                label.className =
                    'face-box-label';


                const fullLabel =
                    `Face ${face.id + 1} · ${(
                        face.confidence * 100
                    ).toFixed(1)}%`;


                /*
                | Group photos: full labels overlap each other.
                | Only the selected face shows the full label,
                | others show the number (full text on hover).
                */
                label.textContent =
                    face.id === this.state.selectedFaceId
                        ? fullLabel
                        : `${face.id + 1}`;


                faceElement.title =
                    fullLabel;


                faceElement.appendChild(
                    label
                );


                /*
                | Select face by clicking
                | its bounding box.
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


    /*
    |--------------------------------------------------------------------------
    | RENDER FACE RESULT
    |--------------------------------------------------------------------------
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


        this.elements.faceList.innerHTML =
            '';


        if (faces.length === 0) {

            this.elements.faceList.innerHTML = `
                <div class="message message-error">
                    No faces were detected in this image.
                </div>
            `;

            this.updateTiltInfo();

            return;
        }


        faces.forEach(
            (face) => {

                const item =
                    document.createElement(
                        'button'
                    );


                item.type =
                    'button';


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


        // Phase 3: tilt of the selected face.
        this.updateTiltInfo();
    },


    /*
    |--------------------------------------------------------------------------
    | SELECT FACE
    |--------------------------------------------------------------------------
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
        | Face selection changes the crop target.
        | Therefore clear the previous crop.
        */
        this.clearCropResult();


        this.renderFaceBoxes();

        this.renderFaceResult();


        if (this.elements.cropStatus) {

            this.elements.cropStatus.textContent =
                'Ready';
        }
    },
};
