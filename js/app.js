import { load, save } from './store.js';
import { findVideos, play } from './video.js';
import { getWeather, localTime } from './weather.js';
import { toggleBreeze } from './breeze.js';
import { drawWorld } from './imaginary.js';
import { startWalk } from './walk.js';

const $ = (id) => document.getElementById(id);
const places = await (await fetch('data/places.json')).json();
let favs = load('favs', []);
let current;
let visit = 0; // lets slow responses from an earlier place be ignored
let stopArt;
let clock;
let map;
let marker;
let stageMap; // satellite map shown on the stage while Earth view is on
let stopWalk;
let walkOn = false;
let earthOn = false;
const IMAGERY = 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}';
const IMAGERY_CREDIT = 'Imagery &copy; Esri, Maxar, Earthstar Geographics';

if (window.L) {
  map = window.L.map('map').setView([20, 0], 1);
  const streets = window.L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
    attribution: '&copy; OpenStreetMap contributors',
  }).addTo(map);
  const satellite = window.L.tileLayer(IMAGERY, { attribution: IMAGERY_CREDIT });
  window.L.control.layers({ 'Street map': streets, 'Satellite': satellite }).addTo(map);
}

for (const value of ['peaceful', 'all', 'favourites', ...new Set(places.map((p) => p.category))]) {
  $('category').add(new Option(value === 'favourites' ? '★ My saves' : value, value));
}

const hasSpot = (p) => p.lat !== undefined;
const earthUrl = ({ lat, lng }) => `https://earth.google.com/web/@${lat},${lng},0a,2000d,35y,0h,0t,0r`;

function earthLink(place) {
  const link = document.createElement('a');
  link.href = earthUrl(place);
  link.target = '_blank';
  link.rel = 'noopener';
  link.textContent = 'Open in Google Earth ↗';
  return link;
}

const failed = new Set(); // places whose stream did not play in this session
const seen = new Set();   // places already shown in this session (prevents repeats)
let favMode = false;      // when true, Next place walks through saved favourites

