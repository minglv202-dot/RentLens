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

## v0.6 data refresh

The workflow runs at 05:17 UTC daily and supports manual dispatch on main.
The Python 3.12 job uses public pages without AI credentials. Run
`python -m unittest discover -s scripts` for offline tests. In a disposable
checkout, `python scripts/check_rentals.py` performs network requests and
rewrites the two JSON catalogs and review-queue.json. No automatic deletions.

* rentChecked records a price match. checked still means a broader source review.
* Known KU Leuven apartments use section-scoped rent, deposit and advance rules.
  Immoweb (including Living Stone) uses individual ads. Two residence parsers
  handle Regina Mundi and De Flint. Unsupported sources need periodic review.
* Failed reads never refresh prices. Large changes and linked costs require
  review. The daily batch prioritizes recent reports, discrepancies and old
  checks. Immoweb search links are candidates only. An external weekly ChatGPT
  task reviews up to 12 items, including a rotating discovery task when needed.
  reviewed.json stores the last attempt date and report count keyed by listing ID.
  The workflow does not invoke that task. Forks must arrange their own review.
* The published app reads main with a bundled fallback. Bot commits can leave
  the Pages snapshot behind. A later successful regular build refreshes it.

## Mobile and page views

The footer loads one public Hits counter image per production page load.
The two numbers represent today and all-time image requests. Reloads,
bots, blockers, caching and outages affect totals. These are not unique
visitors. The request uses a fixed URL, no referrer and no listing data.
Local development and automated layout checks do not increment the counter.
