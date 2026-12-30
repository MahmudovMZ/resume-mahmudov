# Resume site

Static site for GitHub Pages: https://mahmudovmz.github.io/resume-mahmudov/

One page about my work and a résumé, in English (root) and Russian (`ru/`). No backend.

## Change the content

1. Edit `templates/index.html` and `templates/cv.html`. Each text sits next to its translation: `{{t "English" "Русский"}}`. Texts that appear after a click are in `src/`: `tr('English', 'Русский')`.
2. Run `npm ci` once, then `go run .`, and commit the generated files too, because GitHub Pages serves them as is.
3. If the résumé changed, open `cv.html` and `ru/cv.html` in Chrome, print each to PDF (A4, no headers and footers) and replace the files in `assets/`.

`go run .` renders `templates/` and bundles `src/` with GSAP into `assets/site.js`. `assets/site.css` and `assets/cv.css` are written by hand.

## How it behaves

- The site root opens in the language of the device, `ru/` always opens in Russian. A choice made with the switch is remembered. The colour theme works the same way.
- Letters from the contact form go through Formspree. The form address is in `templates/index.html`.
- `portfolio.html` and `about.html` only lead old links to the right section of the home page.

Font: Geologica, licence in `assets/fonts/`.
