# Placewell Service Manager

Service register, challans, vendor job-work and print documents for Placewell Retail, Siliguri.

- `index.html`: the page itself (HTML only). GitHub Pages serves it.
- `css/`: styles. `base.css` (phone and shared), `desktop.css` (960px and wider), `a11y.css` (accessibility)
- `js/`: the app code, one file per area. They are plain scripts loaded in this order from `index.html`, and they share one global scope, so the ORDER matters:
  `config` (settings and version), `catalog` (product/brand lists), `state`, `icons`, `helpers`, `server` (talks to the backend), `demo`, `render` (screens), `tables`, `modals`, `picker`, `forms`, `jobs`, `text-utils`, `challans-vendors`, `support`, `actions`, `settings`, `print`, `session`, `install`, `events` (click handlers), `start`
- `tools/check_layout.py` (reports anything that overflows at 18 screen sizes), `tools/bump_version.py`: `python3 tools/bump_version.py 12.19` sets the version everywhere (config.js, the `?v=` on every file in index.html, the service-worker cache name, the test)
- `backend/Code.gs`: Google Apps Script backend (paste into the Sheet's Apps Script editor)
- `SETUP_GUIDE.md`: step-by-step setup
- `tests/`: simulated-Sheet and browser tests (`npm i jsdom`, then `node gs_test.js` and `node app_test.js`)

**Do not commit access codes.** Codes are set inside Apps Script only and never stored in this repo. The Apps Script `/exec` URL is not secret by itself (every request needs an access code), but keep customer data out of this repo.

## Install on a phone
Open the app link, then Android Chrome: menu > Add to Home screen / Install app. iPhone Safari: Share > Add to Home Screen. The app also shows an Install button with the same steps.

Files: `manifest.webmanifest`, `sw.js` (app shell cache only; never caches data) and `assets/` (logo and icons).
