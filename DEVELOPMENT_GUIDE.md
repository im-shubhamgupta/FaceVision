https://fengyuanchen.github.io/cropperjs/api/








# Face Crop Tool - Development Guide

## 1. Project Overview

Face Crop Tool is a browser-based image processing utility designed to detect human faces in uploaded images and automatically generate a properly aligned crop based on configurable dimensions and aspect ratios.

The initial version is designed as a client-side application so images can be processed directly in the user's browser. The architecture should remain reusable for future integration into applications such as Laravel, React, or other web platforms.

## 2. Goals

The project should provide:

- Drag-and-drop image upload.
- Image validation and metadata analysis.
- Human face detection.
- Visual face detection boundaries.
- Smart automatic cropping around a selected face.
- Optional manual crop adjustment.
- Final image preview and download.
- Configurable output dimensions and formats.
- A clean architecture suitable for future application integration.

## 3. Recommended Technology Stack

### Core
- HTML5
- CSS3
- Vanilla JavaScript (ES6+)

### Face Detection
- MediaPipe Face Detector / Face Landmarker

### Image Cropping
- Cropper.js

### Image Processing
- HTML Canvas API
- Blob and File APIs

### Optional Utilities
- EXIF orientation handling utility when required.

## 4. Project Structure

Recommended structure:

```text
face-crop-tool/
│
├── README.md
│
├── docs/
│   ├── DEVELOPMENT_GUIDE.md
│   └── FEATURES.md
│
├── index.html
│
├── assets/
│   ├── css/
│   │   └── style.css
│   │
│   └── js/
│       ├── config.js
│       ├── app.js
│       ├── ImageUploader.js
│       ├── ImageValidator.js
│       ├── ImageAnalyzer.js
│       ├── FaceDetector.js
│       ├── CropEngine.js
│       └── ImageExporter.js
│
└── models/
```

For the first prototype, the project may be delivered as a single HTML page. Even in that case, JavaScript responsibilities should remain logically separated.

## 5. Prerequisites

The development environment should include:

- A modern browser such as Chrome, Edge, Firefox, or Safari.
- A local development server.
- Internet access when dependencies and AI models are loaded from a CDN.
- Node.js is optional unless a build system is introduced.

Recommended local server options:

- VS Code Live Server
- Python HTTP server
- Node.js development server
- Vite, if the project later moves to a modular build setup

## 6. Running the Project

### Option 1: VS Code Live Server

1. Open the project folder in VS Code.
2. Install the Live Server extension if required.
3. Open `index.html`.
4. Start Live Server.

### Option 2: Python

Run:

```bash
python3 -m http.server 8000
```

Open:

```text
http://localhost:8000
```

### Important

Do not rely on opening the HTML file directly using the `file://` protocol. AI models, modules, and browser security restrictions may require the application to run through an HTTP server.

## 7. Development Workflow

The expected workflow is:

```text
Upload Image
     ↓
Validate File
     ↓
Read Image Metadata
     ↓
Correct Image Orientation
     ↓
Load Image Preview
     ↓
Run Face Detection
     ↓
Display Detected Face Boundaries
     ↓
Select Primary Face
     ↓
Calculate Smart Crop Area
     ↓
Show Auto Crop Preview
     ↓
Allow Manual Adjustment
     ↓
Generate Final Image
     ↓
Preview and Download
```

## 8. Application Architecture

The application should use separation of responsibilities.

### ImageUploader

Responsible for:

- Drag-and-drop support.
- File selection.
- Upload event handling.
- Passing the selected file to validation.

### ImageValidator

Responsible for:

- File type validation.
- File size validation.
- Minimum image dimension validation.
- Invalid or corrupted image detection.

### ImageAnalyzer

Responsible for:

- Reading image dimensions.
- Reading file size.
- Reading MIME type.
- Calculating aspect ratio.
- Determining orientation.
- Providing image metadata.

### FaceDetector

Responsible for:

- Loading the MediaPipe model.
- Detecting one or more faces.
- Returning face coordinates.
- Returning confidence information.
- Returning landmarks when available.

### CropEngine

Responsible for:

- Selecting the target face.
- Calculating smart crop boundaries.
- Applying crop padding.
- Maintaining the required aspect ratio.
- Ensuring crop boundaries remain inside the image.

### ImageExporter

Responsible for:

- Generating the final output.
- Creating Canvas output.
- Converting Canvas to Blob.
- Exporting JPEG, PNG, or WEBP.
- Preparing the file for download or API upload.

## 9. Configuration Standards

All configurable values should be centralized.

Example:

