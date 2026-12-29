import { load, save } from './store.js';

const CACHE_MS = 3 * 60 * 60 * 1000; // saves YouTube search quota

// Returns candidate video ids: live search results first, then the pinned one.
export async function findVideos(place, key) {
  const pinned = place.videoIds ?? [];
  if (!key) return pinned;
  const cache = load('videoCache', {});
  const hit = cache[place.id];
  if (hit && Date.now() - hit.at < CACHE_MS) return [...hit.ids, ...pinned];

  const params = new URLSearchParams({
    part: 'snippet', type: 'video', eventType: 'live', videoEmbeddable: 'true',
    safeSearch: 'strict', maxResults: '5', q: place.query, key,
  });
  const res = await fetch(`https://www.googleapis.com/youtube/v3/search?${params}`);
  if (!res.ok) throw new Error(`YouTube search failed (${res.status}). Check the key or daily quota.`);
  const ids = (await res.json()).items.map((item) => item.id.videoId);
  cache[place.id] = { at: Date.now(), ids };
  save('videoCache', cache);
  return [...ids, ...pinned];
}

let apiReady;
function youtubeApi() {
  apiReady ??= new Promise((resolve, reject) => {
    window.onYouTubeIframeAPIReady = resolve;
    const script = document.createElement('script');
    script.src = 'https://www.youtube.com/iframe_api';
    script.onerror = () => { apiReady = undefined; reject(new Error('Could not load YouTube.')); };
    document.head.append(script);
  });
  return apiReady;
}

// Plays the first id that works; dead or blocked streams are skipped.
export async function play(container, ids, isCurrent, onAllFailed) {
  await youtubeApi();
  if (!isCurrent()) return;
  const [id, ...rest] = ids;
  if (!id) return onAllFailed();
  const target = document.createElement('div');
  container.replaceChildren(target);
  let started = false;
  let done = false;
  const next = () => {
    if (done) return;
    done = true;
    if (isCurrent()) play(container, rest, isCurrent, onAllFailed);
  };
  // YouTube can show a sign-in check instead of an error; don't wait forever.
  const timer = setTimeout(() => {
    if (started) return;
    try { player.destroy(); } catch { /* not ready yet */ }
    next();
  }, 8000);
  const player = new window.YT.Player(target, {
    videoId: id,
    playerVars: { autoplay: 1, mute: 1, playsinline: 1 },
    events: {
      onReady: (event) => { try { event.target.mute(); event.target.playVideo(); } catch { /* ignore */ } },
      onStateChange: (event) => {
        if (event.data === 1 || event.data === 3) { started = true; clearTimeout(timer); }
      },
      onError: () => { clearTimeout(timer); next(); },
    },
  });
}
