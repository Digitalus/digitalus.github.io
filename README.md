# digitalus.github.io

The personal site of **Digitalus Maximus** — a portfolio, a blog, and a small
arcade — published at [digitalus.github.io](https://digitalus.github.io).

It is a place to show the web apps and games I build, write down what I learn
along the way, and keep a home for the tools I reach for every day. Everything
here is hand-written HTML, CSS, and vanilla JavaScript on top of Jekyll: no
front-end framework, no build step required to read the site, and no tracking.

## What's on the site

| Section | What you'll find |
|---|---|
| **Home** | Short intro, the six newest posts, project cards, an about section, and a contact form |
| **Blog** | Notes on CSS, JavaScript, Git, performance, tooling, and learning in public |
| **Projects** | Calculator, Frogger, Snake, and a few client-side builds, each with a screenshot and the tech involved |
| **Apps** | Three playable standalone tools at `/apps/calc/`, `/apps/frogger/`, and `/apps/snake/` |
| **404** | A themed not-found page that matches the rest of the site |

### The apps

- **Desk Calculator** — keyboard-first, 12-digit display, Unicode operators, exponential notation on overflow.
- **Frogger** — canvas arcade game with neon styling, synthesized Web Audio sound, difficulty levels, and saved best score.
- **Snake** — canvas game where the snake wraps at the edges and speeds up every five foods, with the same controls and audio approach.

Both games support arrow keys or WASD, an on-screen pad, and swipe input on the board.

## Tech stack

- **Jekyll 3.10** via the `github-pages` gem, built and served by GitHub Pages
- **Tailwind CSS v4** compiled with the Tailwind CLI (`css/tailwind.input.css` → `css/tailwind.css`)
- **Hand-written CSS** for theme variables, the animated background lines, and prose styling
- **Vanilla JavaScript** for the theme toggle, mobile menu, and the three apps
- **Web Audio API** and **HTML5 Canvas** in the games — no audio or image assets for gameplay
- **Terser** and **clean-css** for minifying app scripts and styles

Colors are driven by CSS custom properties: `:root` holds the light theme,
`[data-theme="dark"]` the dark one, and the Tailwind theme maps those variables
to color names. The chosen theme is stored in `localStorage` and applied before
first paint so there is no flash.

## Project layout

```
_config.yml            Site metadata, permalink style, build exclusions
index.html             Homepage
blog.html              Blog listing (/blog/)
404.html               Themed not-found page
_layouts/              default and post layouts
_includes/             Header, footer, post card
_data/projects.yml     Project cards shown on the homepage
_posts/                Blog posts, YYYY-MM-DD-title.md
css/                   Tailwind input and compiled output
src/css/styles.css     Readable source for the minified css/styles.css
js/scripts.js          Theme toggle, mobile menu, contact form handler
apps/                  Standalone calculator and games (own HTML/CSS/JS)
src/apps/*/            Readable sources for the minified app scripts and styles
images/                WebP screenshots and favicons
sitemap.xml            Liquid-generated sitemap (apps are listed manually)
```

## Running it locally

Requires Ruby 3.3 with Bundler and Node.js 18+ (npm). On Windows, the MSYS2
devkit is needed once so native gems can compile (`ridk install 3`).

```bash
bundle install          # first time only
bundle exec jekyll serve
```

The site is then at <http://localhost:4000> and rebuilds as you edit.

Front-end assets are committed, so a fresh clone renders without Node. If you
change Tailwind classes, though, the compiled CSS has to be regenerated:

```bash
npm install             # first time only
npm run build:css       # compile css/tailwind.css
npm run build:js        # minify src/apps/*/script.js
npm run build:css:min   # minify src CSS into css/styles.css and apps/*/style.css
npm run build           # all of the above
npm run watch:css       # rebuild Tailwind while you edit
```

GitHub Pages does not run npm, so compiled files must be committed along with
the source changes. App logic lives in `src/apps/<name>/script.js` and is
minified into `apps/<name>/script.js` by `npm run build:js` — never hand-edit
the minified output.

`_config.yml` is read only at startup, so restart Jekyll after changing it.

## Adding content

- **A post** — add `_posts/YYYY-MM-DD-title.md` with `layout: post`, `title`, `date`, `description`, and `tags`. Quote titles that contain a colon. Future dates are skipped by Jekyll.
- **A project card** — add an entry to `_data/projects.yml` and drop a small WebP screenshot in `images/`.
- **A new app** — create `apps/<name>/` with its own `index.html` and stylesheet, keep the script source in `src/apps/<name>/script.js`, and add it to the build scripts, the sitemap, and the project cards.

## Deployment

Pushing to `main` publishes the site through GitHub Pages. There is no CI
pipeline: the Jekyll build, the compiled Tailwind CSS, and the minified app
assets all ship from the repository as committed.

## Contact

The contact section lives on the homepage at `/#contact`. The form is wired to a
Cloudflare Worker endpoint that is configured per-deployment; if no endpoint is
set, the page falls back to a direct email link.

## License

Copyright © 2025–2026 Digitalus Maximus. All rights reserved. See [LICENSE](LICENSE)
for the full terms. Viewing the published site is permitted; copying or reusing
the code, posts, images, or designs is not.
