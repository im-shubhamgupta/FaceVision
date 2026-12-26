# FaceVision – Technology & Dependencies

What the tool is built with, what it depends on, and what it does **not** need.

---

## 1. Summary

| Area | Used |
|---|---|
| Language | Plain JavaScript (ES2020+, ES modules), HTML5, CSS3 |
| Framework | None (no React / Vue / jQuery) |
| Build tool | None (no Webpack / Vite / npm install) |
| Face detection | Google MediaPipe Tasks Vision (WebAssembly) + BlazeFace model |
| Manual crop | Cropper.js |
| Image processing | Browser Canvas 2D API |
| ZIP download | Own code (`utils/zipBuilder.js`), no library |
| Backend | None – everything runs in the browser |
| Server needed | Any static web server (Apache now) |
| Tests | Node.js 20 built-in test runner (`node:test`) |

---

## 2. Third-party dependencies (runtime)

Only **3 external things**, all loaded from a CDN with a **fixed version**:

| Dependency | Version | Used for | Loaded from | Size (approx.) | License |
|---|---|---|---|---|---|
| MediaPipe Tasks Vision (JS) | **1.5.0** | Face detector API (`FaceDetector`, `FilesetResolver`) | `cdn.jsdelivr.net` | 0.16 MB | Apache-2.0 |
| MediaPipe WASM runtime | **1.5.0** | Runs the AI model fast in the browser | `cdn.jsdelivr.net` | 13.5 MB | Apache-2.0 |
| BlazeFace short-range model | `float16/1` | The trained face detection model (finds faces + 6 points: eyes, nose, mouth, ears) | `storage.googleapis.com` | 0.22 MB | Apache-2.0 |
| Cropper.js (JS + CSS) | **1.6.2** | Manual crop: move / resize / zoom box | `cdn.jsdelivr.net` | 0.04 MB | MIT |

**Notes**

- MediaPipe is **lazy-loaded**: it downloads only when the user clicks *Detect Faces* (or runs batch / API). Upload works even if the CDN is down.
- Versions are **pinned** (no `@latest`), so a new release cannot break the tool. Library and WASM versions must always match (`config.js`).
- Cropper.js has an **SRI integrity hash** in `index.html`: the browser rejects the file if the CDN copy is changed.
- After the first load the browser caches these files.
- All URLs are in `assets/js/config.js` (MediaPipe, model) and `index.html` (Cropper.js).

**npm packages: none.** `package.json` exists only to tell Node the files are ES modules for tests.

---

## 3. Browser features used (built in, nothing to install)

| Browser feature | Where | Why |
|---|---|---|
| ES modules + dynamic `import()` | All JS, `FaceDetector.js` | Split code into files; load MediaPipe only when needed |
| WebAssembly | MediaPipe | Fast AI model in the browser |
| Canvas 2D (`drawImage`, `rotate`, `toBlob`) | `ImageExporter.js`, `FaceAligner.js`, `FaceDetector.js` | Crop, resize, rotate, cut tiles, create JPEG/PNG/WEBP |
| `URL.createObjectURL` / `revokeObjectURL` | Upload, export, batch | Show images without uploading; free memory after use |
| `HTMLImageElement.decode()` | Pipeline, straighten | Wait until an image is fully loaded |
| Drag & drop (`dataTransfer`) | Upload | Drop a photo on the page |
| `Blob`, `File`, `ArrayBuffer`, `DataView`, `Uint8Array`, `TextEncoder` | `zipBuilder.js`, API | Build ZIP files, return a `File` for FormData |
| `history.replaceState` | `tabsModule.js` | Remember the open tab in the URL (`#batch`) |
| CSS Grid, Flexbox, `aspect-ratio`, media queries | `style.css` | Layout and mobile support |
| ARIA roles (`tablist`, `tab`, `tabpanel`) | `index.html` | Accessible tabs (keyboard + screen reader) |

---

## 4. Algorithms written in this project (no library)

| What | File | How |
|---|---|---|
| Tiled detection for group photos | `FaceDetector.js` | Scan whole image + 2×2, 3×3, 4×4, 6×6 overlapping tiles, map back to image |
| Duplicate merge | `FaceDetector.js` | Keep highest confidence when boxes overlap (intersection ÷ smaller box) |
| False-positive filter | `FaceDetector.js` | Drop faces that are both low-confidence and much smaller than the largest |
| Smart crop | `SmartCropEngine.js` | Face center + padding + aspect ratio + keep inside image |
| Tilt + straighten | `FaceAligner.js` | Eye-line angle, refine on rotated face region (up to 3 passes), rotate once |
| ZIP writer | `utils/zipBuilder.js` | Standard ZIP (stored), CRC-32, UTF-8 file names |

---

## 5. Development & testing

| Tool | Version | Used for |
|---|---|---|
| Node.js | 20 (tested on 20.20.0) | Running unit tests only (`npm test`) |
| `node:test` + `node:assert` | built into Node | 38 unit tests in `tests/` |
| Apache | current server | Serves the files at `http://localhost/Face-deduction-tool/` |

Not needed: Composer, PHP, database, npm install, bundler, transpiler.

---

## 6. Runtime requirements

| Requirement | Detail |
|---|---|
| Served over HTTP(S) | ES modules do not run from `file://` (the page shows a warning) |
| Internet (first use) | To download MediaPipe, WASM and the model |
| Modern browser | Needs ES modules, WebAssembly, Canvas `toBlob`. Tested in Chromium (Chrome / Edge engine). Not yet tested in Firefox / Safari. |
| Device | Detection runs on the user's CPU; ~1–2 s per photo on a normal laptop |

---

## 7. Network calls at runtime

| Request | When | Personal data sent? |
|---|---|---|
| MediaPipe JS + WASM (jsdelivr) | First detection | No |
| BlazeFace model (Google storage) | First detection | No |
| Cropper.js (jsdelivr) | Page load | No |

**Photos are never sent anywhere.** All processing happens in the browser.

---

## 8. Project size

| Item | Count |
|---|---|
| JavaScript files | 24 (not counting the old, unused `bkp_app.js`) |
| Lines of JavaScript | ~6,650 |
| Unit test files | 6 (38 tests) |

---

See also: [README.md](README.md) for setup, structure, API and Laravel integration.
