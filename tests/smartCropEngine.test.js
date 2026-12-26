import { test } from 'node:test';
import assert from 'node:assert/strict';

import { SmartCropEngine } from '../assets/js/SmartCropEngine.js';


const baseConfig = {
    outputWidth: 400,
    outputHeight: 500,
    horizontalPadding: 0.5,
    verticalPadding: 0.8,
    faceVerticalPosition: 0.5
};

const face = { boundingBox: { originX: 900, originY: 900, width: 200, height: 200 } };
const image = { width: 2000, height: 2000 };


test('crop keeps the target aspect ratio', () => {

    const crop = new SmartCropEngine({ ...baseConfig }).calculate(face, image);

    assert.ok(Math.abs((crop.width / crop.height) - 0.8) < 0.01);
});


test('crop stays inside the image', () => {

    const edgeFace = { boundingBox: { originX: 0, originY: 0, width: 300, height: 300 } };
    const crop = new SmartCropEngine({ ...baseConfig }).calculate(edgeFace, image);

    assert.ok(crop.x >= 0 && crop.y >= 0);
    assert.ok(crop.x + crop.width <= image.width);
    assert.ok(crop.y + crop.height <= image.height);
});


test('face is centered with faceVerticalPosition 0.5', () => {

    const crop = new SmartCropEngine({ ...baseConfig }).calculate(face, image);

    assert.ok(Math.abs((crop.x + crop.width / 2) - 1000) <= 1);
    assert.ok(Math.abs((crop.y + crop.height / 2) - 1000) <= 1);
});


test('lower faceVerticalPosition places the face higher in the crop', () => {

    const center = new SmartCropEngine({ ...baseConfig, faceVerticalPosition: 0.5 }).calculate(face, image);
    const high = new SmartCropEngine({ ...baseConfig, faceVerticalPosition: 0.33 }).calculate(face, image);

    // Face center sits at a smaller fraction of the crop height.
    assert.ok((1000 - high.y) / high.height < (1000 - center.y) / center.height);
});


test('very large face shrinks crop to fit the image', () => {

    const bigFace = { boundingBox: { originX: 100, originY: 100, width: 1800, height: 1800 } };
    const crop = new SmartCropEngine({ ...baseConfig }).calculate(bigFace, image);

    assert.ok(crop.width <= image.width && crop.height <= image.height);
});


test('missing face throws a clear error', () => {

    assert.throws(
        () => new SmartCropEngine({ ...baseConfig }).calculate(null, image),
        /valid face/
    );
});
