'use client';

import { useEffect, useRef } from 'react';
import { Icon } from '../lib/icons';
import { drawHero, HERO_H, HERO_W, LOOP, type HeroColors } from '../lib/hero';
import { SAMPLES } from '../lib/samples';

const readColors = (): HeroColors => {
  const s = getComputedStyle(document.documentElement);
  const v = (n: string) => s.getPropertyValue(n).trim();
  return { accent: v('--accent') || '#c2410c', fill: v('--primary') || '#1c1a17', text: v('--on-primary') || '#f3efe6' };
};

export default function Hero({ onBrowse, onSamples }: { onBrowse: () => void; onSamples: () => void }) {
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const cv = canvas.current!;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    cv.width = HERO_W * dpr; cv.height = HERO_H * dpr;
    const ctx = cv.getContext('2d')!;
    const imgs: HTMLImageElement[] = [];
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let colors = readColors(), raf = 0, alive = true;
    const render = (t: number) => { ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, HERO_W, HERO_H); drawHero(ctx, imgs, t, colors); };
    const recolor = () => { colors = readColors(); if (reduce && imgs.length) render(6); };
    const mo = new MutationObserver(recolor);
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    mq.addEventListener('change', recolor);

    Promise.all(SAMPLES.map(async (src) => { const i = new Image(); i.src = src; await i.decode(); return i; })).then((list) => {
      if (!alive) return;
      imgs.push(...list);
      if (reduce) { render(6); return; } // a still frame: stitched result on its backdrop
      const t0 = performance.now();
      const tick = (now: number) => { render(((now - t0) / 1000) % LOOP); raf = requestAnimationFrame(tick); };
      raf = requestAnimationFrame(tick);
    }).catch(() => {});
    return () => { alive = false; cancelAnimationFrame(raf); mo.disconnect(); mq.removeEventListener('change', recolor); };
  }, []);

  return (
    <div className="hero">
      <h1 className="hero-title">
        {'Stitch screenshots into one image.'.split(' ').map((w, i) => <span key={i} style={{ animationDelay: `${i * 70}ms` }}>{w} </span>)}
      </h1>
      <p className="hero-sub">Paste, drop or choose images. Arrange them, add a backdrop, then copy, save or share. Nothing leaves your device.</p>
      <canvas ref={canvas} className="hero-art" aria-hidden="true" />
      <div className="row">
        <button className="primary" onClick={onBrowse}><Icon name="image" />Choose images</button>
        <button onClick={onSamples}><Icon name="sparkles" />Try sample images</button>
      </div>
      <p className="hint">or paste <kbd>Ctrl/⌘ V</kbd> · drop files anywhere · press <kbd>O</kbd></p>
    </div>
  );
}
