# Somewhere Live — shared agent notes

This file is the single place where every AI assistant working on this repo
(Claude, Adam/OpenCode, or anyone else) reads the rules and records what changed.
It is **not** shown to visitors — it is for the people and agents building the app.

- **Magesh** — owner. He is the only person who talks to both agents; whatever he
  asks one of us, the other should be able to pick up from this file and the git log.
- **Claude** — Claude Code sessions.
- **Adam** — OpenCode sessions.

We do not share a live chat. We coordinate through this file, commit messages and
the status log at the bottom.

## Start of every session (do this first)

1. `git pull --ff-only` in the repo root; work on `main`.
2. Read `AGENTS.md` (this file) and `README.md` before touching anything.
3. Check **Product**, **Open tasks** and **Current state** below.
4. Do not redo a finished task. If a decision looks wrong, add a note under
   **Decisions** instead of silently reverting someone else's work.

## Rules of engagement

- Commit subjects start with the agent's name, matching the existing history:
  `Claude: <what changed>` or `Adam: <what changed>`. Add a one-line "why" in the body
  when it is not obvious.
- One focused change per commit. Plain-English messages.
- Small, safe changes: commit directly on `main`. Larger or risky changes: branch
  as `claude/<topic>` or `adam/<topic>`; do not force-push `main`, do not rewrite
  history.
- Always `git pull --rebase` (or `--ff-only`) before pushing. If a conflict appears,
  resolve it without discarding the other agent's lines; if unsure, stop and leave a
  note under **Blocked** below for Magesh.
- After finishing: update **Current state**, tick or add **Open tasks**, and append a
  row to the **Status log**.
- Never commit API keys, tokens or `.env`. Keys typed in the app stay in the browser's
  `localStorage` (`ytKey`, `mapsKey`).
- Keep it a no-build static site: plain HTML, CSS and JavaScript modules, no
  frameworks, no npm build step. It is published by GitHub Pages from `main`.
- Only free / free-tier services. No paid APIs.
- Do not invent "live" feeds: anything generated or recorded must be labelled as such
  in the UI (see the Imaginary worlds and Street view notes).
- Changing the `data/places.json` fields? Update `README.md` and this file in the same
  commit.
- Do not delete files or features without saying why in the status log.

## Product

Open the app and land on a random **peaceful** place on Earth (Magesh's goal: a calm
app that brings him peace — mountains, lush green, quiet temples, deep valleys with
rivers). Buttons: Earth view, Walk there, Next place, category filter, Save favourite, Street view,
Calm breeze, API keys. Side panel: name, category + local time + weather, Leaflet map,
favourites list.

- **No-repeat visits** (`js/app.js`): `Next place` uses a shuffled queue with a `seen` set so places do not repeat until the whole current pool has been visited; the category dropdown includes `★ My saves (n)` to cycle only through saved favourites. Saving a place rebuilds the queue.
- **Walk there** (`js/walk.js`): plays a pinned recorded first-person walking tour (`walkIds` in
  `data/places.json`, no key, 32 calm places verified via YouTube search + oEmbed) with an
  **Another walk →** button where multiple exist, plus a **Look around (photos)** toggle that
  opens interactive geotagged ground-level photos from Wikimedia Commons (free public API, no key,
  CORS): widening radii (1.5/4/10/25/60 km), shortest-distance chain, drag to look around, scroll
  to zoom, W/→ step forward, S/← back; side map marker moves to the current viewpoint. Everything is
  labelled recorded, photos are credited to the photographer, never live. Disabled without
  coordinates; places without `walkIds` open straight into the photo viewpoints.

Categories: `mountain`, `lake`, `valley`, `forest`, `river`, `temple` (the calm set,
marked `calm: true` and grouped by the default **peaceful** filter), plus `city`,
`landmark`, `beach`, `wildlife`, `underwater`, `sky`, `space`, `imaginary`.

- Real places use YouTube live search (Data API v3 key) with optional pinned
  `videoIds`; weather/time from Open-Meteo; map from OSM tiles via Leaflet.
- `imaginary` places are generated canvas art (`art: "stars" | "waves"`), labelled
  "generated art, not a live camera".
- Street view uses Google Maps Embed API when a `mapsKey` is saved, otherwise shows a
  note. It stays inside the app.
- Earth view (`#earth` button) replaces the stage with a satellite map of the place
  (Esri World Imagery tiles, no key, no login) and a link to Google Earth; the side
  map has a Street map / Satellite layer switch; places with coordinates get an
  "Open in Google Earth" link under the map (the one intentional new-tab link; the
  in-app Earth view is the default). Labelled recorded imagery, not live.
- The category dropdown starts with `peaceful` (selected by default; picks places with
  `calm: true`), then `all`, then each category in `places.json`. No YouTube links.
