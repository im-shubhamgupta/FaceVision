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
            mergeOverlapThreshold: 0.4,

            /*
            | False-positive filter: drop a face only when it is BOTH
            | below weakFaceConfidence AND smaller than
            | weakFaceRelativeSize x the largest face (e.g. texture near an ear).
            */
            weakFaceConfidence: 0.7,
            weakFaceRelativeSize: 0.5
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
            0.80,

        faceVerticalPosition:
            0.5,

        defaultPreset:
            'profile',

        /*
        | Crop presets (Phase 3).
        | padding = extra space around the face box (1 = one face size each side).
        | faceVerticalPosition = face center height in the crop (0.5 = middle).
        | Passport (India 35x45 mm @ 300 DPI): head ~70-80% of photo height.
        */
        presets: {
            profile: {
                label: 'Profile 4:5 (400 × 500)',
                outputWidth: 400, outputHeight: 500,
                horizontalPadding: 0.50, verticalPadding: 0.80,
                faceVerticalPosition: 0.5
            },
            avatar: {
                label: 'Avatar 1:1 (400 × 400)',
                outputWidth: 400, outputHeight: 400,
                horizontalPadding: 0.45, verticalPadding: 0.60,
                faceVerticalPosition: 0.5
            },
            portrait: {
                label: 'Portrait 3:4 (600 × 800)',
                outputWidth: 600, outputHeight: 800,
                horizontalPadding: 0.80, verticalPadding: 1.20,
                faceVerticalPosition: 0.4
            },
            social: {
                label: 'Social 4:5 (1080 × 1350)',
                outputWidth: 1080, outputHeight: 1350,
                horizontalPadding: 0.70, verticalPadding: 1.00,
                faceVerticalPosition: 0.42
            },
            passportIndia: {
                label: 'Passport India 35 × 45 mm (413 × 531)',
                outputWidth: 413, outputHeight: 531,
                horizontalPadding: 0.20, verticalPadding: 0.50,
                faceVerticalPosition: 0.55
            }
        },

        /*
        | Face position options shown in the UI.
        */
        facePositions: {
            center: { label: 'Center', value: 0.5 },
            upper: { label: 'Upper (more body)', value: 0.4 },
            high: { label: 'High (shoulders)', value: 0.33 },
            passport: { label: 'Passport', value: 0.55 }
        }
    },


    /*
    |--------------------------------------------------------------------------
    | Phase 3
    | Face Alignment (eye-based straighten)
    |--------------------------------------------------------------------------
    */

    faceAlignment: {

        /*
        | Below this tilt (degrees) the face counts as straight.
        */
        minimumAngle:
            2,

        /*
        | Above this, eye landmarks are not reliable.
        */
        maximumAngle:
            45,

        /*
        | Eye landmarks under-report tilt (~85%), so the angle is
        | re-measured on the rotated face and corrected this many times.
        */
        refinePasses:
            3,

        /*
        | Stop refining when the remaining tilt is below this (degrees).
        */
        refineTolerance:
            0.5,

        /*
        | Quality of the rotated working image (JPEG/WEBP).
        */
        imageQuality:
            0.95
    },


    /*
    |--------------------------------------------------------------------------
    | Phase 3
    | Batch Processing
    |--------------------------------------------------------------------------
    */

    batch: {

        maxFiles:
            50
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