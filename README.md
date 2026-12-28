# Priyanshu Verma: portfolio

A one-page portfolio in plain HTML, CSS and JavaScript, with a three.js object that follows the scroll.
There is nothing to install or build.

## Run it locally

```bash
git clone https://github.com/priyanxhu-2061/Portfolio.git
cd Portfolio
python -m http.server 8000
```

Open http://localhost:8000. Opening `index.html` by double-clicking shows the text, but browsers block
the scripts (and the 3D object) without a local server. `npx serve` or the VS Code "Live Server" extension also work.

## Deploy

**GitHub Pages**

1. In the repository, open Settings, then Pages.
2. Under "Build and deployment", choose "Deploy from a branch".
3. Pick the branch that holds the site and the `/ (root)` folder, and save.
4. After about a minute the site is at https://priyanxhu-2061.github.io/Portfolio/

**Vercel**

1. On vercel.com choose "Add New", then "Project", and import this repository.
2. Leave the framework preset on "Other" and the build command empty.
3. Press Deploy. Each later push to the production branch deploys again.

## Change things

| What | Where |
| --- | --- |
| Text, projects, links | `index.html` |
| Colours, fonts, spacing | the variables at the top of `css/style.css` (`--accent` is the only colour) |
| 3D shape and studio lighting | `js/object.js`: `Loop`, `bandGeometry` and `studio` |
| Where the object sits | the `.stage` rules in `css/style.css`; the object moves to each section's `.stage` box |
| Hero photo | replace `assets/me.jpg`, then run `tools/cutout.py` (instructions are inside the file) |
| Contact form | the Formspree address in the form's `action` in `index.html` |

After changing the CSS or JavaScript, raise the `?v=` number in `index.html` (and next to `object.js` in
`js/main.js`) so returning visitors get the new files straight away.

## Author

Priyanshu Verma, [@priyanxhu-2061](https://github.com/priyanxhu-2061)

## Third-party files

three.js (a bundle of the parts used) and Lenis are in `vendor/`; Inter Tight, Instrument Serif and
JetBrains Mono are in `assets/fonts/`. Their licences are beside them.
