'use strict';


import {

    FilesetResolver,

    FaceDetector

} from
'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@latest';


import {

    APP_CONFIG

} from './config.js';


export class FaceDetectionService {


    constructor() {

        this.detector = null;

        this.initializationPromise = null;

    }


    /* =====================================================
       INITIALIZE FACE DETECTOR
    ===================================================== */

    async initialize() {


        if (this.detector) {

            return this.detector;

        }


        /*
         * Prevent multiple simultaneous model initialization requests.
         */

        if (this.initializationPromise) {

            return this.initializationPromise;

        }


        this.initializationPromise =
            this.createDetector();


        try {

            this.detector =
                await this.initializationPromise;


            return this.detector;


        } finally {

            this.initializationPromise =
                null;

        }

    }


    /* =====================================================
       CREATE MEDIAPIPE DETECTOR
    ===================================================== */

    async createDetector() {


        const vision =
            await FilesetResolver.forVisionTasks(

                APP_CONFIG.faceDetection.wasmUrl

            );


        return FaceDetector.createFromOptions(

            vision,

            {

                baseOptions: {

                    modelAssetPath:
                        APP_CONFIG.faceDetection.modelUrl

                },


                runningMode:
                    'IMAGE',


                minDetectionConfidence:
                    APP_CONFIG.faceDetection.minimumConfidence,


                minSuppressionThreshold:
                    0.3


                /*
                 * Note:
                 * maxFaces is intentionally not added here unless
                 * supported by the specific MediaPipe version/API.
                 */

            }

        );

    }


    /* =====================================================
       DETECT FACES
    ===================================================== */

    async detect(imageElement) {


        if (!imageElement) {

            throw new Error(
                'Image element is required for face detection.'
            );

        }


        if (!imageElement.complete) {

            throw new Error(
                'The image is not fully loaded yet.'
            );

        }


        await this.initialize();


        const result =
            this.detector.detect(
                imageElement
            );


        return this.normalizeDetections(
            result
        );

    }


    /* =====================================================
       NORMALIZE DETECTIONS
    ===================================================== */

    normalizeDetections(result) {


        if (
            !result
            ||
            !Array.isArray(result.detections)
        ) {

            return [];

        }


        return result.detections
            .map(

                (detection, index) => {


                    const boundingBox =
                        detection.boundingBox;


                    if (!boundingBox) {

                        return null;

                    }


                    const category =
                        detection.categories?.[0];


                    return {

                        id: index,


                        confidence:
                            category?.score ?? 0,


                        boundingBox: {

                            originX:
                                boundingBox.originX,


                            originY:
                                boundingBox.originY,


                            width:
                                boundingBox.width,


                            height:
                                boundingBox.height

                        },


                        landmarks:
                            detection.keypoints ?? []

                    };

                }

            )
            .filter(Boolean)
            .slice(
                0,
                APP_CONFIG.faceDetection.maxFaces
            );

    }


    /* =====================================================
       CLOSE DETECTOR
    ===================================================== */

    close() {


        if (!this.detector) {

            return;

        }


        this.detector.close();


        this.detector = null;

    }

}