'use strict';


/**
 * ============================================================
 * STRAIGHTEN FACE (Phase 3)
 * ============================================================
 *
 * Shows the selected face's tilt and lets the user straighten it.
 * Straighten = rotate whole image -> detect again -> reselect
 * the same face. Crop and export then work on the rotated image.
 *
 * These methods are mixed into FaceCropApp (see app.js),
 * so `this` is the app: use this.state and this.elements.
 */
export const StraightenModule = {

    /*
    |--------------------------------------------------------------------------
    | UPDATE TILT INFO
    |--------------------------------------------------------------------------
    */

    updateTiltInfo() {

        const face =
            this.state.detectedFaces.find(
                (item) => item.id === this.state.selectedFaceId
            );

        const aligner =
            this.state.faceAligner;

        const angle =
            face ? aligner.getTiltAngle(face) : null;


        this.elements.faceTiltPanel.hidden =
            angle === null;


        if (angle === null) {
            return;
        }


        const canStraighten =
            aligner.needsStraighten(angle);

        let note = '';

        if (Math.abs(angle) < aligner.config.minimumAngle) {

            note = ' (straight)';

        } else if (!canStraighten) {

            note = ' (too large to straighten)';
        }


        const straightened =
            this.state.straightenedAngle
                ? ` · straightened by ${Math.abs(this.state.straightenedAngle).toFixed(1)}°`
                : '';


        this.elements.faceTiltInfo.textContent =
            `Tilt: ${angle.toFixed(1)}°${note}${straightened}`;

        this.elements.straightenFaceButton.disabled =
            !canStraighten;
    },


    /*
    |--------------------------------------------------------------------------
    | STRAIGHTEN SELECTED FACE
    |--------------------------------------------------------------------------
    */

    async straightenFace() {

        const face =
            this.state.detectedFaces.find(
                (item) => item.id === this.state.selectedFaceId
            );

        const aligner =
            this.state.faceAligner;

        const measuredAngle =
            face ? aligner.getTiltAngle(face) : null;


        if (!aligner.needsStraighten(measuredAngle)) {
            return;
        }


        this.clearError();

        this.elements.straightenFaceButton.disabled = true;

        this.setFaceLoading(true, 'Straightening face...');


        try {

            const image =
                this.elements.imagePreview;

            // Measured tilt is too small; correct it on the face region.
            const angle =
                await aligner.refineAngle(
                    image,
                    face,
                    measuredAngle,
                    (canvas) => this.state.faceDetector.detectSingle(canvas)
                );

            const rotated =
                await aligner.rotateImage(
                    image,
                    angle,
                    this.state.selectedFile?.type
                );


            // Where the selected face will be after rotation.
            const expectedCenter =
                aligner.mapPoint(
                    aligner.getFaceCenter(face),
                    angle,
                    image.naturalWidth,
                    image.naturalHeight,
                    rotated.width,
                    rotated.height
                );


            await this.replaceWorkingImage(rotated.blob);

            this.state.straightenedAngle = angle;

            await this.detectFaces();


            const sameFace =
                aligner.findNearestFace(
                    this.state.detectedFaces,
                    expectedCenter
                );

            if (sameFace) {

                this.selectFace(sameFace.id);
            }

        } catch (error) {

            console.error(
                'Straighten face failed:',
                error
            );

            this.showError(
                'The face could not be straightened. Please try again or crop without straightening.'
            );

            this.setFaceLoading(false);

            this.updateTiltInfo();
        }
    },


    /*
    |--------------------------------------------------------------------------
    | REPLACE WORKING IMAGE
    |--------------------------------------------------------------------------
    |
    | Shows a new image (e.g. rotated) in place of the current one.
    | The original file stays in state.selectedFile (name/type).
    */

    async replaceWorkingImage(blob) {

        if (this.state.imageUrl) {

            URL.revokeObjectURL(this.state.imageUrl);
        }


        this.resetImageState();


        this.state.imageUrl =
            URL.createObjectURL(blob);

        this.elements.imagePreview.src =
            this.state.imageUrl;


        await this.elements.imagePreview.decode();
    }
};