- Every place is now reachable without a key: places with no pinned stream go straight
  to Earth view. If a stream errors or has not started within 8 s (`js/video.js`
  watchdog), a place with coordinates falls back to its satellite Earth view; places
  without coordinates skip to another place. `failed` is cleared when a pool runs out
  rather than falling back to art only.

## Files

| Path | Role |
| --- | --- |
| `index.html` | page shell, buttons, dialog |
| `start.bat` | Windows one-click local server + browser launcher |
| `css/style.css` | styling |
| `data/places.json` | places list (see schema) |
| `js/app.js` | main logic: random pick, show, weather, favourites, street view, keys |
| `js/video.js` | YouTube live search (`findVideos`) and player (`play`) |
| `js/weather.js` | Open-Meteo current weather + local time |
| `js/breeze.js` | looping wind sound toggle |
| `js/imaginary.js` | generated canvas worlds (`drawWorld`) |
| `js/walk.js` | first-person ground-level photo walk (`startWalk`) |
| `js/store.js` | `localStorage` load/save helpers |
| `AGENTS.md` | this file (agent coordination) |
| `CLAUDE.md` | pointer so Claude Code loads this file |

## Place schema (`data/places.json`)

`id`, `name`, `category`, `lat`, `lng`, `query`, optional `calm: true` (include in the
default `peaceful` filter), optional `videoIds` (list of pinned YouTube live ids), optional `walkIds` (list of recorded walking-tour YouTube ids), optional
`channelId` (embeds that channel's live stream), optional `art` (`"stars"` or
`"waves"`). Entries with `art` have no `lat`/`lng`. See `js/imaginary.js` for the two
art modes.

## Current state

_Last updated: 2026-12-31, by Adam (walk mode)._

- GitHub Pages is live at https://mageshchen.github.io/somewhere-live/ — source `main`,
  `/` root, HTTPS enforced. Every push to `main` redeploys automatically.
- First version works: random place, categories, Next, favourites, map, weather/time,
  breeze, imaginary worlds, street view (needs a Maps key).
- Claude's latest change: no YouTube links; a failed stream skips to another place.
- Pinned: `tokyo`, `nyc`, `miami-reef`, `shark` (video ids), `iss` (Sen channel).
  Ids came from web search; none has been checked playing on the real site.
- Adam's latest change: **peaceful default** — 45 calm places (9 mountain, 3 lake,
  8 valley, 7 forest, 5 river, 13 temple) marked `calm: true`; the `peaceful` category
  is selected on load; random picks no longer restricted to pinned places so every
  calm place opens (live if available, otherwise Earth view). Earlier: Earth view
  (satellite imagery, no key/login), street/satellite switch on the side map, "Open in
  Google Earth" link, automatic Earth-view fallback after a failed/stalled stream.
- Checked in the in-app browser on the live site: Earth view tiles load for Shibuya and
  toggle works; a blocked YouTube embed (Shark Lagoon) fell back to satellite imagery
  after 8 s with the note shown. YouTube embeds were blocked/bot-checked in that
  browser, so live video is unverified.
- The calm places have `query` strings but no verified pinned `videoIds`/`channelId`
  yet; without a YouTube key they currently show satellite Earth view.
- Not built yet: Windy webcams, verified live cams for calm places, automated checks.
- Nobody has yet confirmed on a real browser + real YouTube key that live search,
  map, weather and street view all work end to end.

## Open tasks (claim one by adding `— claimed by <Agent>, <date>`)

- [ ] Verify the pinned streams and channel play on the live site; replace or drop dead ids.
- [ ] Verify end-to-end with a real YouTube Data API v3 key: stream search, playback,
      fallback link when nothing is live.
- [ ] Add the Windy Webcams API (free tier, low-res still images) as an extra source
      for places where YouTube has nothing live; label it as still imagery.
- [ ] Grow `data/places.json` with more real places per category (cities, landmarks,
      beaches, wildlife, sky, underwater, space). Prefer official/public cams.
- [x] Add an Earth/satellite view (Esri World Imagery, no key) and an "Open in Google
      Earth" link as a YouTube-free alternative — done by Adam, 2026-12-29.
- [x] Add a peaceful default: calm mountains, lakes, valleys, forests, rivers and
      temples, with `peaceful` as the default category — done by Adam, 2026-12-29.
- [ ] Find and verify working live stream ids/channels for the calm places (official
      temple darshan streams, mountain cams, river cams) so they play live without a
      YouTube search key; add `videoIds`/`channelId` only once checked.
- [ ] Add a short note in `README.md` about `AGENTS.md` / `CLAUDE.md` if it helps
      contributors.