```javascript
const APP_CONFIG = {
    upload: {
        maxFileSize: 10 * 1024 * 1024,
        supportedTypes: [
            'image/jpeg',
            'image/png',
            'image/webp'
        ],
        minimumWidth: 200,
        minimumHeight: 200
    },

    crop: {
        outputWidth: 300,
        outputHeight: 300,
        aspectRatio: 1,
        padding: {
            top: 0.7,
            bottom: 0.5,
            horizontal: 0.6
        }
    },

    output: {
        format: 'image/jpeg',
        quality: 0.92
    }
};
```

Configuration values should not be scattered throughout the application.

## 10. Image Validation

The application should validate:

- Allowed MIME type.
- Maximum file size.
- Minimum width.
- Minimum height.
- Image readability.
- Browser support.

Recommended initial formats:

- JPEG
- PNG
- WEBP

Future support may include:

- AVIF
- HEIC

HEIC requires additional consideration because browser support is inconsistent.

## 11. Image Metadata

After a successful upload, display:

- File name.
- File size.
- File type.
- Width.
- Height.
- Resolution.
- Aspect ratio.
- Orientation.

Example:

```text
File Name: profile.jpg
File Size: 2.4 MB
Type: image/jpeg
Resolution: 1920 × 1080
Aspect Ratio: 16:9
Orientation: Landscape
```

## 12. EXIF Orientation Handling

Mobile devices may store image orientation inside EXIF metadata.

The application should ensure:

1. The original image orientation is identified.
2. The preview is displayed correctly.
3. Face detection coordinates match the displayed image.
4. Crop coordinates are generated against the correctly oriented image.

This requirement should be tested using mobile photographs.

## 13. Face Detection Workflow

Face detection should follow:

```text
Image
  ↓
MediaPipe Model
  ↓
Face Detection
  ↓
Face Bounding Box
  ↓
Confidence Score
  ↓
Optional Facial Landmarks
```

The application should support:

- Single face detection.
- Multiple face detection.
- No-face detection.
- Selection of a primary face.

## 14. Face Detection Visualization

Detected faces should be displayed using a visual overlay.

Recommended overlay details:

- Dotted or dashed border.
- Face number.
- Confidence percentage when available.
- Clear indication of the selected primary face.

Example:

```text
Face 1
Confidence: 98%
```

The detection overlay should not modify the original image.

## 15. Smart Crop Algorithm

The crop engine should not crop only the exact face bounding box.

Instead:

```text
Face Bounding Box
      ↓
Calculate Face Center
      ↓
Apply Configurable Padding
      ↓
Apply Required Aspect Ratio
      ↓
Keep Crop Inside Image Boundaries
      ↓
Generate Final Crop Area
```

The algorithm should provide enough space around the face for:

- Forehead.
- Hair.
- Chin.
- Face edges.
- Optional shoulders.

Padding values should remain configurable.

## 16. Multiple Face Handling

When multiple faces are detected:

1. Display all detection boxes.
2. Allow the user to select the primary face.
3. Use the selected face for auto-cropping.

Possible future automatic selection rules:

- Highest confidence.
- Largest face.
- Face closest to image center.

The first version should prioritize user selection when ambiguity exists.

## 17. No Face Detected

The application should not fail if no face is detected.

The user should receive a clear message and options such as:

- Try another image.
- Retry detection.
- Continue with manual cropping.

## 18. Manual Crop

After automatic crop calculation, users should be able to adjust the crop.

Supported actions should include:

- Move crop area.
- Resize crop area.
- Zoom image.
- Reset crop.
- Maintain configured aspect ratio.

Cropper.js is recommended for this interaction.

## 19. Output Generation

The final output should be generated using:

```text
Crop Area
   ↓
Canvas
   ↓
Blob
   ↓
Output File
```

Supported output formats should initially include:

- JPEG
- PNG
- WEBP

The output dimensions should be configurable independently from the original image dimensions.

## 20. Download and Integration Output

The application should support two output paths.

### User Download

```text
Final Image
    ↓
Blob
    ↓
Download
```

### Application Integration

```text
Final Image
    ↓
Blob / File Object
    ↓
FormData
    ↓
Application API
    ↓
Server Storage
```

This approach will make future Laravel integration straightforward.

## 21. Application States

The user interface should have clear processing states:

- Idle.
- Image selected.
- Validating.
- Reading metadata.
- Loading AI model.
- Detecting face.
- Face detected.
- Preparing crop.
- Manual adjustment.
- Generating output.
- Completed.
- Error.

Buttons should be disabled while incompatible processing is running.

## 22. Error Handling Standards

Errors should be specific and understandable.

Examples:

- Unsupported image format.
- Image file exceeds the maximum allowed size.
- Image dimensions are too small.
- Unable to read the selected image.
- No face detected.
- Face detection failed.
- Crop generation failed.
- Output generation failed.

Avoid generic messages such as:

```text
Something went wrong.
```

