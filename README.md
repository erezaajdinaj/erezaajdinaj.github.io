# Erëza Ajdinaj — Portfolio

A static, framework-free portfolio (HTML + CSS + vanilla JavaScript). No build step, no dependencies, no server code, no tracking.

## What is inside
- `index.html` — all sections (hero, 5 project case studies with interactive demos, skills, about, experience, contact)
- `css/styles.css` — design tokens and all styles (dark purple theme, responsive, `prefers-reduced-motion` aware)
- `js/data.js` — data used by the demos, extracted from the real repositories (benchmark CSVs, solver outputs, parsed SQL migrations, steganography images embedded as data URIs)
- `js/hpsa.js` — JavaScript port of the repository's simulated-annealing HP-folding solver (used for the live demos)
- `js/pyrandom.js` — re-implementation of CPython's `random.seed(int)` + `random.shuffle` so the steganography demo uses the exact pixel order of the Python code
- `js/lattice.js, protein.js, tcp.js, stego.js, flight.js, volley.js, main.js` — one file per demo
- `assets/fonts` — self-hosted fonts (Space Grotesk, Inter, JetBrains Mono; all SIL OFL)
- `assets/img`, `assets/data` — images and JSON copies of the data

## Run locally
Open `index.html` in a browser (works from `file://`), or serve the folder:

```bash
python3 -m http.server 8000     # then open http://localhost:8000
```

## Production build
There is none: the folder is the production build. Optional: minify CSS/JS with any tool you like.

## Deploy (only when you decide to)
- **GitHub Pages:** push this folder to a repo (e.g. `erezaajdinaj.github.io`), Settings → Pages → deploy from branch `main`, root.
- **Netlify / Vercel / Cloudflare Pages:** drag-and-drop the folder, or connect the repo; build command empty, publish directory `/`.

## Privacy choices
No phone number, home location, CV file (the CV contains the phone number) or photo is included. No private source code, keys or credentials are included; demos only use material from public repositories.

## Updating content
- Text: edit `index.html`.
- Benchmark data: regenerate `js/data.js` from the CSV files in the protein repository.
- Contact links: search for `mailto:` and the GitHub / LinkedIn URLs in `index.html`.
