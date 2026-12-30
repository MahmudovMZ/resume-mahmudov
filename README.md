# Resume site

Static site for GitHub Pages: https://mahmudovmz.github.io/resume-mahmudov/

Four pages in English (root) and Russian (`ru/`). No backend.

## Change the content

1. Edit `templates/`. Each text sits next to its translation: `{{t "English" "Русский"}}`.
2. Run `npm ci` once, then `go run .`, and commit the generated HTML too, because GitHub Pages serves it as is.
3. If the CV changed, open `cv.html` and `ru/cv.html` in Chrome, print each to PDF (A4, no headers and footers) and replace the files in `assets/`.

## What runs in the browser

`assets/main.js` handles the theme, copying the email, the clock and the login route. It also asks the GitHub API whether the pull requests marked "In review" have been merged. Without JavaScript the pages still show all the content.

The home page is being redesigned: it uses `templates/base.html`, `assets/site.css` and `src/`, which `go run .` bundles into `assets/site.js` with GSAP.

Fonts: Golos Text and Sofia Sans Condensed, licences in `assets/fonts/`.
