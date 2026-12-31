// First-person walk through geotagged ground-level photos from Wikimedia Commons.
// No API key, no build step. All imagery is recorded photography, never live.

const API = 'https://commons.wikimedia.org/w/api.php';
const RADII = [1500, 4000, 10000, 25000, 60000];
const MIN_RATIO = 1.15; // prefer landscape / eye-level views, not tall portraits
const SKIP = /\.(ogv|webm|ogg|mp4|tif|tiff|svg|pdf|png\.svg)$|panoramio|map|diagram|chart|sign|logo|coat of arms/i;

const haversine = (a, b) => {
  const R = 6371000;
  const rad = Math.PI / 180;
  const dLat = (b.lat - a.lat) * rad;
  const dLng = (b.lng - a.lng) * rad;
  const x = Math.sin(dLat / 2) ** 2 +
    Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(x)));
};

const stripHtml = (s) => (s || '').replace(/<[^>]*>/g, '').trim();

async function fetchNearby(lat, lng, radius) {
  const params = new URLSearchParams({
    action: 'query', generator: 'geosearch',
    ggsprimary: 'all', ggsnamespace: '6', ggsradius: String(radius),
    ggscoord: `${lat}|${lng}`, ggslimit: '50',
    prop: 'imageinfo|coordinates',
    iiprop: 'url|size|extmetadata', iiurlwidth: '1280',
    format: 'json', origin: '*',
  });
  const res = await fetch(`${API}?${params}`);
  if (!res.ok) throw new Error(`Could not load nearby photos (${res.status}).`);
  const pages = Object.values((await res.json()).query?.pages ?? {});
  return pages.map((p) => {
    const info = p.imageinfo?.[0];
    const coord = p.coordinates?.[0];
    if (!info || !coord || info.width / info.height < MIN_RATIO) return null;
    const title = p.title.replace(/^File:/, '');
    if (SKIP.test(title)) return null;
    const meta = info.extmetadata ?? {};
    return {
      title,
      url: info.thumburl || info.url,
      page: 'https://commons.wikimedia.org/wiki/' + encodeURIComponent(p.title.replace(/ /g, '_')),
      lat: coord.lat,
      lng: coord.lon,
      credit: stripHtml(meta.Artist?.value) || 'Wikimedia Commons contributor',
      license: stripHtml(meta.LicenseShortName?.value) || 'CC',
    };
  }).filter(Boolean).map((p) => ({ ...p, dist: haversine({ lat, lng }, p) }))
    .sort((a, b) => a.dist - b.dist);
}

// Pick a chain of nearby viewpoints: start closest to the place, then step to
// nearby photos so consecutive viewpoints are actually close to each other.
function buildWalk(shots, place) {
  const chain = [];
  const used = new Set();
  let here = { lat: place.lat, lng: place.lng };
  const remaining = [...shots];
  while (remaining.length && chain.length < 12) {
    let best = 0;
    let bestScore = Infinity;
    for (let i = 0; i < remaining.length; i++) {
      const s = remaining[i];
      const score = haversine(here, s) + (used.has(s.title) ? 1e9 : 0);
      if (score < bestScore) { bestScore = score; best = i; }
    }
    const [next] = remaining.splice(best, 1);
    chain.push(next);
    used.add(next.title);
    here = next;
  }
  return chain;
}

// Returns { stop } — first-person walking video with a photo-viewpoint fallback.
export function startWalk(container, place, { onNote, onPosition } = {}) {
  const ids = place.walkIds ?? [];
  if (ids.length) {
    const wrap = document.createElement('div');
    wrap.className = 'walk';
    const frame = document.createElement('div');
    frame.className = 'walk-video';
    const bar = document.createElement('div');
    bar.className = 'walk-bar';
    const look = document.createElement('button');
    look.type = 'button';
    look.textContent = 'Look around (photos)';
    const note = document.createElement('span');
    note.textContent = 'Recorded first-person walking tour, not live';
    let switchBtn;
    bar.append(look, note);
    wrap.append(frame, bar);
    container.replaceChildren(wrap);

    let child;
    let phase = 'video';
    const stop = () => { child?.stop?.(); child = undefined; };

    function playVideo() {
      stop();
      phase = 'video';
      look.textContent = 'Look around (photos)';
      note.textContent = 'Recorded first-person walking tour, not live';
      onNote?.('Walk mode: recorded first-person walking tour, not live.');
      const iframe = document.createElement('iframe');
      iframe.src = `https://www.youtube.com/embed/${ids[0]}?autoplay=1&mute=1&playsinline=1&rel=0&modestbranding=1`;
      iframe.allow = 'autoplay; encrypted-media; fullscreen';
      iframe.allowFullscreen = true;
      iframe.title = `Walking tour near ${place.name}`;
      frame.replaceChildren(iframe);
      if (ids.length > 1) {
        switchBtn ??= (() => {
          const b = document.createElement('button');
          b.type = 'button';
          b.className = 'walk-next-video';
          b.textContent = 'Another walk →';
          let at = 0;
          b.onclick = () => {
            at = (at + 1) % ids.length;
            iframe.src = `https://www.youtube.com/embed/${ids[at]}?autoplay=1&mute=1&playsinline=1&rel=0&modestbranding=1`;
          };
          bar.append(b);
          return b;
        })();
        switchBtn.hidden = false;
      }
    }

    look.onclick = () => {
      if (phase === 'video') {
        phase = 'photos';
        look.textContent = 'Back to walking video';
        note.textContent = 'Recorded ground-level photos, not live';
        if (switchBtn) switchBtn.hidden = true;
        child = startPhotos(frame, place, { onNote, onPosition });
      } else playVideo();
    };
    playVideo();
    return { stop };
  }
  // No pinned walking video: go straight to interactive photo viewpoints.
  const holder = document.createElement('div');
  holder.className = 'walk-frame-holder';
  container.replaceChildren(holder);
  return startPhotos(holder, place, { onNote, onPosition });
}

