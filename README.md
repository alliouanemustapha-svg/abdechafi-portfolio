# Abdechafi Benidal — Portfolio

A one-page portfolio with a dedicated presentation page for each project.
It's plain HTML, CSS and JavaScript (ES modules), with no build step and no framework.

## Art direction: "Made in the Red City"

| | |
|---|---|
| **Canvas** | Ink black `#0d0c0b`, so the work glows the way it does on screens and billboards. The About section switches to warm paper `#efe9df` |
| **Accent** | Marrakech red `#e2462c`. It's the colour of the city and runs through the KACM, Fasgo and Menara Mall work |
| **Type** | *Inter Tight* (voice, tight and confident) · *Instrument Serif italic* (emotion, echoing the script/serif mix in the KACM and Menara Mall work) · *Reem Kufi* (Arabic, nodding to the bilingual lettering in Thabat Alhijaz and Fasgo) |
| **Motion** | Preloader count, a 3D card stack that follows the mouse in the hero, word-by-word text reveals, image wipes, a circular hover wipe on project cards, 3D tilt on the service cards, coloured curtain transitions into each project page, magnetic buttons and a custom cursor |

## Run it locally

```powershell
node serve.mjs
```

Then open http://localhost:5173. Any static server works too, for example `npx serve`.

## Edit content

* **Projects** live in `js/projects.js`, in display order. Each project has a title, client, year, discipline, intro text, a cover, a hover image and a gallery. The Work grid, the filters, the hero stack and the project pages are all built from this file.
* **Services, About and Contact** text is in `index.html`. The service cards are in `js/main.js` under `services`.
* **Colours and fonts** are the CSS variables at the top of `css/style.css`.

## Images

The images load directly from Behance's CDN (`mir-s3-cdn-cf.behance.net`), from the original uploads on behance.net/abdchafi.
For a production site, download the originals into `assets/` and change the `CDN` constant in `js/projects.js` to `'assets/'`. Then the site no longer depends on Behance.

## Deploy

Upload the folder as-is to Netlify (drag and drop), Vercel, GitHub Pages or any static host. `serve.mjs` is only for local preview.

## Routes

* `/#/work/<slug>` opens a project directly, for example `/#/work/sama`. Back, Esc and the close button all return to the grid.

## Accessibility and performance

* The site respects `prefers-reduced-motion`. The custom cursor and tilt only turn on for fine pointers, and touch devices get native scrolling.
* Images are lazy-loaded with fixed dimensions. Lenis smooth scrolling loads from a CDN, and the site falls back to native scrolling if that fails.
* There's keyboard focus styling, a skip link, a dialog role on project pages, and the page behind an open project is made `inert`.
