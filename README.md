# Somewhere Live

Opens on a random peaceful place in the world — mountains, lakes, valleys, forests, rivers and temples. Plain HTML, CSS and JavaScript; no build step.

## Run
On Windows, double-click `start.bat` (starts the local server and opens the browser).
Or run:
    python -m http.server 8000
Open http://localhost:8000 (double-clicking index.html will not work).

## Keys
Click **API keys** in the app.
- **YouTube Data API v3** (free, daily quota): enable it in Google Cloud Console and create a key. Without it, places with a pinned stream play it and everything else opens in Earth view, so you stay in the app.
- **Maps Embed API** (optional): shows street view inside the app; otherwise the app shows a note.

Never commit keys. Keys typed in the app stay in your browser.

## Add a place
Add an entry to `data/places.json`: `id`, `name`, `category`, `lat`, `lng`, `query`, optional `calm: true` (puts it in the default **peaceful** category), optional `videoIds` (live), `walkIds` (recorded first-person walking tours) or `channelId`.

## Publish
Push to GitHub, then Settings > Pages > deploy from the main branch.

## No repeats & My saves
**Next place** keeps a shuffled, no-repeat visit order for the current category and reshuffles once you have seen every place. Click **☆ Save** to add places to your favourites, then choose **★ My saves** in the category dropdown to cycle through only the places you saved (also no repeats).

## Walk there
Click **Walk there** on any place with coordinates to play a recorded first-person walking tour (pinned `walkIds`, no key needed), with **Another walk →** where more than one is available. Click **Look around (photos)** to switch to interactive geotagged ground-level photos from Wikimedia Commons (free, no key): drag to look around, scroll to zoom, **W / →** to step forward, **S / ←** to go back; the small map shows your current viewpoint. All walks and photos are recorded and credited, never live. Places with no pinned walk show the photo viewpoints directly.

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
    js/walk.js          first-person ground-level photo walk
    js/store.js         browser storage
