import { load, save } from './store.js';
import { findVideos, play } from './video.js';
import { getWeather, localTime } from './weather.js';
import { toggleBreeze } from './breeze.js';
import { drawWorld } from './imaginary.js';

const $ = (id) => document.getElementById(id);
const places = await (await fetch('data/places.json')).json();
let favs = load('favs', []);
let current;
let visit = 0; // lets slow responses from an earlier place be ignored
let stopArt;
let clock;
let map;
let marker;

if (window.L) {
  map = window.L.map('map').setView([20, 0], 1);
  window.L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
    attribution: '&copy; OpenStreetMap contributors',
  }).addTo(map);
}

for (const value of ['all', ...new Set(places.map((p) => p.category))]) {
  $('category').add(new Option(value, value));
}

const hasSpot = (p) => p.lat !== undefined;

function randomPlace() {
  const wanted = $('category').value;
  let pool = places.filter((p) => wanted === 'all' || p.category === wanted);
  // Without a key, stick to places that play inside the app.
  if (!load('ytKey', '')) {
    const inApp = pool.filter((p) => p.videoIds || p.channelId || p.art);
    if (inApp.length) pool = inApp;
  }
  const lastId = current?.id ?? load('last', null);
  if (pool.length > 1) pool = pool.filter((p) => p.id !== lastId);
  return pool[Math.floor(Math.random() * pool.length)];
}

function searchLink(place) {
  const link = document.createElement('a');
  link.href = `https://www.youtube.com/results?search_query=${encodeURIComponent(place.query)}&sp=EgJAAQ%253D%253D`;
  link.target = '_blank';
  link.rel = 'noopener';
  link.textContent = `▶ Watch ${place.name} live on YouTube`;
  link.className = 'watch';
  return link;
}

async function show(place) {
  const mine = ++visit;
  const isCurrent = () => mine === visit;
  current = place;
  save('last', place.id);
  stopArt?.();
  stopArt = undefined;
  clearInterval(clock);
  $('screen').replaceChildren();
  $('name').textContent = place.name;
  $('meta').textContent = place.category;
  $('note').textContent = '';
  $('street').disabled = !hasSpot(place);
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

  const fail = (message) => {
    if (!isCurrent()) return;
    $('screen').replaceChildren(searchLink(place));
    $('note').textContent = message;
  };
  try {
    const ids = await findVideos(place, load('ytKey', ''));
    if (!isCurrent()) return;
    const none = load('ytKey', '') ? 'No working live stream found.' : 'Opens YouTube in a new tab. No key needed.';
    if (!ids.length) return fail(none);
    await play($('screen'), ids, isCurrent, () => fail(none));
  } catch (error) {
    fail(error.message);
  }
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
  $('favs').replaceChildren(...places.filter((p) => favs.includes(p.id)).map((p) => {
    const item = document.createElement('li');
    const button = document.createElement('button');
    button.textContent = p.name;
    button.onclick = () => show(p);
    item.append(button);
    return item;
  }));
}

$('next').onclick = () => show(randomPlace());
$('category').onchange = () => show(randomPlace());
$('fav').onclick = () => {
  favs = favs.includes(current.id) ? favs.filter((id) => id !== current.id) : [...favs, current.id];
  save('favs', favs);
  renderFavs();
};
$('breeze').onclick = () => $('breeze').setAttribute('aria-pressed', toggleBreeze());
$('street').onclick = () => {
  const key = load('mapsKey', '');
  const spot = `${current.lat},${current.lng}`;
  if (!key) {
    window.open(`https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=${spot}`, '_blank', 'noopener');
    return;
  }
  visit++; // cancel any stream still loading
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
