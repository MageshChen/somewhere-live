// Generated art for places no camera can reach. Returns a stop function.
export function drawWorld(container, kind) {
  const canvas = document.createElement('canvas');
  canvas.width = 960;
  canvas.height = 540;
  container.replaceChildren(canvas);
  const g = canvas.getContext('2d');
  const stars = Array.from({ length: 250 }, () => ({ x: Math.random() - 0.5, y: Math.random() - 0.5, z: Math.random() }));
  let frame;

  function draw(t) {
    g.fillStyle = kind === 'stars' ? '#05030f' : '#10213f';
    g.fillRect(0, 0, 960, 540);
    if (kind === 'stars') {
      for (const s of stars) {
        s.z -= 0.0025;
        if (s.z <= 0.05) s.z = 1;
        g.fillStyle = `hsl(${200 + s.x * 200} 80% 80%)`;
        g.fillRect(480 + (s.x / s.z) * 480, 270 + (s.y / s.z) * 270, 2 / s.z ** 0.5, 2 / s.z ** 0.5);
      }
    } else {
      for (let layer = 0; layer < 6; layer++) {
        g.fillStyle = `hsl(${190 + layer * 18} 60% ${50 - layer * 6}% / .75)`;
        g.beginPath();
        g.moveTo(0, 540);
        for (let x = 0; x <= 960; x += 20) {
          g.lineTo(x, 220 + layer * 50 + Math.sin(x / 120 + t / 1500 + layer) * 24);
        }
        g.lineTo(960, 540);
        g.fill();
      }
    }
    frame = requestAnimationFrame(draw);
  }
  frame = requestAnimationFrame(draw);
  return () => cancelAnimationFrame(frame);
}
