# FaceVision – Face Detection & Smart Crop

A browser tool that finds faces in a photo and creates a clean, consistent profile image (avatar, profile, passport, social…).
Everything runs **in the browser**: photos are never uploaded to a server.

> Users can also open the **Features & Guide** tab inside the tool for a short, non-technical overview.
>
> Technologies, dependencies, versions and licenses: see **[TECH_STACK.md](TECH_STACK.md)**.

---

## Features

| Feature | What it does |
|---|---|
| Face detection | MediaPipe BlazeFace + tiled scanning, so small faces in group photos are found too |
| Face selection | Click a face box or the face list; selected face shows confidence |
| Smart auto crop | Places the face with natural padding, keeps the crop inside the image |
| Crop presets | Profile 4:5, Avatar 1:1, Portrait 3:4, Social 4:5, Passport India 35×45 mm, Custom |
| Face position | Center / Upper / High / Passport |
| Straighten face | Measures tilt from the eyes, refines it, rotates the photo once |
| Manual crop | Move / resize / zoom with Cropper.js |
| Export | JPEG, PNG, WEBP with quality setting |
| Batch processing | Up to 50 images, largest face, auto-straighten, results grid, ZIP download |
| Quality checks | Type, size, min dimensions, damaged file, no face, low-resolution warning |
| Public JS API | `processImage(file)` → cropped `File`, ready for a Laravel upload |

---

## Run it

The tool uses ES modules, so it **must be served over HTTP** (opening `index.html` as `file://` shows a warning and does not work).

```
http://localhost/Face-deduction-tool/index.html
```

Any static server works (Apache, Nginx, `php -S`, etc.). No build step.

Tabs can be opened directly: `#single`, `#batch`, `#guide`.

After changing JS/CSS, use **Ctrl+Shift+R** — browsers cache module files.

---

## Project structure

```
Face-deduction-tool/
├── index.html                    Page markup (3 tabs)
├── package.json                  Only for tests ("type": "module"), no dependencies
├── assets/
│   ├── css/style.css
│   └── js/
│       ├── app.js                Entry: state, services, events (mixes in modules)
│       ├── config.js             ALL settings (limits, presets, tiling, alignment…)
│       ├── environment-check.js  Warns when opened via file://
│       │
│       │   Services (no UI, reusable)
│       ├── FaceDetector.js       MediaPipe + tiling + duplicate merge
│       ├── FaceAligner.js        Tilt angle, refine, rotate
│       ├── SmartCropEngine.js    Crop rectangle maths
│       ├── ImageExporter.js      Canvas → Blob (JPEG/PNG/WEBP)
│       ├── FaceCropPipeline.js   Full automatic flow for one image
│       ├── FaceCropApi.js        Public API for other pages
│       │
│       ├── modules/              UI features (mixed into FaceCropApp)
│       │   ├── domElements.js    uploadModule.js     faceDetectionModule.js
│       │   ├── smartCropModule.js manualCropModule.js exportModule.js
│       │   ├── resetModule.js    cropPresetModule.js straightenModule.js
│       │   └── batchModule.js    tabsModule.js
│       │
│       └── utils/                Pure helpers
│           ├── formatHelpers.js  imageValidation.js
│           └── cropUtils.js      zipBuilder.js
├── tests/                        node:test unit tests
└── docs/                         Planning notes
```

### How the UI code is organised

Each file in `modules/` exports an object of methods. `app.js` combines them:

```js
Object.assign(FaceCropApp, UploadModule, FaceDetectionModule, ...);
```

So every method can use `this.state` and `this.elements`. To work on export, open only `modules/exportModule.js`.
Method names must be unique across modules (a duplicate would silently overwrite another).

### Single image flow

```
Upload → validate → Detect Faces (tiled) → select face → [Straighten]
       → Preset / position → Auto Crop → [Manual Crop] → Generate → Download
```

### Batch / API flow (FaceCropPipeline)

```
File → validate → load → detect → largest face → straighten if 2°–45°
     → smart crop (preset) → export → { status, blob, ... }
```

---

## Configuration (`assets/js/config.js`)

