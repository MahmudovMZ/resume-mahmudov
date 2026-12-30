# Resume site

Static site for GitHub Pages: https://mahmudovmz.github.io/resume-mahmudov/

One page about my work and a résumé, in English (root) and Russian (`ru/`). No backend.

## Change the content

1. Edit `templates/index.html` and `templates/cv.html`. Each text sits next to its translation: `{{t "English" "Русский"}}`. Texts that appear after a click are in `src/`: `tr('English', 'Русский')`.
2. Run `npm ci` once, then `go run .`, and commit the generated files too, because GitHub Pages serves them as is.
3. If the résumé changed, run `go run . -pdf`: it prints both PDFs with Chrome. Set `CHROME` if the browser is not `google-chrome`.

`go run .` renders `templates/` and bundles `src/` with GSAP into `assets/site.js`. `assets/site.css` and `assets/cv.css` are written by hand.

## Pull requests

`.github/workflows/pulls.yml` runs `go run . -update` every day. It asks GitHub for my pull requests to other people's repositories, saves them to `data/pulls.json` and renders the pages: counters, statuses, the list and the résumé. If something changed, it commits to `main` and publishes the site. It can also be started by hand in the Actions tab.

A new pull request gets into the list with its GitHub title. To give it a card, add it to `featured` in `pulls.go`, a card to `templates/index.html` and a branch to `src/opensource.js`. Drafts and pull requests closed without merging are not shown.

## How it behaves

- The site root opens in the language of the device, `ru/` always opens in Russian. A choice made with the switch is remembered. The colour theme works the same way.
- Letters from the contact form go through Formspree. The form address is in `templates/index.html`.
- `portfolio.html` and `about.html` only lead old links to the right section of the home page.

Font: Geologica, licence in `assets/fonts/`.
