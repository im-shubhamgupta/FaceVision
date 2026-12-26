import { test } from 'node:test';
import assert from 'node:assert/strict';

import { validateImageFile, validateImageSize } from '../assets/js/utils/imageValidation.js';
import { clampCropInsideImage } from '../assets/js/utils/cropUtils.js';
import { FormatHelpers } from '../assets/js/utils/formatHelpers.js';
import { ImageExporter } from '../assets/js/ImageExporter.js';


test('validateImageFile accepts a normal JPEG', () => {

    assert.equal(validateImageFile({ type: 'image/jpeg', size: 1024 }).valid, true);
});


test('validateImageFile rejects missing, wrong type and too big files', () => {

    assert.equal(validateImageFile(null).valid, false);
    assert.equal(validateImageFile({ type: 'image/gif', size: 10 }).valid, false);
    assert.equal(validateImageFile({ type: 'image/png', size: 50 * 1024 * 1024 }).valid, false);
});


test('validateImageSize enforces the minimum', () => {

    assert.equal(validateImageSize(200, 200).valid, true);
    assert.equal(validateImageSize(199, 500).valid, false);
});


test('clampCropInsideImage fixes 1px rounding overflow', () => {

    const crop = clampCropInsideImage({ x: 0.6, y: 0, width: 1999.6, height: 100 }, 2000, 2000);

    assert.ok(crop.x + crop.width <= 2000);
});


test('clampCropInsideImage never returns zero or negative size', () => {

    const crop = clampCropInsideImage({ x: 5000, y: -20, width: 0, height: -5 }, 100, 100);

    assert.ok(crop.width >= 1 && crop.height >= 1);
    assert.ok(crop.x <= 99 && crop.y >= 0);
});


test('formatFileSize and aspect ratio helpers', () => {

    assert.equal(FormatHelpers.formatFileSize(1024), '1.00 KB');
    assert.equal(FormatHelpers.calculateAspectRatio(1920, 1080), '16:9');
    assert.equal(FormatHelpers.getOrientation(100, 100), 'Square');
});


test('export file name keeps the original name with new extension', () => {

    const exporter = new ImageExporter();

    assert.equal(exporter.createFileName('my.photo.jpeg', 'image/png'), 'my.photo-cropped.png');
    assert.equal(exporter.createFileName('', 'image/webp'), 'face-crop-cropped.webp');
});


test('exporter rejects a crop outside the image', () => {

    const exporter = new ImageExporter();

    assert.throws(() => exporter.validateCrop({ x: 10, y: 0, width: 100, height: 50 }, 100, 100), /width/);
});