| Key | Purpose |
|---|---|
| `upload` | Allowed types, max file size (10 MB), min width/height (200 px) |
| `faceDetection.libraryUrl / wasmUrl / modelUrl` | MediaPipe, **pinned to 1.5.0** – library and wasm versions must match |
| `faceDetection.tiling` | Grids, overlap, merge threshold, false-positive filter (`weakFaceConfidence`, `weakFaceRelativeSize`) |
| `smartCrop.presets` | Add a preset here – it appears in both dropdowns and the API |
| `smartCrop.facePositions` | Face position options |
| `faceAlignment` | Min/max straighten angle, refine passes, tolerance |
| `imageExport` | Default format/quality, max output size |
| `batch.maxFiles` | Images per batch (50) |

Example – add a preset:

```js
idCard: {
    label: 'ID Card (300 × 400)',
    outputWidth: 300, outputHeight: 400,
    horizontalPadding: 0.4, verticalPadding: 0.6,
    faceVerticalPosition: 0.5
}
```

---

## Public API (Laravel-ready)

`assets/js/FaceCropApi.js` – no UI, give a `File`, get a cropped `File`.

```js
// Use the URL where the tool is hosted, e.g. /Face-deduction-tool/assets/js/FaceCropApi.js
import { processImage, getPresets } from '/face-crop/assets/js/FaceCropApi.js';

const result = await processImage(file, {
    preset: 'avatar',          // or { outputWidth, outputHeight, ... }
    format: 'image/jpeg',      // image/jpeg | image/png | image/webp
    quality: 0.9,              // 0..1
    straighten: true
});

// result:
// { status: 'done' | 'no-face' | 'error', message,
//   file, width, height, faceCount, straightenedAngle, isUpscaled }
```

`processImage` **never throws** – check `status` and show `message` (it is user-safe).
The first call downloads the face model, so it needs internet.

### Example: Laravel profile photo upload

Blade (JS in a separate file, as per project rules):

```html
<input type="file" id="profilePhotoInput" accept="image/jpeg,image/png,image/webp">
<script type="module" src="{{ asset('js/profile-photo.js') }}"></script>
```

`public/js/profile-photo.js`:

```js
import { processImage } from '/face-crop/assets/js/FaceCropApi.js';

const input = document.getElementById('profilePhotoInput');

input.addEventListener('change', async () => {

    const result = await processImage(input.files[0], { preset: 'profile' });

    if (result.status !== 'done') {
        alert(result.message);
        return;
    }

    const formData = new FormData();
    formData.append('photo', result.file);

    await fetch('/profile/photo', {
        method: 'POST',
        headers: { 'X-CSRF-TOKEN': document.querySelector('meta[name="csrf-token"]').content },
        body: formData
    });
});
```

Controller – **always validate again on the server**, the browser result can be changed by the user:

```php
$validated = $request->validate([
    'photo' => 'required|image|mimes:jpeg,png,webp|max:2048|dimensions:min_width=200,min_height=200',
]);

$path = $validated['photo']->store('profile-photos', 'public');
```

---

## Tests

Unit tests use Node's built-in runner (Node 20+, nothing to install):

```bash
npm test
```

or

```bash
node --test tests/
```

Covered: crop engine maths, tilt/rotation maths, tiling and duplicate merge, false-positive filter, validation, crop clamp, export file names, ZIP format (incl. CRC-32 check value and UTF-8 names), pipeline presets.

Not covered by unit tests (need a real browser + model): MediaPipe detection, canvas rendering, Cropper.js. Check these manually in the browser after changes.

---

## Dependencies

Full details (browser features, algorithms, licenses, network calls): **[TECH_STACK.md](TECH_STACK.md)**.

| Library | Version | Loaded from |
|---|---|---|
| MediaPipe Tasks Vision | 1.5.0 (pinned) | jsdelivr CDN, lazy-loaded on first detection |
| BlazeFace short-range model | float16/1 | Google storage |
| Cropper.js | 1.6.2 (pinned + SRI hash) | jsdelivr CDN |

No npm packages. ZIP creation is built in (`utils/zipBuilder.js`).

---

## Known limits

- Needs internet the first time (CDN + model).
- Tilt from eye landmarks has about ±1–2° noise; batch also levels natural head tilts.
- Very small faces in large group photos give low-resolution crops (a warning is shown).
- The false-positive filter can drop a weak, much smaller real face in crowded photos (tune `weakFaceRelativeSize`).
- ZIP files use the classic format (< 4 GB, < 65,535 files) – far above the 50-image batch limit.
- Passport preset sets size and framing only; background and official rules must be checked separately.
