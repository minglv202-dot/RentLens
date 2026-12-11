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

## Next
- JSON import and CSV export; cloud storage/auth.
- Permissioned listing imports and multilingual field extraction.
- Verified geocoding and routing; calibrated cost and recommendation models.
