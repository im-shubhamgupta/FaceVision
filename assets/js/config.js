'use strict';


export const APP_CONFIG = {

    upload: {

        maxFileSize: 10 * 1024 * 1024,

        supportedTypes: [
            'image/jpeg',
            'image/png',
            'image/webp'
        ],

        minimumWidth: 200,

        minimumHeight: 200

    },
    faceDetection: {

        minimumConfidence: 0.5,

        maxFaces: 10,

        modelUrl:
            'https://storage.googleapis.com/mediapipe-models/face_detector/blaze_face_short_range/float16/1/blaze_face_short_range.tflite',

        wasmUrl:
            'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@latest/wasm'

    }

};