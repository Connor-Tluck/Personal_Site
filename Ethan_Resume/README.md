# Ethan Icaza

Personal site for Ethan E.B. Icaza, Statistics Analyst at ESPN and Community School Director at the Boys & Girls Club of Hartford.

It is a static page with no build step: `index.html`, `styles.css`, and `script.js`. The resume PDF linked from the page is `EIcaza_Resume_final.pdf`.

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
