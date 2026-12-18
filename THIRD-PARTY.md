# Third-party software and services

Lantern itself is MIT licensed. It uses the following, each under its own terms:

- **three.js** (`src/public/vendor/three.min.js`), MIT License. Included in this repository.
- **Firebase JavaScript SDK**, Apache License 2.0. Loaded from Google's servers by the page.
- **firebase-admin**, **firebase-functions**, Apache License 2.0 and MIT. Installed when you deploy the Cloud Function.
- **ffmpeg-static**, which downloads an FFmpeg binary licensed under the GPL. It is installed on Google's servers when you deploy the Cloud Function and is not part of this repository.
- **Google Fonts** (Manrope, Spectral, Fraunces, Cormorant Garamond, Cinzel, Josefin Sans, Caveat Brush), SIL Open Font License. Loaded from Google's servers by the page.

Running Lantern means using Firebase and, optionally, Google Drive, Google Apps Script and Slack. Their own terms and prices apply.
