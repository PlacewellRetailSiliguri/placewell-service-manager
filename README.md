# Placewell Service Manager

Service register, challans, vendor job-work and print documents for Placewell Retail, Siliguri.

- `index.html`: the app (single file; GitHub Pages serves it)
- `backend/Code.gs`: Google Apps Script backend (paste into the Sheet's Apps Script editor)
- `SETUP_GUIDE.md`: step-by-step setup
- `tests/`: simulated-Sheet and browser tests (`npm i jsdom`, then `node gs_test.js` and `node app_test.js`)

**Do not commit access codes.** Codes are set inside Apps Script only and never stored in this repo. The Apps Script `/exec` URL is not secret by itself (every request needs an access code), but keep customer data out of this repo.

## Install on a phone
Open the app link, then Android Chrome: menu > Add to Home screen / Install app. iPhone Safari: Share > Add to Home Screen. The app also shows an Install button with the same steps.

Files: `manifest.webmanifest`, `sw.js` (app shell cache only; never caches data) and `assets/` (logo and icons).
