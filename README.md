# Somewhere Live

Opens on a random peaceful place in the world — mountains, lakes, valleys, forests, rivers and temples. Plain HTML, CSS and JavaScript; no build step.

## Run
    python -m http.server 8000
Open http://localhost:8000 (double-clicking index.html will not work).

## Keys
Click **API keys** in the app.
- **YouTube Data API v3** (free, daily quota): enable it in Google Cloud Console and create a key. Without it, places with a pinned stream play it and everything else opens in Earth view, so you stay in the app.
- **Maps Embed API** (optional): shows street view inside the app; otherwise the app shows a note.

Never commit keys. Keys typed in the app stay in your browser.

## Add a place
Add an entry to `data/places.json`: `id`, `name`, `category`, `lat`, `lng`, `query`, optional `calm: true` (puts it in the default **peaceful** category), optional `videoIds` (list) or `channelId`.

## Publish
Push to GitHub, then Settings > Pages > deploy from the main branch.

## Notes
- The **peaceful** category is selected by default: mountains, lakes, valleys, forests, rivers and temples. Other categories (cities, landmarks, beaches, wildlife, underwater, sky, space, imaginary) are in the same dropdown.
- Search results are not reviewed by hand, so a stream may not match the place exactly.
- Weather: Open-Meteo free tier, non-commercial use only.
- Imaginary worlds are generated art.
- **Earth view** shows recorded satellite imagery of the place (Esri World Imagery, no key or login) and links to Google Earth. The small map can switch between street and satellite tiles. Use it when YouTube is unavailable or asks you to sign in.
- Some YouTube streams show a "sign in to confirm you're not a bot" prompt; that is YouTube's own check, not the app. When a stream does not start within 8 seconds, the place automatically falls back to its satellite Earth view.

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
