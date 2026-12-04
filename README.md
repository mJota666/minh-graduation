# Minh's graduation invitation

A responsive, personalized graduation invitation for December 6, 2026, hosted as a static site on GitHub Pages.

## Personal links

The guest directories are `/family/`, `/rg/`, `/sal/`, `/hcmus/`, and `/nab/`. Each guest has a path such as `/nab/ly-ngoc-han/`. Edit the guest names, versions, and optional photo filenames in `scripts/build.mjs`, then rebuild.

Existing links with a guest name in the query string still work:

```text
https://your-domain.example/?guest=An%20Nguyen
https://your-domain.example/?name=An%20Nguyen
https://your-domain.example/?to=An%20Nguyen
```

For the built-in bulk link generator, open the invitation with `?admin=1`, enter one name per line, and select **Generate links**. The generator runs only in the browser.

## Edit event details

- Ceremony date/time and fallback guest: `CONFIG` at the top of `app.js`
- Visible event copy, address, and map link: `index.html`
- Route simulation and visual design: `styles.css` and the map section of `index.html`

The 3D route guide is in `campus-map.js`. Route selection is in `app.js`.

## Local preview

Build the guest pages, then serve the generated directory:

```powershell
node scripts/build.mjs
python -m http.server 4174 --bind 127.0.0.1 --directory dist
```

## GitHub Pages

The included workflow builds and deploys `dist/` whenever `main` is updated. In the repository settings, set **Pages → Build and deployment → Source** to **GitHub Actions** once if it is not already selected.
