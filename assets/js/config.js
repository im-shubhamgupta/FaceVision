'use strict';

export const APP_CONFIG = {

    /*
    |--------------------------------------------------------------------------
    | Upload Configuration
    |--------------------------------------------------------------------------
    */

    upload: {

        maxFileSize:
            10 * 1024 * 1024,

        supportedTypes: [
            'image/jpeg',
            'image/png',
            'image/webp'
        ],

        minimumWidth:
            200,

        minimumHeight:
            200
    },


    /*
    |--------------------------------------------------------------------------
    | Face Detection Configuration
    |--------------------------------------------------------------------------
    */

    faceDetection: {

        minimumConfidence:
            0.5,

        maxFaces:
            50,

        /*
        | Tiled detection for group photos.
        | grids: 1 = whole image, 2 = 2x2 tiles, etc.
        | overlap: extra tile size so faces on tile edges are not cut.
        | minimumTileSize: skip tiles smaller than this (px).
        | mergeOverlapThreshold: boxes overlapping more than this are one face.
        */
        tiling: {
            grids: [1, 2, 3, 4, 6],
            overlap: 0.25,
            minimumTileSize: 200,
            mergeOverlapThreshold: 0.4
        },

        /*
        | Pinned version: never use @latest, a new release
        | could change the API and break the tool silently.
        | Library and wasm versions must always match.
        */
        libraryUrl:
            'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.5.0/vision_bundle.mjs',

        modelUrl:
            'https://storage.googleapis.com/mediapipe-models/face_detector/blaze_face_short_range/float16/1/blaze_face_short_range.tflite',

        wasmUrl:
            'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.5.0/wasm'
    },


    /*
    |--------------------------------------------------------------------------
    | Smart Crop Configuration
    |--------------------------------------------------------------------------
    */

    smartCrop: {

        outputWidth:
            400,

        outputHeight:
            500,

        horizontalPadding:
            0.50,

        verticalPadding:
            0.80
    },


    /*
    |--------------------------------------------------------------------------
    | Phase 5
    | Image Export Configuration
    |--------------------------------------------------------------------------
    */

    imageExport: {

        /*
        | Default output format.
        */
        defaultFormat:
            'image/jpeg',


        /*
        | Default image quality.
        |
        | Used by JPEG and WEBP.
        |
        | Range:
        | 0.0 → lowest quality
        | 1.0 → highest quality
        */
        defaultQuality:
            0.92,


        /*
        | Supported export formats.
        */
        supportedFormats: [
            'image/jpeg',
            'image/png',
            'image/webp'
        ],


        /*
        | Maximum allowed output dimensions.
        */
        maxWidth:
            4000,

        maxHeight:
            4000
    }
};