# Nyumba Check

A [local-first property condition passport](https://github.com/otienoryan786-lab/nyumba-check) for tenants and landlords, from move-in to move-out.

Repository: [github.com/otienoryan786-lab/nyumba-check](https://github.com/otienoryan786-lab/nyumba-check)

## Features

- Responsive, accessible move-in and move-out workflow
- Photo evidence with automatic image compression
- Local browser storage with save and storage-status feedback
- Move-out comparisons, agreed deductions, and print-ready reports
- JSON backup export
- Live demo data and optional dark theme

## Run locally

Open `index.html` directly in a browser, or use VS Code Live Server:

1. Open this project in VS Code.
2. Start Live Server.
3. Visit `http://127.0.0.1:5500/index.html`.

The app uses relative links for `style.css` and `app.js`, so it works from the project root. Cache-busting versions are included on these asset links to help Live Server load updates.

### Clone the repository

```bash
git clone https://github.com/otienoryan786-lab/nyumba-check.git
cd nyumba-check
```

Then open `index.html`, or start Live Server from VS Code.

## Project structure

```text
index.html  — accessible application markup
style.css   — responsive visual system and print styles
app.js      — local storage, evidence, comparison, and export behavior
README.md   — setup and usage documentation
```

If styling looks stale:

1. Confirm the page is loading `style.css` from `http://127.0.0.1:5500/style.css`.
2. Hard-refresh with `Ctrl+Shift+R` (`Cmd+Shift+R` on macOS).
3. If necessary, open Developer Tools → Network, enable **Disable cache**, and reload.

## Browser storage

Nyumba Check stores its active record in the current browser's local storage. No account or server is required.

The browser's storage quota may vary by device and browser. Large photo records can eventually fill available storage, so export a JSON backup regularly.

## Privacy and limitations

- Records remain on the device where they were created.
- Records are not automatically shared between tenants and landlords.
- Photo evidence and typed names do not provide legal signing or verification.
- Exported JSON backups contain property and party details; store them securely.
- No backend, account system, or cloud synchronization is currently provided.

## Current limits

Data stays in the current browser and is not synced between devices or browsers. Export a JSON backup to keep a copy.# nyumba-check
