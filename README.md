# RentLens
A local-first rental shortlist and decision tool for students in Leuven.

## Quick start
Requires Python 3 and Node.js (for tests). No npm dependencies or API key required.
```sh
npm start
# Open http://localhost:8000
npm test
```
Or serve the files using any static hosting provider, including GitHub Pages.

## v0.1
- Create, edit, delete and shortlist rentals; browser-local persistence.
- Filter by budget, bedrooms, EPC and status; sort by cost, area or match.
- Compare selected listings; track contact, application and viewing status.
- Calculate known monthly costs (unknown utilities are clearly marked).
- Adjustable weighted score; missing EPC/commute factors excluded and remaining weights normalized.
- Leaflet/OpenStreetMap map with manually entered coordinates; fallback links offline.
- Export JSON backup.

All four starter listings are illustrative, not active inventory. Coordinates and commute are demonstration values. No scraping, accounts, AI APIs, or automatic geocoding. Leaflet and map tiles require internet access; other functions work locally. Data stays in this browser, not synced to GitHub. Export before clearing browser data.

## v0.2
- English / Simplified Chinese switch (browser preference persisted); saved user data is unchanged.
- Discover: 11 provider-linked housing leads and 11 housing directory links, manually reviewed 2026-12-12.
- Import a lead to the personal shortlist via a review form. Starting prices, fees and availability must be verified by the renter. Unknown fees and area stay unknown and are not estimated.
- No scraping, no live inventory or booking integrations. Every lead links to its original provider.
- Known monthly cost may exclude unreported fees or utilities.

## v0.3
- A unified catalog displays provider-linked leads and browser-local listings with shared filters, favorites and comparison.
- A comparison tray opens after selecting two or more listings. Starting prices and incomplete monthly costs are marked separately.
- New visitors see the public leads. Existing personal records and edited demo records are retained. The app preserves favorites in the current browser profile.
- The **More options** menu contains the map, scoring and export. Use a personal listing's details to edit its viewing schedule and progress.

## Next
- JSON import and CSV export; cloud storage/auth.
- Permissioned listing imports and multilingual field extraction.
- Verified geocoding and routing; calibrated cost and recommendation models.