function startPhotos(container, place, { onNote, onPosition } = {}) {
  const wrap = document.createElement('div');
  wrap.className = 'walk';
  wrap.innerHTML = `
    <div class="walk-frame">
      <img class="walk-photo" alt="" draggable="false">
      <div class="walk-loading">Finding nearby ground-level views…</div>
      <div class="walk-hud">
        <button class="walk-step" type="button" title="Step forward (W or →)">Step forward →</button>
        <button class="walk-back" type="button" title="Previous view (S or ←)">← Back</button>
        <span class="walk-count"></span>
      </div>
      <div class="walk-credit"></div>
    </div>
    <p class="walk-hint">Drag to look around · W / → to step forward · S / ← to go back · Recorded photos, not live</p>
  `;
  container.replaceChildren(wrap);

  const img = wrap.querySelector('.walk-photo');
  const loading = wrap.querySelector('.walk-loading');
  const count = wrap.querySelector('.walk-count');
  const credit = wrap.querySelector('.walk-credit');
  const frame = wrap.querySelector('.walk-frame');

  let shots = [];
  let index = 0;
  let gone = false;
  let zoom = 1.12;
  let panX = 0;
  let panY = 0;
  let drag = null;

  function render() {
    const s = shots[index];
    if (!s) return;
    img.src = s.url;
    img.alt = `${s.title} — ground-level view near ${place.name}`;
    panX = 0;
    panY = 0;
    zoom = 1.12;
    applyTransform();
    count.textContent = `${index + 1} / ${shots.length} · ${Math.round(s.dist)} m from centre`;
    credit.replaceChildren('Photo: ', Object.assign(document.createElement('a'), {
      href: s.page, target: '_blank', rel: 'noopener', textContent: s.title,
    }), ` · ${s.credit} · ${s.license} · Wikimedia Commons`);
    onPosition?.(s);
  }

  function applyTransform() {
    img.style.transform = `translate(${panX}px, ${panY}px) scale(${zoom})`;
  }

  function step(delta) {
    if (!shots.length) return;
    index = Math.min(shots.length - 1, Math.max(0, index + delta));
    render();
  }

  function onKey(event) {
    if (gone) return;
    const k = event.key.toLowerCase();
    if (k === 'w' || k === 'arrowright' || k === 'arrowup') { event.preventDefault(); step(1); }
    else if (k === 's' || k === 'arrowleft' || k === 'arrowdown') { event.preventDefault(); step(-1); }
  }
  window.addEventListener('keydown', onKey);

  wrap.querySelector('.walk-step').onclick = () => step(1);
  wrap.querySelector('.walk-back').onclick = () => step(-1);
  frame.onpointerdown = (e) => {
    if (e.target.closest('button, a')) return;
    drag = { x: e.clientX, y: e.clientY, panX, panY };
    frame.setPointerCapture(e.pointerId);
  };
  frame.onpointermove = (e) => {
    if (!drag) return;
    panX = Math.max(-260, Math.min(260, drag.panX + (e.clientX - drag.x)));
    panY = Math.max(-160, Math.min(160, drag.panY + (e.clientY - drag.y)));
    applyTransform();
  };
  frame.onpointerup = () => { drag = null; };
  frame.onpointercancel = () => { drag = null; };
  frame.onwheel = (e) => {
    e.preventDefault();
    zoom = Math.max(1, Math.min(2.4, zoom - Math.sign(e.deltaY) * 0.12));
    applyTransform();
  };

  (async () => {
    for (const radius of RADII) {
      if (gone) return;
      try {
        const found = await fetchNearby(place.lat, place.lng, radius);
        if (found.length >= 3) {
          shots = buildWalk(found, place);
          loading.hidden = true;
          render();
          onNote?.(`Walk mode: recorded ground-level photos within ${radius / 1000} km (not live).`);
          return;
        }
      } catch (error) {
        if (gone) return;
        loading.textContent = error.message;
        return;
      }
    }
    if (gone) return;
    loading.textContent = 'No nearby ground-level photos found for this place.';
    wrap.querySelector('.walk-hud').hidden = true;
    wrap.querySelector('.walk-hint').hidden = true;
    onNote?.('Walk mode: no nearby street-level photos on Wikimedia Commons for this place.');
  })();

  return {
    stop() {
      gone = true;
      window.removeEventListener('keydown', onKey);
    },
  };
}

