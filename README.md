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

## Booking flow
- Drivers pick a day, length and start time, then send a request to a home charger
- Hosts see requests on the Host tab and accept or decline
- Access notes are shown to the driver only after the host accepts
- A slot that is already accepted cannot be booked again

## Screens
- Email login and sign-up (wrong password and duplicate accounts show errors)
- Profile with your car (model, connector, battery size) and a reset button
- Live charging session with a progress ring, kWh and cost, started from an accepted booking
- Ratings and reviews after a session, shown on the charger

## Database (Supabase)
The app now uses a real Supabase database for login, chargers, bookings and reviews.
1. Create a free project at supabase.com
2. SQL Editor: run `supabase/schema.sql`, then `supabase/update_1.sql`, then `supabase/update_2.sql`, then `supabase/update_3.sql`, then `supabase/update_4.sql`
3. Authentication > Sign In / Providers > Email: turn off "Confirm email" while testing
4. Copy `.env.example` to `.env` and fill in your project URL and anon key (never commit `.env`)
5. `npm install` then `npm run dev`

To test host and driver together, use two browsers (or one normal and one private window) with two different accounts.

## Trip planner
Tap **Plan trip**, type a destination (the start defaults to your location) and see every charger along the route, in driving order, with the distance along the route and how far each is off it. Choose within 2, 5 or 10 km, and optionally show only chargers that fit your car's connector. Place search uses Nominatim and routes use the OSRM demo server (free OpenStreetMap services, fine for testing; use a paid or self-hosted routing service if the app gets real traffic).

## Next
Notifications, photo upload, payments and a published web link. See the task sheet.
