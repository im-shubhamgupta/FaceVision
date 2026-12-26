'use strict';

/*
| MediaPipe is loaded lazily inside createDetector().
| A static import here would break the whole app
| (including upload) if the library fails to load.
*/
import { APP_CONFIG } from './config.js';

export class FaceDetectionService {

    constructor() {
        this.detector = null;
        this.initializationPromise = null;
    }

    /**
     * Initialize MediaPipe detector.
     */
    async initialize() {

        if (this.detector) {
            return this.detector;
        }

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

            this.initializationPromise = null;
        }
    }

    /**
     * Create MediaPipe detector.
     */
    async createDetector() {

        const {
            FilesetResolver,
            FaceDetector
        } = await import(
            APP_CONFIG.faceDetection.libraryUrl
        );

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

                runningMode: 'IMAGE',

                minDetectionConfidence:
                    APP_CONFIG.faceDetection.minimumConfidence,

                minSuppressionThreshold: 0.3
            }
        );
    }

    /**
     * Detect faces from image.
     *
     * Input:  loaded <img> element.
     * Output: array of faces in original image pixels:
     *         { id, confidence, boundingBox, landmarks }
     * Throws: when the image is missing / not loaded,
     *         or the MediaPipe library cannot be loaded.
     *
     * The short-range model shrinks the input to 128x128,
     * so small faces (group photos) disappear. We therefore
     * also scan overlapping tiles, where faces look bigger,
     * and then merge duplicate detections.
     */
    async detect(imageElement) {

        if (!imageElement) {
            throw new Error(
                'Image element is required for face detection.'
            );
        }

        if (!imageElement.complete || !imageElement.naturalWidth) {
            throw new Error(
                'The image is not fully loaded yet.'
            );
        }

        await this.initialize();

        const detections = [];

        this.createTiles(
            imageElement.naturalWidth,
            imageElement.naturalHeight
        ).forEach((tile) => {

            detections.push(
                ...this.detectInTile(imageElement, tile)
            );
        });

        return this.removeWeakSmallFaces(this.mergeDetections(detections))
            .slice(0, APP_CONFIG.faceDetection.maxFaces)
            .map((face, index) => ({ ...face, id: index }));
    }

    /**
     * Single-pass detection (no tiles) on an image or canvas.
     * Used for quick checks, e.g. re-measuring tilt after rotation.
     *
     * Output: faces in source pixels (same shape as detect()).
     */
    async detectSingle(source) {

        await this.initialize();

        return this.detectInTile(source, {
            x: 0,
            y: 0,
            width: source.naturalWidth || source.width,
            height: source.naturalHeight || source.height
        });
    }

    /**
     * Drop likely false positives: low confidence AND
     * much smaller than the largest face in the image.
     */
    removeWeakSmallFaces(faces) {

        const { weakFaceConfidence, weakFaceRelativeSize } =
            APP_CONFIG.faceDetection.tiling;

        const largestSize = Math.max(
            0,
            ...faces.map((face) => face.boundingBox.width)
        );

        return faces.filter(
            (face) =>
                face.confidence >= weakFaceConfidence ||
                face.boundingBox.width >= largestSize * weakFaceRelativeSize
        );
    }

    /**
     * Build overlapping tiles for every grid size.
     * Grid 1 = whole image. Tiles smaller than
     * minimumTileSize are skipped (no benefit, only cost).
     */
    createTiles(imageWidth, imageHeight) {

        const config = APP_CONFIG.faceDetection.tiling;
        const tiles = [];

        config.grids.forEach((grid) => {

            if (grid === 1) {
                tiles.push({ x: 0, y: 0, width: imageWidth, height: imageHeight });
                return;
            }

            const tileWidth = Math.min(
                imageWidth,
                Math.ceil((imageWidth / grid) * (1 + config.overlap))
            );

            const tileHeight = Math.min(
                imageHeight,
                Math.ceil((imageHeight / grid) * (1 + config.overlap))
            );

            if (Math.min(tileWidth, tileHeight) < config.minimumTileSize) {
                return;
            }

            const stepX = (imageWidth - tileWidth) / (grid - 1);
            const stepY = (imageHeight - tileHeight) / (grid - 1);

            for (let row = 0; row < grid; row++) {
                for (let column = 0; column < grid; column++) {

                    tiles.push({
                        x: Math.round(column * stepX),
                        y: Math.round(row * stepY),
                        width: tileWidth,
                        height: tileHeight
                    });
                }
            }
        });

        return tiles;
    }

    /**
     * Run MediaPipe on one tile and convert
     * the result back to original image pixels.
     */
    detectInTile(imageElement, tile) {

        const canvas = document.createElement('canvas');

        canvas.width = tile.width;
        canvas.height = tile.height;

        canvas.getContext('2d').drawImage(
            imageElement,
            tile.x, tile.y, tile.width, tile.height,
            0, 0, tile.width, tile.height
        );

        const result = this.detector.detect(canvas);

        if (!result || !Array.isArray(result.detections)) {
            return [];
        }

        return result.detections
            .filter((detection) => detection.boundingBox)
            .map((detection) => {

                const box = detection.boundingBox;

                return {

                    confidence:
                        detection.categories?.[0]?.score ?? 0,

                    boundingBox: {
                        originX: box.originX + tile.x,
                        originY: box.originY + tile.y,
                        width: box.width,
                        height: box.height
                    },

                    /*
                    | Keypoints are 0-1 relative to the tile.
                    | Convert to original image pixels.
                    */
                    landmarks: (detection.keypoints ?? []).map((point) => ({
                        x: tile.x + (point.x * tile.width),
                        y: tile.y + (point.y * tile.height)
                    }))
                };
            });
    }

    /**
     * Remove duplicates: the same face is often found
     * in several tiles. Keep the highest-confidence one.
     */
    mergeDetections(detections) {

        const threshold =
            APP_CONFIG.faceDetection.tiling.mergeOverlapThreshold;

        const sorted = [...detections].sort(
            (a, b) => b.confidence - a.confidence
        );

        const kept = [];

        sorted.forEach((face) => {

            const isDuplicate = kept.some(
                (keptFace) =>
                    this.getOverlap(keptFace.boundingBox, face.boundingBox) > threshold
            );

            if (!isDuplicate) {
                kept.push(face);
            }
        });

        // Left-to-right, top-to-bottom order for a stable face list.
        return kept.sort(
            (a, b) =>
                (a.boundingBox.originY - b.boundingBox.originY) * 0.25 +
                (a.boundingBox.originX - b.boundingBox.originX)
        );
    }

    /**
     * Overlap = intersection / smaller box area.
     * Unlike IoU, this also catches a small box
     * found inside a bigger box of the same face.
     */
    getOverlap(boxA, boxB) {

        const left = Math.max(boxA.originX, boxB.originX);
        const top = Math.max(boxA.originY, boxB.originY);
        const right = Math.min(boxA.originX + boxA.width, boxB.originX + boxB.width);
        const bottom = Math.min(boxA.originY + boxA.height, boxB.originY + boxB.height);

        const intersection =
            Math.max(0, right - left) * Math.max(0, bottom - top);

        const smallerArea = Math.min(
            boxA.width * boxA.height,
            boxB.width * boxB.height
        );

        return smallerArea > 0 ? intersection / smallerArea : 0;
    }

    /**
     * Close MediaPipe detector.
     */
    close() {

        if (!this.detector) {
            return;
        }

        this.detector.close();

        this.detector = null;
    }
}