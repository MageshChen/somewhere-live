// Generates a soft wind sound in the browser, so no audio file is needed.
let ctx;

export function toggleBreeze() {
  if (ctx) { ctx.close(); ctx = undefined; return false; }
  ctx = new AudioContext();
  const buffer = ctx.createBuffer(1, ctx.sampleRate * 6, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  let last = 0;
  for (let i = 0; i < data.length; i++) {
    last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02; // brown noise
    data[i] = last * 3;
  }
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  source.loop = true;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 500;
  const gain = ctx.createGain();
  gain.gain.value = 0.4;
  const gust = ctx.createOscillator(); // slow rise and fall
  gust.frequency.value = 0.08;
  const depth = ctx.createGain();
  depth.gain.value = 250;
  gust.connect(depth).connect(filter.frequency);
  source.connect(filter).connect(gain).connect(ctx.destination);
  source.start();
  gust.start();
  return true;
}
