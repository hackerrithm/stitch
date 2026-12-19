import type { Field } from './stitch';

export type Paint = (ctx: CanvasRenderingContext2D, w: number, h: number, v: Record<string, string | number>, img?: HTMLImageElement | null) => void;

// Seeded so a pattern is identical on every redraw and in the exported file.
function rng(seed: number) {
  let a = (seed * 2654435761) >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const patternFields = (bg: string, ink: string, size: number): Field[] => [
  { key: 'bg', label: 'Background', type: 'color', value: bg },
  { key: 'ink', label: 'Shapes', type: 'color', value: ink },
  { key: 'size', label: 'Size', type: 'range', min: 12, max: 240, value: size },
  { key: 'seed', label: 'Shuffle', type: 'range', min: 1, max: 99, value: 7 },
];

function start(ctx: CanvasRenderingContext2D, w: number, h: number, v: Record<string, string | number>) {
  ctx.fillStyle = String(v.bg);
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = ctx.strokeStyle = String(v.ink);
  return { s: Number(v.size), r: rng(Number(v.seed)) };
}

export const octagons: Paint = (ctx, w, h, v) => {
  const { s, r } = start(ctx, w, h, v);
  const c = s * 0.2929;
  ctx.lineWidth = Math.max(1, s / 40);
  for (let y = -s; y < h + s; y += s) {
    for (let x = -s; x < w + s; x += s) {
      ctx.beginPath();
      ctx.moveTo(x + c, y); ctx.lineTo(x + s - c, y); ctx.lineTo(x + s, y + c); ctx.lineTo(x + s, y + s - c);
      ctx.lineTo(x + s - c, y + s); ctx.lineTo(x + c, y + s); ctx.lineTo(x, y + s - c); ctx.lineTo(x, y + c);
      ctx.closePath();
      ctx.globalAlpha = 0.06 + r() * 0.16; ctx.fill();
      ctx.globalAlpha = 0.3; ctx.stroke();
    }
  }
  ctx.globalAlpha = 1;
};

export const squares: Paint = (ctx, w, h, v) => {
  const { s, r } = start(ctx, w, h, v);
  const gap = s * 0.14;
  for (let y = 0; y < h; y += s) {
    for (let x = 0; x < w; x += s) {
      if (r() < 0.2) continue;
      ctx.globalAlpha = 0.06 + r() * 0.3;
      ctx.beginPath(); ctx.roundRect(x + gap / 2, y + gap / 2, s - gap, s - gap, s * 0.12); ctx.fill();
    }
  }
  ctx.globalAlpha = 1;
};

export const snow: Paint = (ctx, w, h, v) => {
  const { s, r } = start(ctx, w, h, v);
  ctx.lineCap = 'round';
  const n = Math.min(1500, Math.round((w * h) / (s * s * 5)));
  for (let i = 0; i < n; i++) {
    const size = s * (0.2 + r() * 0.5);
    ctx.save();
    ctx.translate(r() * w, r() * h);
    ctx.rotate(r() * Math.PI);
    ctx.globalAlpha = 0.25 + r() * 0.55;
    ctx.lineWidth = Math.max(1, size / 12);
    for (let a = 0; a < 6; a++) {
      ctx.rotate(Math.PI / 3);
      ctx.beginPath();
      ctx.moveTo(0, 0); ctx.lineTo(0, -size);
      ctx.moveTo(-size * 0.28, -size * 0.8); ctx.lineTo(0, -size * 0.55); ctx.lineTo(size * 0.28, -size * 0.8);
      ctx.stroke();
    }
    ctx.restore();
  }
  ctx.globalAlpha = 1;
};

// The four-point "sparkle" used for AI features: concave sides pulled toward the center.
function sparkle(ctx: CanvasRenderingContext2D, x: number, y: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x, y - r);
  ctx.quadraticCurveTo(x, y, x + r, y); ctx.quadraticCurveTo(x, y, x, y + r);
  ctx.quadraticCurveTo(x, y, x - r, y); ctx.quadraticCurveTo(x, y, x, y - r);
  ctx.closePath(); ctx.fill();
}

export const sparkles: Paint = (ctx, w, h, v) => {
  const { s, r } = start(ctx, w, h, v);
  const n = Math.min(600, Math.round((w * h) / (s * s * 6)));
  for (let i = 0; i < n; i++) {
    const x = r() * w, y = r() * h, big = s * (0.2 + r() * r() * 0.7);
    ctx.globalAlpha = 0.3 + r() * 0.65;
    sparkle(ctx, x, y, big);
    if (r() < 0.35) { sparkle(ctx, x + big * 1.1, y - big * 0.9, big * 0.42); sparkle(ctx, x + big * 0.9, y + big * 1.2, big * 0.28); }
  }
  ctx.globalAlpha = 1;
};

export const customImage: Paint = (ctx, w, h, v, img) => {
  if (!img) { ctx.fillStyle = '#808080'; ctx.fillRect(0, 0, w, h); return; }
  const k = Math.max(w / img.naturalWidth, h / img.naturalHeight);
  const iw = img.naturalWidth * k, ih = img.naturalHeight * k;
  ctx.drawImage(img, (w - iw) / 2, (h - ih) / 2, iw, ih);
  if (Number(v.dim) > 0) { ctx.fillStyle = `rgba(0,0,0,${Number(v.dim) / 100})`; ctx.fillRect(0, 0, w, h); }
};
