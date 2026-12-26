'use strict';

/**
 * ============================================================
 * DOM ELEMENTS
 * ============================================================
 *
 * Finds and caches every element the app uses (by id).
 *
 * These methods are mixed into FaceCropApp (see app.js),
 * so `this` is the app: use this.state and this.elements.
 */
export const DomElementsModule = {

    /*
    |--------------------------------------------------------------------------
    | CACHE DOM ELEMENTS
    |--------------------------------------------------------------------------
    */

    cacheElements() {

        this.elements = {

            /*
            | Upload
            */
            fileInput:
                document.getElementById('fileInput'),

            browseButton:
                document.getElementById('browseButton'),

            dropZone:
                document.getElementById('dropZone'),

            errorMessage:
                document.getElementById('errorMessage'),


            /*
            | Image
            */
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


            /*
            | Loading
            */
            faceLoading:
                document.getElementById('faceLoading'),

            faceLoadingText:
                document.getElementById('faceLoadingText'),


            /*
            | Metadata
            */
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


            /*
            | Face detection
            */
            detectFaceButton:
                document.getElementById('detectFaceButton'),

            faceResult:
                document.getElementById('faceResult'),

            faceCount:
                document.getElementById('faceCount'),

            faceList:
                document.getElementById('faceList'),


            /*
            | Smart crop
            */
            smartCropSettings:
                document.getElementById('smartCropSettings'),

            /*
            | Phase 4: tabs (data-* selectors, not CSS classes)
            */
            tabButtons:
                Array.from(document.querySelectorAll('[data-tab]')),

            tabPanels:
                Array.from(document.querySelectorAll('[data-tab-panel]')),


            /*
            | Phase 3: batch processing
            */
            batchFileInput:
                document.getElementById('batchFileInput'),

            batchPreset:
                document.getElementById('batchPreset'),

            batchFormat:
                document.getElementById('batchFormat'),

            batchQuality:
                document.getElementById('batchQuality'),

            batchSelectButton:
                document.getElementById('batchSelectButton'),

            batchProcessButton:
                document.getElementById('batchProcessButton'),

            batchDownloadButton:
                document.getElementById('batchDownloadButton'),

            batchClearButton:
                document.getElementById('batchClearButton'),

            batchStatus:
                document.getElementById('batchStatus'),

            batchResults:
                document.getElementById('batchResults'),

            cropPreset:
                document.getElementById('cropPreset'),

            cropFacePosition:
                document.getElementById('cropFacePosition'),

            faceTiltPanel:
                document.getElementById('faceTiltPanel'),

            faceTiltInfo:
                document.getElementById('faceTiltInfo'),

            straightenFaceButton:
                document.getElementById('straightenFaceButton'),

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


            /*
            | Crop information
            */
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

            cropQualityWarning:
                document.getElementById('cropQualityWarning'),


            /*
            | Phase 4
            | Manual crop
            */
            manualCropControls:
                document.getElementById('manualCropControls'),

            enableManualCropButton:
                document.getElementById(
                    'enableManualCropButton'
                ),

            resetManualCropButton:
                document.getElementById(
                    'resetManualCropButton'
                ),

            manualCropStatus:
                document.getElementById(
                    'manualCropStatus'
                ),


            /*
            | Phase 5
            | Image export
            */
            imageExportSection:
                document.getElementById('imageExportSection'),

            exportStatus:
                document.getElementById('exportStatus'),

            exportPreviewWrapper:
                document.getElementById('exportPreviewWrapper'),

            exportPreview:
                document.getElementById('exportPreview'),

            exportFormat:
                document.getElementById('exportFormat'),

            exportQuality:
                document.getElementById('exportQuality'),

            exportDimensions:
                document.getElementById('exportDimensions'),

            exportFormatLabel:
                document.getElementById('exportFormatLabel'),

            exportFileSize:
                document.getElementById('exportFileSize'),

            generateImageButton:
                document.getElementById('generateImageButton'),

            downloadImageButton:
                document.getElementById('downloadImageButton'),


            /*
            | Reset
            */
            resetButton:
                document.getElementById('resetButton')
        };
    },
};
