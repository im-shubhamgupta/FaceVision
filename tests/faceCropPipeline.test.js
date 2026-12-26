import { test } from 'node:test';
import assert from 'node:assert/strict';

import { FaceCropPipeline } from '../assets/js/FaceCropPipeline.js';
import { APP_CONFIG } from '../assets/js/config.js';


const pipeline = new FaceCropPipeline();


test('preset key resolves to the config preset', () => {

    assert.equal(pipeline.resolvePreset('passportIndia').outputWidth, 413);
});


test('no preset uses the default preset', () => {

    assert.deepEqual(pipeline.resolvePreset(), APP_CONFIG.smartCrop.presets[APP_CONFIG.smartCrop.defaultPreset]);
});


test('unknown or invalid preset returns null', () => {

    assert.equal(pipeline.resolvePreset('doesNotExist'), null);
    assert.equal(pipeline.resolvePreset({ outputWidth: 0, outputHeight: 100 }), null);
});


test('custom preset object fills missing values from the default', () => {

    const preset = pipeline.resolvePreset({ outputWidth: 300, outputHeight: 300 });

    assert.equal(preset.outputWidth, 300);
    assert.ok(preset.horizontalPadding > 0);
});


test('largest face is chosen', () => {

    const faces = [
        { id: 'small', boundingBox: { width: 50, height: 50 } },
        { id: 'big', boundingBox: { width: 200, height: 200 } }
    ];

    assert.equal(pipeline.findLargestFace(faces).id, 'big');
});
