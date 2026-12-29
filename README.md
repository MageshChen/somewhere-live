# Somewhere Live

Opens on a random place in the world. Plain HTML, CSS and JavaScript; no build step.

## Run
    python -m http.server 8000
Open http://localhost:8000 (double-clicking index.html will not work).

## Keys
Click **API keys** in the app.
- **YouTube Data API v3** (free, daily quota): enable it in Google Cloud Console and create a key. Without it, only places with a pinned stream, channel or generated world are picked, so you stay in the app.
- **Maps Embed API** (optional): shows street view inside the app; otherwise it opens in Google Maps.

Never commit keys. Keys typed in the app stay in your browser.

## Add a place
Add an entry to `data/places.json`: `id`, `name`, `category`, `lat`, `lng`, `query`, optional `videoIds` (list) or `channelId`.

## Publish
Push to GitHub, then Settings > Pages > deploy from the main branch.

## Notes
- Search results are not reviewed by hand, so a stream may not match the place exactly.
- Weather: Open-Meteo free tier, non-commercial use only.
- Imaginary worlds are generated art.

## Files
    index.html          page
    css/style.css       styling
    data/places.json    places
    js/app.js           main logic
    js/video.js         stream search and player
    js/weather.js       weather and local time
    js/breeze.js        wind sound
    js/imaginary.js     generated worlds
    js/store.js         browser storage
