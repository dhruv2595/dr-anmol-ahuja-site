# Dr. Anmol Ahuja — Laparoscopic & Colorectal Surgeon

Live site: https://dhruv2595.github.io/dr-anmol-ahuja-site/

A static homepage (HTML, CSS and a little JavaScript, no build step) written for patients in plain language.

- `index.html` — the page
- `css/tokens.css` — colour and type tokens
- `css/style.css` — layout and components
- `js/site.js` — header, chips and reveal behaviour
- `assets/` — images

To preview locally, open `index.html` in a browser, or run `python3 -m http.server` in this folder.

Every push to `main` deploys to GitHub Pages through `.github/workflows/deploy.yml`, which runs `npm run build` (it only copies the files into `out/`).

The earlier Next.js version of the site is in the git history before this change.
