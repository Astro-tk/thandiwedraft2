# Thandiwe Development Organisation: website

A static website (HTML, CSS and a little JavaScript, with no framework). `site/` is the finished website; upload its contents to the web host.

## Preview it

```powershell
npm run dev
```

Then open http://localhost:4321.

## Edit it

- Page content lives in `src/pages/*.html`. The shared header and footer are in `src/partials/`.
- After editing, run `npm run build` (or `npm run watch` while you work). This writes the finished pages into `site/`.
- Styles: `site/css/site.css` (brand colours and fonts are at the top). Scripts: `site/js/site.js`.
- Photos: `site/img/`. The originals are kept in `src/img-original/`.

## Forms

All four forms post to the same Formspree endpoints the old site used, so submissions arrive where they did before.

| Form | Page | Endpoint |
| --- | --- | --- |
| Contact | contact.html | formspree.io/f/xwllpgvo |
| Volunteer application | get-involved.html | formspree.io/f/mjyyknga |
| Donation pledge | donate.html | formspree.io/f/mbgglndk |
| Newsletter | stories.html | formspree.io/f/xvkkgezk |

Links can pre-select a choice: `contact.html?reason=partner` (also `ballroom`, `employer`, `volunteer`, `programme`, `goods`, `story`, `donate`) and `donate.html?to=kitchen` (also `stem`, `music`, `chess`, `youth`, `uniforms`, `health`, `education`, `ballroom`).

If Formspree is set to accept submissions only from thandiwe.org.za, a form sent from a local preview may be refused. It will work once the site is live on that domain.

## Still to supply

- Thandiwe's own photographs. The current images are carried over from the old site, and several are stock images (credits are in the footer).
- NPO and PBO registration numbers (footer and About page).
- A card-payment link for the Donate page, once one is set up.
