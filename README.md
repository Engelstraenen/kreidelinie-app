# TC Kreidelinie · Club-App (Demo)

Web-App (PWA) for the fictional tennis club TC Kreidelinie, built 1:1 from the confirmed storyboard: aerial court map with a time slider (free / booked / yours), booking sheet with time slots, partners, guest booking and rentals, member card with gate reader, partner finder to swipe, live team match day, season schedule, table reservation with food pre-order and a "your table is ready" notification.

- Live: https://engelstraenen.github.io/kreidelinie-app/
- Website: https://engelstraenen.github.io/webseite-tennisclub/
- Linked to the website: bookings made on the website (`localStorage['tk-bookings']`, same origin engelstraenen.github.io) appear in the app immediately. In production this would run through a club account / API.
- Fonts (Unbounded, DM Sans) hosted locally; no third-party requests.
- Static, no build step: `python3 -m http.server` in this folder.
