import { test } from 'node:test';
import assert from 'node:assert/strict';

import { FaceDetectionService } from '../assets/js/FaceDetector.js';


const service = new FaceDetectionService();

const face = (x, y, size, confidence) => ({
    confidence,
    boundingBox: { originX: x, originY: y, width: size, height: size },
    landmarks: []
});


test('grid 1 tile covers the whole image', () => {

    const tiles = service.createTiles(1000, 800);

    assert.deepEqual(tiles[0], { x: 0, y: 0, width: 1000, height: 800 });
});


test('all tiles stay inside the image', () => {

    service.createTiles(1920, 1248).forEach((tile) => {

        assert.ok(tile.x >= 0 && tile.y >= 0);
        assert.ok(tile.x + tile.width <= 1920);
        assert.ok(tile.y + tile.height <= 1248);
    });
});


test('small images skip tiny tiles', () => {

    // 300px image: only grid 1 is big enough (min tile size 200).
    assert.equal(service.createTiles(300, 300).length, 1);
});


test('overlap uses the smaller box', () => {

    const big = face(0, 0, 100, 0.9).boundingBox;
    const insideSmall = face(10, 10, 20, 0.9).boundingBox;
    const apart = face(500, 500, 20, 0.9).boundingBox;

    assert.equal(service.getOverlap(big, insideSmall), 1);
    assert.equal(service.getOverlap(big, apart), 0);
});


test('duplicate detections are merged, highest confidence kept', () => {

    const merged = service.mergeDetections([
        face(100, 100, 50, 0.7),
        face(102, 101, 50, 0.95),
        face(400, 100, 50, 0.8)
    ]);

    assert.equal(merged.length, 2);
    assert.ok(merged.some((item) => item.confidence === 0.95));
    assert.ok(!merged.some((item) => item.confidence === 0.7));
});


test('weak AND small faces are removed, others kept', () => {

    const kept = service.removeWeakSmallFaces([
        face(0, 0, 400, 0.96),
        face(500, 0, 60, 0.55),
        face(700, 0, 60, 0.9),
        face(900, 0, 300, 0.55)
    ]);

    assert.deepEqual(kept.map((item) => item.boundingBox.width), [400, 60, 300]);
});
