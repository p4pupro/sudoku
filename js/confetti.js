/**
 * Canvas confetti burst — ~3s duration.
 */
export function runConfetti(canvas, durationMs = 3200) {
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const w = (canvas.width = Math.floor(canvas.offsetWidth * dpr));
  const h = (canvas.height = Math.floor(canvas.offsetHeight * dpr));
  canvas.style.width = `${canvas.offsetWidth}px`;
  canvas.style.height = `${canvas.offsetHeight}px`;
  ctx.scale(dpr, dpr);
  const W = canvas.offsetWidth;
  const H = canvas.offsetHeight;

  const colors = [
    '#EF4444',
    '#3B82F6',
    '#10B981',
    '#F59E0B',
    '#8B5CF6',
    '#EC4899',
    '#FF6B6B',
    '#7C3AED',
  ];
  const n = 100;
  const parts = Array.from({ length: n }, () => ({
    x: W / 2 + (Math.random() - 0.5) * 80,
    y: H / 3 + Math.random() * 40,
    vx: (Math.random() - 0.5) * 10,
    vy: -Math.random() * 12 - 4,
    g: 0.25 + Math.random() * 0.15,
    rot: Math.random() * Math.PI * 2,
    vr: (Math.random() - 0.5) * 0.3,
    s: 4 + Math.random() * 8,
    c: colors[(Math.random() * colors.length) | 0],
    life: 1,
  }));

  const start = performance.now();

  function frame(now) {
    const t = now - start;
    ctx.clearRect(0, 0, W, H);
    const wind = Math.sin(t * 0.002) * 0.15;
    for (const p of parts) {
      p.vy += p.g;
      p.vx += wind;
      p.x += p.vx;
      p.y += p.vy;
      p.rot += p.vr;
      p.life = Math.max(0, 1 - t / durationMs);
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.globalAlpha = p.life * 0.9;
      ctx.fillStyle = p.c;
      ctx.fillRect(-p.s / 2, -p.s / 2, p.s, p.s * 0.6);
      ctx.restore();
    }
    if (t < durationMs) {
      requestAnimationFrame(frame);
    } else {
      ctx.clearRect(0, 0, W, H);
    }
  }

  requestAnimationFrame(frame);
}
