'use strict';

/**
 * ============================================================
 * FORMAT HELPERS
 * ============================================================
 *
 * Small pure helpers: aspect ratio, orientation, file size.
 *
 * These methods are mixed into FaceCropApp (see app.js),
 * so `this` is the app: use this.state and this.elements.
 */
export const FormatHelpers = {

    /*
    |--------------------------------------------------------------------------
    | CALCULATE IMAGE ASPECT RATIO
    |--------------------------------------------------------------------------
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


        return (
            `${width / gcd}:${height / gcd}`
        );
    },


    /*
    |--------------------------------------------------------------------------
    | GCD
    |--------------------------------------------------------------------------
    */

    getGCD(a, b) {

        while (b !== 0) {

            const temp =
                b;

            b =
                a % b;

            a =
                temp;
        }


        return a;
    },


    /*
    |--------------------------------------------------------------------------
    | IMAGE ORIENTATION
    |--------------------------------------------------------------------------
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


    /*
    |--------------------------------------------------------------------------
    | FORMAT FILE SIZE
    |--------------------------------------------------------------------------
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
            Math.min(
                Math.floor(
                    Math.log(bytes) /
                    Math.log(1024)
                ),
                units.length - 1
            );


        return (
            `${(
                bytes /
                Math.pow(1024, index)
            ).toFixed(2)} ${units[index]}`
        );
    },
};
