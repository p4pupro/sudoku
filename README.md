# Kids Sudoku PWA

A **Progressive Web App** for children (about 3–5+) to learn Sudoku: start on **4×4** grids with hints and gentle teaching, progress through **6×6**, then **9×9** “adult” puzzles. **English** and **Spanish** UI with flag toggle, **offline** support via a service worker, and **sound** (optional).

## Run locally

Use any static server (ES modules require `http(s)`):

```bash
npx serve .
# or: python -m http.server 8080
```

Open `http://localhost:3000` (or your port).

## Deploy on GitHub Pages

1. Push this folder to a repository.
2. **Settings → Pages →** set source to the branch/folder containing `index.html`.
3. If the site is served from a **project URL** (`username.github.io/repo-name/`), either:
   - keep paths relative (already `./`), or
   - add a `<base href="/repo-name/">` in `index.html` and set `start_url` / `scope` in `manifest.json` to match.

After the first online visit, the app caches assets for offline play.

## Project layout

- `index.html` — screens (home, levels, game, settings, win overlay)
- `css/styles.css` — layout, themes, animations, responsive (from ~400px wide)
- `js/app.js` — navigation, game loop, win/progress
- `js/engine.js` — generate/solve/validate puzzles (4/6/9)
- `js/levels.js` — 11 tiers, 3 worlds
- `js/renderer.js` — board & numpad DOM
- `js/dragNumber.js` — drag numbers from the numpad into cells (pointer / touch)
- `js/hints.js` — teaching tiers (candidates, pulse)
- `js/i18n.js` — EN/ES strings
- `js/storage.js` — `localStorage` progress & settings
- `js/audio.js` — Web Audio tones
- `js/confetti.js` — win celebration
- `sw.js` — offline cache
- `manifest.json` — PWA manifest

## License

MIT (or your choice) — personal / educational use.
