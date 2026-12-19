// Hero animation: three screenshots are laced together by a needle, pulled tight,
// framed by a backdrop and presented. Pure function of time, so it is easy to loop or freeze.
export const HERO_W = 1000;
export const HERO_H = 520;
export const LOOP = 8.2;
export type HeroColors = { accent: string; fill: string; text: string };

const clamp = (x: number) => Math.min(1, Math.max(0, x));
const seg = (t: number, a: number, b: number) => clamp((t - a) / (b - a));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const inOut = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
const out = (x: number) => 1 - Math.pow(1 - x, 3);
const back = (x: number) => 1 + 2.70158 * Math.pow(x - 1, 3) + 1.70158 * Math.pow(x - 1, 2);
const W1 = [1.0, 2.4], W2 = [2.85, 4.25], PTS = 10, CH = 330;

export function drawHero(ctx: CanvasRenderingContext2D, imgs: HTMLImageElement[], t: number, c: HeroColors) {
  if (imgs.length < 3) return;
  const cw = imgs.map((i) => (CH * i.naturalWidth) / i.naturalHeight);
  const L = inOut(seg(t, 7.1, 7.8));

  const geo = (tt: number) => {
    const g = [lerp(150, 14, inOut(seg(tt, W1[0], W1[1]))), lerp(150, 14, inOut(seg(tt, W2[0], W2[1])))];
    const total = cw[0] + cw[1] + cw[2] + g[0] + g[1];
    const x0 = (HERO_W - total) / 2;
    return { g, total, x0, y0: (HERO_H - CH) / 2 - 6 + Math.sin(tt * 1.6) * 3 * seg(tt, 4.6, 5.2), xs: [x0, x0 + cw[0] + g[0], x0 + cw[0] + g[0] + cw[1] + g[1]] };
  };
  // Lacing points on seam k: they alternate between the two card edges, top to bottom.
  const P = (k: number, j: number, tt: number) => {
    const { xs, y0 } = geo(tt);
    return { x: j % 2 === 0 ? xs[k] + cw[k] - 10 : xs[k + 1] + 10, y: y0 + 16 + (j * (CH - 32)) / (PTS - 1) };
  };
  const seamPoint = (k: number, tt: number) => {
    const s = clamp(seg(tt, k ? W2[0] : W1[0], k ? W2[1] : W1[1])) * (PTS - 1);
    const j = Math.min(PTS - 2, Math.floor(s)), f = s - j;
    const a = P(k, j, tt), b = P(k, j + 1, tt);
    return { x: lerp(a.x, b.x, f), y: lerp(a.y, b.y, f) - 12 * Math.sin(Math.PI * f), j: s >= PTS - 1 ? PTS - 1 : j, f, s };
  };
  const arc = (a: { x: number; y: number }, b: { x: number; y: number }, u: number, lift: number) => ({ x: lerp(a.x, b.x, u), y: lerp(a.y, b.y, u) - lift * Math.sin(Math.PI * u) });
  const needle = (tt: number) => {
    if (tt < 0.55 || tt > 4.85) return null;
    if (tt < W1[0]) return arc({ x: -80, y: -60 }, P(0, 0, tt), inOut(seg(tt, 0.55, W1[0])), 60);
    if (tt <= W1[1]) return seamPoint(0, tt);
    if (tt < W2[0]) return arc(P(0, PTS - 1, tt), P(1, 0, tt), inOut(seg(tt, W1[1], W2[0])), 50);
    if (tt <= W2[1]) return seamPoint(1, tt);
    return arc(P(1, PTS - 1, tt), { x: HERO_W + 120, y: -80 }, inOut(seg(tt, W2[1], 4.85)), 40);
  };

  const { total, x0, y0, xs } = geo(t);

  // Backdrop
  const R = out(seg(t, 4.6, 5.3)) * (1 - L);
  if (R > 0.01) {
    ctx.save();
    ctx.globalAlpha = R;
    const cx = HERO_W / 2, cy = y0 + CH / 2, s = 0.94 + 0.06 * R;
    ctx.translate(cx, cy); ctx.scale(s, s); ctx.translate(-cx, -cy);
    const gr = ctx.createLinearGradient(x0 - 44, y0 - 44, x0 + total + 44, y0 + CH + 44);
    gr.addColorStop(0, '#5b6cff'); gr.addColorStop(1, '#ff8a7a');
    ctx.fillStyle = gr;
    ctx.beginPath(); ctx.roundRect(x0 - 44, y0 - 44, total + 88, CH + 88, 24); ctx.fill();
    ctx.restore();
  }

  // Screenshots
  imgs.slice(0, 3).forEach((img, i) => {
    const E = out(seg(t, 0.05 + i * 0.12, 0.85 + i * 0.12));
    const rot = ([-10, 7, -6][i] * (1 - E) * Math.PI) / 180;
    const x = xs[i] + [-220, 0, 220][i] * (1 - E) + [-120, 0, 120][i] * L;
    const y = y0 + 140 * (1 - E) + 60 * L;
    const s = 0.85 + 0.15 * E;
    ctx.save();
    ctx.globalAlpha = E * (1 - L);
    ctx.translate(x + cw[i] / 2, y + CH / 2); ctx.rotate(rot); ctx.scale(s, s);
    ctx.shadowColor = 'rgba(0,0,0,.28)'; ctx.shadowBlur = 24; ctx.shadowOffsetY = 8;
    ctx.beginPath(); ctx.roundRect(-cw[i] / 2, -CH / 2, cw[i], CH, 16);
    ctx.fillStyle = '#fff'; ctx.fill();
    ctx.shadowColor = 'transparent';
    ctx.clip();
    ctx.drawImage(img, -cw[i] / 2, -CH / 2, cw[i], CH);
    ctx.restore();
  });

  // Thread
  const threadAlpha = 1 - out(seg(t, 4.8, 5.3));
  if (threadAlpha > 0.01) {
    ctx.save();
    ctx.globalAlpha = threadAlpha; ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    for (const k of [0, 1]) {
      const sp = seamPoint(k, Math.max(t, 0));
      const done = t >= (k ? W2[0] : W1[0]);
      if (!done) continue;
      const pts = Array.from({ length: sp.j + 1 }, (_, j) => P(k, j, t));
      if (sp.s < PTS - 1) pts.push({ x: sp.x, y: sp.y });
      for (const [w, col] of [[5.5, 'rgba(0,0,0,.35)'], [3, c.accent]] as const) {
        ctx.beginPath(); pts.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
        ctx.lineWidth = w; ctx.strokeStyle = col; ctx.stroke();
      }
    }
    ctx.restore();
  }

  // Needle
  const n0 = needle(t);
  if (n0) {
    const n1 = needle(t + 0.02) ?? n0;
    const ang = Math.hypot(n1.x - n0.x, n1.y - n0.y) > 0.01 ? Math.atan2(n1.y - n0.y, n1.x - n0.x) : 0.8;
    ctx.save();
    ctx.translate(n0.x, n0.y); ctx.rotate(ang); ctx.lineCap = 'round';
    for (const [w, col] of [[5.5, 'rgba(0,0,0,.4)'], [3.2, '#eef0f6']] as const) {
      ctx.beginPath(); ctx.moveTo(-72, 0); ctx.lineTo(0, 0); ctx.lineWidth = w; ctx.strokeStyle = col; ctx.stroke();
    }
    ctx.fillStyle = 'rgba(0,0,0,.65)'; ctx.beginPath(); ctx.ellipse(-64, 0, 6, 1.6, 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  // Result label
  const lb = seg(t, 5.2, 5.7);
  if (lb > 0 && L < 1) {
    const s = back(lb), cy = y0 + CH + 44 + 40 + 8 * (1 - lb);
    ctx.save();
    ctx.globalAlpha = clamp(lb * 2) * (1 - L);
    ctx.translate(HERO_W / 2, cy); ctx.scale(s, s);
    ctx.font = '600 15px system-ui, sans-serif';
    const label = 'stitched.png  ·  ready to share', w = ctx.measureText(label).width + 36;
    ctx.fillStyle = c.fill; ctx.beginPath(); ctx.roundRect(-w / 2, -17, w, 34, 17); ctx.fill();
    ctx.fillStyle = c.text; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(label, 0, 1);
    ctx.restore();
  }
}
