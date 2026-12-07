# ChargeShare LK

Find and share EV chargers in Sri Lanka.

Home charger owners can list their charger, and drivers can find it on a map. Built for fun with React, Vite and Leaflet.

## Run it
```
npm install
npm run dev
```
Then open the address it prints (usually http://localhost:5173). Use your phone-sized browser window for the best view.

## What works so far (Phases 0-2)
- Map of Sri Lanka with 10 sample charger pins (OpenStreetMap + Leaflet)
- Filters: All, Type 2, CCS2, CHAdeMO, Fast
- "My location" button
- Tap a pin for a bottom card, then View details
- Detail screen with specs, hours, house rules, and the address hidden for home chargers

Sample data lives in `src/data/chargers.js`. Coordinates are area centres, not real addresses.

## Next
Phase 3: accounts (Supabase). See the task sheet.