unless additional technical details are also logged for developers.

## 23. Developer Coding Standards

Recommended JavaScript standards:

- Use ES6+ syntax.
- Use meaningful variable names.
- Keep functions focused on one responsibility.
- Avoid large functions.
- Centralize configuration.
- Avoid duplicated logic.
- Use comments only where they add meaningful context.
- Prefer reusable utility functions.
- Separate UI logic from image processing logic where possible.
- Handle asynchronous operations using `async/await`.
- Use consistent error handling.
- Avoid unnecessary global variables.

Example:

```javascript
async function processUploadedImage(file) {
    validateImage(file);

    const metadata = await analyzeImage(file);
    const image = await loadImage(file);
    const faces = await detectFaces(image);

    return {
        metadata,
        image,
        faces
    };
}
```

## 24. Performance Standards

The application should:

- Load the AI model once.
- Avoid loading duplicate models.
- Release object URLs when no longer needed.
- Avoid unnecessary Canvas redraws.
- Scale large images only when required for detection.
- Keep the original image available for final output quality.
- Provide loading feedback during processing.

Recommended strategy:

```text
Large Original Image
        ↓
Temporary Optimized Detection Image
        ↓
Face Coordinates
        ↓
Map Coordinates to Original Image
        ↓
High Quality Final Crop
```

This can significantly improve performance while preserving output quality.

## 25. Privacy and Security

The initial implementation should process images locally whenever possible.

Recommended principle:

```text
User Image
    ↓
Browser Processing
    ↓
Face Detection
    ↓
Cropping
```

The image should not be uploaded to a server unless application integration explicitly requires it.

Future server uploads should include:

- HTTPS.
- File validation.
- File size limits.
- MIME validation.
- Storage access control.
- Secure file naming.

## 26. Browser Compatibility

The application should be tested on:

- Google Chrome.
- Microsoft Edge.
- Mozilla Firefox.
- Safari where supported.

Important features to test:

- Drag and drop.
- File APIs.
- Canvas.
- Blob generation.
- AI model loading.
- Manual crop interactions.

## 27. Testing Checklist

Before release, test:

### Upload
- JPEG upload.
- PNG upload.
- WEBP upload.
- Invalid file.
- Oversized file.

### Image Types
- Portrait image.
- Landscape image.
- Square image.
- High-resolution image.
- Mobile image with EXIF orientation.

### Face Detection
- One face.
- Multiple faces.
- No face.
- Small face.
- Large face.
- Face near image edge.

### Cropping
- Square crop.
- Portrait crop.
- Face near image edge.
- Manual adjustment.
- Reset crop.

### Output
- JPEG output.
- PNG output.
- WEBP output.
- Correct dimensions.
- Download functionality.

## 28. Future Integration with Laravel

Recommended future integration:

```text
User Upload
    ↓
Face Crop Tool
    ↓
Face Detection
    ↓
Auto Crop
    ↓
Final File Object
    ↓
Laravel API
    ↓
Validation
    ↓
Storage
    ↓
Database Record
```

The frontend component should eventually expose a reusable result such as:

```javascript
{
    file,
    blob,
    metadata,
    selectedFace,
    cropCoordinates
}
```

This will make integration easier across multiple upload modules.

## 29. Future Improvements

Potential future features:

- Eye alignment.
- Automatic image rotation.
- Face centering.
- Passport photo presets.
- Batch image processing.
- Server-side processing.
- API-based face processing.
- React component.
- Laravel package/component.
- Object detection.
- Document detection.
- Product-focused smart cropping.

## 30. Development Phases

### Phase 1: Foundation
- Project setup.
- UI structure.
- Configuration.
- Upload handling.

### Phase 2: Image Processing
- Validation.
- Metadata.
- Image preview.
- EXIF handling.

### Phase 3: Face Detection
- MediaPipe integration.
- Face detection.
- Detection overlay.
- Multiple face selection.

### Phase 4: Smart Crop
- Crop calculation.
- Configurable padding.
- Aspect ratio handling.

### Phase 5: Manual Crop
- Cropper.js integration.
- Move.
- Resize.
- Zoom.
- Reset.

### Phase 6: Output
- Final preview.
- Output format.
- Download.

### Phase 7: Integration Readiness
- Return File and Blob objects.
- Prepare reusable component APIs.
- Laravel integration support.

## 31. Recommended Initial Scope

The first production-ready version should include:

- Drag-and-drop upload.
- JPEG, PNG, and WEBP support.
- Image metadata.
- Face detection.
- Detection boundary preview.
- Multiple face support.
- Primary face selection.
- Smart auto crop.
- Manual crop adjustment.
- Output preview.
- JPEG, PNG, and WEBP download.

This scope provides a strong foundation while keeping the first version manageable and maintainable.
