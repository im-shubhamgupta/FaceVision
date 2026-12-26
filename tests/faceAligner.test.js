import { test } from 'node:test';
import assert from 'node:assert/strict';

import { FaceAligner } from '../assets/js/FaceAligner.js';


const aligner = new FaceAligner({ minimumAngle: 2, maximumAngle: 45, refinePasses: 3, refineTolerance: 0.5 });

const faceWithEyes = (eyeA, eyeB) => ({ landmarks: [eyeA, eyeB] });


test('level eyes give 0 degrees', () => {

    assert.equal(aligner.getTiltAngle(faceWithEyes({ x: 0, y: 10 }, { x: 100, y: 10 })), 0);
});


test('tilt angle is measured in degrees', () => {

    const angle = aligner.getTiltAngle(faceWithEyes({ x: 0, y: 0 }, { x: 100, y: 100 }));

    assert.ok(Math.abs(angle - 45) < 0.001);
});


test('eye order does not change the angle', () => {

    const a = aligner.getTiltAngle(faceWithEyes({ x: 0, y: 0 }, { x: 100, y: 20 }));
    const b = aligner.getTiltAngle(faceWithEyes({ x: 100, y: 20 }, { x: 0, y: 0 }));

    assert.ok(Math.abs(a - b) < 0.001);
});


test('eye order does not change a negative tilt either', () => {

    // Reversed order gives atan2 > 90 degrees and must be folded back.
    const a = aligner.getTiltAngle(faceWithEyes({ x: 0, y: 20 }, { x: 100, y: 0 }));
    const b = aligner.getTiltAngle(faceWithEyes({ x: 100, y: 0 }, { x: 0, y: 20 }));

    assert.ok(a < 0);
    assert.ok(Math.abs(a - b) < 0.001);
});


test('missing landmarks return null', () => {

    assert.equal(aligner.getTiltAngle({ landmarks: [] }), null);
    assert.equal(aligner.getTiltAngle(null), null);
});


test('needsStraighten respects minimum and maximum angle', () => {

    assert.equal(aligner.needsStraighten(1), false);
    assert.equal(aligner.needsStraighten(10), true);
    assert.equal(aligner.needsStraighten(-10), true);
    assert.equal(aligner.needsStraighten(60), false);
    assert.equal(aligner.needsStraighten(null), false);
});


test('image center maps to rotated image center', () => {

    const point = aligner.mapPoint({ x: 50, y: 100 }, 30, 100, 200, 300, 400);

    assert.ok(Math.abs(point.x - 150) < 0.001);
    assert.ok(Math.abs(point.y - 200) < 0.001);
});


test('mapPoint keeps distance from center (pure rotation)', () => {

    const point = aligner.mapPoint({ x: 100, y: 50 }, 20, 100, 100, 100, 100);

    assert.ok(Math.abs(Math.hypot(point.x - 50, point.y - 50) - 50) < 0.001);
});


test('findNearestFace picks the closest face', () => {

    const faces = [
        { id: 1, boundingBox: { originX: 0, originY: 0, width: 10, height: 10 } },
        { id: 2, boundingBox: { originX: 100, originY: 100, width: 10, height: 10 } }
    ];

    assert.equal(aligner.findNearestFace(faces, { x: 98, y: 102 }).id, 2);
    assert.equal(aligner.findNearestFace([], { x: 0, y: 0 }), null);
});