function shuffle(list) {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

let queue = [];           // shuffled, no-repeat visit order for the current pool
let queueKey = '';

function poolFor(key) {
  if (key === 'favourites') return places.filter((p) => favs.includes(p.id));
  if (key === 'peaceful') return places.filter((p) => p.calm);
  if (key === 'all') return places;
  return places.filter((p) => p.category === key);
}

function nextPlace() {
  const key = favMode ? 'favourites' : $('category').value;
  let pool = poolFor(key);
  if (!pool.length) return null;

  // Rebuild the shuffled queue when the pool changes or every place has been seen.
  if (queueKey !== key || queue.every((p) => seen.has(p.id))) {
    seen.clear();
    for (const id of failed) seen.delete(id);
    queueKey = key;
    queue = shuffle(pool);
    // Put the current place at the very end so it cannot repeat immediately.
    if (current && queue.length > 1) {
      queue = queue.filter((p) => p.id !== current.id);
      queue.push(current);
    }
  }

  const pick = queue.find((p) => !seen.has(p.id) && p.id !== current?.id) || queue[0];
  seen.add(pick.id);
  return pick;
}

const randomPlace = nextPlace;

async function show(place) {
  const mine = ++visit;
  const isCurrent = () => mine === visit;
  current = place;
  seen.add(place.id);
  save('last', place.id);
  stopArt?.();
  stopArt = undefined;
  stopWalk?.stop();
  stopWalk = undefined;
  walkOn = false;
  stageMap?.remove();
  stageMap = undefined;
  earthOn = false;
  $('earth').setAttribute('aria-pressed', 'false');
  $('earth').textContent = 'Earth view';
  $('walk').setAttribute('aria-pressed', 'false');
  clearInterval(clock);
  $('screen').replaceChildren();
  $('name').textContent = place.name;
  $('meta').textContent = place.category;
  $('note').textContent = '';
  $('street').disabled = !hasSpot(place);
  $('earth').disabled = !hasSpot(place);
  $('walk').disabled = !hasSpot(place);
  $('links').classList.toggle('hidden', !hasSpot(place));
  if (hasSpot(place)) $('googleEarth').href = earthUrl(place);
  renderFavs();

  marker?.remove();
  marker = undefined;
  if (map && hasSpot(place)) {
    marker = window.L.circleMarker([place.lat, place.lng]).addTo(map);
    map.setView([place.lat, place.lng], 5);
  } else map?.setView([20, 0], 1);

  if (hasSpot(place)) showWeather(place, isCurrent);

  if (place.art) {
    stopArt = drawWorld($('screen'), place.art);
    $('note').textContent = 'Imaginary world: generated art, not a live camera.';
    return;
  }

  if (place.channelId && !load('ytKey', '')) {
    const frame = document.createElement('iframe');
    frame.src = `https://www.youtube.com/embed/live_stream?channel=${place.channelId}&autoplay=1&mute=1`;
    frame.allow = 'autoplay; encrypted-media; fullscreen';
    frame.allowFullscreen = true;
    $('screen').replaceChildren(frame);
    return;
  }

  // Never send the viewer away: a place with coordinates falls back to satellite
  // imagery; places without coordinates skip to another place that can play here.
  const fail = (message) => {
    if (!isCurrent() || walkOn) return;
    failed.add(place.id);
    if (window.L && hasSpot(place)) {
      showEarth(place, mine);
      $('note').replaceChildren(`${place.name}: ${message} Showing recorded satellite imagery instead. `, earthLink(place));
      return;
    }
    show(randomPlace()).then(() => { $('note').textContent = `${place.name}: ${message} Moved on.`; });
  };
  try {
    const ids = await findVideos(place, load('ytKey', ''));
    if (!isCurrent()) return;
    const none = load('ytKey', '') ? 'no working live stream.' : 'no live stream pinned here yet.';
    if (!ids.length) return fail(none);
    await play($('screen'), ids, isCurrent, () => fail(none));
  } catch (error) {
    fail(error.message);
  }
}

// YouTube-free alternative: recorded satellite imagery of the place, no key or login.
function showEarth(place, expectedVisit) {
  // Ignore a late stream failure if the viewer has moved on to walk/street/another place.
  if (expectedVisit !== undefined && expectedVisit !== visit) return;
  visit++; // ignore any stream or weather response still on its way
  stopArt?.();
  stopArt = undefined;
  stopWalk?.stop();
  stopWalk = undefined;
  walkOn = false;
  $('walk').setAttribute('aria-pressed', 'false');
  earthOn = true;
  $('earth').setAttribute('aria-pressed', 'true');
  $('earth').textContent = 'Back to live';
  const holder = document.createElement('div');
  holder.className = 'earth-map';
  $('screen').replaceChildren(holder);
  stageMap = window.L.map(holder).setView([place.lat, place.lng], 12);
  window.L.tileLayer(IMAGERY, { attribution: IMAGERY_CREDIT }).addTo(stageMap);
  window.L.circleMarker([place.lat, place.lng], { radius: 7 }).addTo(stageMap);
  $('note').replaceChildren('Satellite imagery — recorded, not live. ', earthLink(place));
}

async function showWeather(place, isCurrent) {
  try {
    const weather = await getWeather(place);
    if (!isCurrent()) return;
    const update = () => {
      $('meta').textContent = `${place.category} · ${localTime(weather.timezone)} · ${weather.text}`;
    };
    update();
    clock = setInterval(update, 10000);
  } catch {
    if (isCurrent()) $('meta').textContent = `${place.category} · weather unavailable`;
  }
}

function renderFavs() {
  $('fav').textContent = favs.includes(current.id) ? '★ Saved' : '☆ Save';
  [...$('category').options].find((o) => o.value === 'favourites').textContent = `★ My saves (${favs.length})`;
  if (favMode && !favs.length) $('note').textContent = 'Save a place with ☆ Save to build your own walk.';
  $('favs').replaceChildren(...places.filter((p) => favs.includes(p.id)).map((p) => {
    const item = document.createElement('li');
    const button = document.createElement('button');
    button.textContent = p.name;
    button.onclick = () => show(p);
    item.append(button);
    return item;
  }));
}

$('next').onclick = () => {
  const place = randomPlace();
  if (place) show(place);
  else $('note').textContent = 'No saved places yet — click ☆ Save to add some.';
};
$('category').onchange = () => {
  favMode = $('category').value === 'favourites';
  queueKey = '';
  const place = randomPlace();
  if (place) show(place);
  else $('note').textContent = 'No saved places yet — click ☆ Save to add some.';
};
$('fav').onclick = () => {
  favs = favs.includes(current.id) ? favs.filter((id) => id !== current.id) : [...favs, current.id];
  save('favs', favs);
  queueKey = ''; // rebuild queue so a newly saved place can be visited
  renderFavs();
};
function showWalk(place) {
  visit++; // cancel any stream or weather response still on its way
  walkOn = true;
  stopArt?.();
  stopArt = undefined;
  stageMap?.remove();
  stageMap = undefined;
  earthOn = false;
  $('earth').setAttribute('aria-pressed', 'false');
  $('earth').textContent = 'Earth view';
  $('walk').setAttribute('aria-pressed', 'true');
  stopWalk = startWalk($('screen'), place, {
    onNote: (text) => { $('note').textContent = text; },
    onPosition: (shot) => {
      marker?.remove();
      if (map) marker = window.L.circleMarker([shot.lat, shot.lng], { color: '#8fd0ff', radius: 7 }).addTo(map);
    },
  });
}
$('walk').onclick = () => {
  if (!hasSpot(current)) return;
  if ($('walk').getAttribute('aria-pressed') === 'true') {
    // Leave walk mode directly: no YouTube player race on the way out.
    stopWalk?.stop();
    stopWalk = undefined;
    walkOn = false;
    $('walk').setAttribute('aria-pressed', 'false');
    showEarth(current);
  } else showWalk(current);
};
$('breeze').onclick = () => $('breeze').setAttribute('aria-pressed', toggleBreeze());
$('earth').onclick = () => {
  if (!hasSpot(current)) return;
  if (earthOn) show(current);
  else showEarth(current);
};
$('street').onclick = () => {
  const key = load('mapsKey', '');
  const spot = `${current.lat},${current.lng}`;
  if (!key) {
    $('note').textContent = 'Street view needs a Google Maps key (API keys button).';
    return;
  }
  visit++; // cancel any stream still loading
  stopWalk?.stop();
  stopWalk = undefined;
  walkOn = false;
  $('walk').setAttribute('aria-pressed', 'false');
  stageMap?.remove();
  stageMap = undefined;
  earthOn = false;
  $('earth').setAttribute('aria-pressed', 'false');
  $('earth').textContent = 'Earth view';
  const frame = document.createElement('iframe');
  frame.src = `https://www.google.com/maps/embed/v1/streetview?${new URLSearchParams({ key, location: spot })}`;
  frame.allowFullscreen = true;
  $('screen').replaceChildren(frame);
  $('note').textContent = 'Street view (recorded imagery, not live).';
};
$('settings').onclick = () => {
  $('ytKey').value = load('ytKey', '');
  $('mapsKey').value = load('mapsKey', '');
  $('keys').returnValue = '';
  $('keys').showModal();
};
$('keys').onclose = () => {
  if ($('keys').returnValue !== 'save') return;
  save('ytKey', $('ytKey').value.trim());
  save('mapsKey', $('mapsKey').value.trim());
  show(current);
};

show(randomPlace());
