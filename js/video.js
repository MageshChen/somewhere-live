import { load, save } from './store.js';

const CACHE_MS = 3 * 60 * 60 * 1000; // saves YouTube search quota

// Returns candidate video ids: live search results first, then the pinned one.
export async function findVideos(place, key) {
  const pinned = place.videoId ? [place.videoId] : [];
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
  new window.YT.Player(target, {
    videoId: id,
    playerVars: { autoplay: 1, mute: 1, playsinline: 1 },
    events: { onError: () => isCurrent() && play(container, rest, isCurrent, onAllFailed) },
  });
}