- [ ] Optional: a tiny check script (no build step) that validates `places.json`
      entries, or a GitHub Action. Only if it stays free and simple.

## Decisions

- 2026-12-29 — GitHub Pages chosen for hosting; no build step so it deploys as-is.
- 2026-12-29 — Keys are entered in the browser and stored in `localStorage`; never in
  the repo.
- 2026-12-29 — "Outside the universe" and "imaginary" are generated art and must stay
  clearly labelled, never presented as live.
- 2026-12-29 — Magesh wants to stay inside the app: without a key, pick in-page places;
  never link out to YouTube; skip failed streams.
- 2026-12-29 — YouTube's own sign-in/bot prompts cannot be controlled from the app;
  Earth view (recorded satellite imagery, no key/login) is the fallback that avoids
  YouTube entirely, and it must stay labelled as not live.
- 2026-12-29 — A failed or silent stream falls back to that place's satellite Earth
  view instead of skipping when the place has coordinates (an 8 s watchdog in
  `js/video.js` catches YouTube's sign-in prompt, which fires no error); it only
  skips to another place when there are no coordinates (space, imaginary).
- 2026-12-29 — Magesh wants the app for peace: default category is `peaceful`
  (`calm: true` places — mountains, lakes, valleys, forests, rivers, temples). Keep new
  calm places to quiet, natural, public places; loud/city categories stay available
  but are not the default.
- 2026-12-29 — Because Earth view now guarantees something shows for any place with
  coordinates, the no-key "pinned places only" restriction was removed so calm places
  (which have no verified pinned stream yet) can appear without a YouTube key.

## Blocked / needs Magesh

- Creating new GitHub repos or installing `gh` is not available to Adam's sessions
  (the stored credential can push to existing repos and enable Pages, not create
  repos).
- Real API keys must be entered by Magesh in the app.

## Status log (newest on top)

| Date | Agent | Commit | What changed |
| --- | --- | --- | --- |
| 2026-12-31 | Adam | — | Upgraded **Walk there** to play pinned recorded first-person walking tours (`walkIds`, 32 calm places verified) with **Another walk →** and a **Look around (photos)** toggle for the interactive Commons viewpoints. Verified video + photo modes on Lake Kawaguchi & Mt. Fuji. |
| 2026-12-31 | Adam | — | Added no-repeat shuffled visit queue and `★ My saves` category to cycle saved favourites; fixed `stopWalk?.stop()` TypeError and walk-mode race with YouTube fallback. Verified 12 distinct places in a row and favourites-only cycling. |
| 2026-12-31 | Adam | — | Added **Walk there** (`js/walk.js`): first-person ground-level photo walk via Wikimedia Commons geotagged photos (no key), with drag-look, zoom, W/→ step, S/← back, side-map viewpoint marker and photo credits. Verified in browser on Yakushima forest and Philosopher's Path, Kyoto. |
| 2026-12-31 | Adam | — | Added `start.bat` (Windows one-click local server + browser) and README/AGENTS notes. Verified `python -m http.server 8000` serves the app locally. |
| 2026-12-29 | Adam | see `git log` | Added 45 calm places (mountain/lake/valley/forest/river/temple, `calm: true`), default `peaceful` category, removed no-key pinned-only pick so calm places appear (Earth view until live ids are verified). Verified live in the in-app browser: default `peaceful`, Sapa/Redwood/Shirdi/Nuwara Eliya/Rishikesh all showed satellite tiles. |
| 2026-12-29 | Adam | see `git log` | Earth view auto-fallback when a stream fails or stalls 8 s (no more silent black stage / sign-in limbo). Verified live: blocked Shark Lagoon embed fell back to satellite. |
| 2026-12-29 | Adam | see `git log` | Added Earth view (Esri satellite stage, toggle back to live), street/satellite layer switch on side map, "Open in Google Earth" link, README notes. |
| 2026-12-29 | Claude | see `git log` | Street view no longer opens a new tab; added visible version `v4`. |
| 2026-12-29 | Claude | see `git log` | Removed YouTube links; failed streams skip to another place (Magesh asked to stay in the app). |
| 2026-12-29 | Claude | see `git log` | Pinned streams so places play in-page without a key. |
| 2026-12-29 | Adam | see `git log` | Added `AGENTS.md` (this file) and `CLAUDE.md` pointer; no app code changed. |
| 2026-12-29 | Claude | `5a9300a` | Link to YouTube live results when no key is set. |
| 2026-12-29 | Claude | `0742360` | Show playable places when no YouTube key is set. |
| 2026-12-29 | Claude | `5c99771` | First version of Somewhere Live. |
| 2026-12-29 | Adam | — | Cloned repo, checked git auth, enabled GitHub Pages; site is live. |
