# Ethan Icaza

Personal site for Ethan E.B. Icaza, Statistics Analyst at ESPN and Community School Director at the Boys & Girls Club of Hartford.

It is a static page with no build step: `index.html`, `styles.css`, and `script.js`. The resume PDF linked from the page is `EIcaza_Resume_final.pdf`.

## Design variations

Three alternative designs live alongside the main page so they can be compared. Each is self-contained in its own folder.

- `/v2` — "Stat sheet": light, table-led layout with a career table.
- `/v3` — "Index": editorial two-column layout with a light/dark toggle.
- `/v4` — "In motion": large animated type, a live Galton board drawn on a canvas, and scroll-linked effects.

All carry a `noindex` tag while they are trials. To promote one, move its files to this folder's root.

## Run locally

```bash
python3 -m http.server 8765
```

Then open http://localhost:8765.

## Deploy

The site deploys to Vercel. `vercel.json` at the repository root points Vercel at this folder, so deploy from the repository root:

```bash
vercel deploy --prod
```
