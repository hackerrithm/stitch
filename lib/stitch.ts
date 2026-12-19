import { customImage, octagons, patternFields, snow, sparkles, squares, type Paint } from './patterns';

export type Values = Record<string, string | number>;
export type Field = { key: string; label: string } & (
  | { type: 'color'; value: string; min?: never; max?: never }
  | { type: 'range'; value: number; min: number; max: number }
);
type Background = {
  label: string;
  fields: Field[];
  paint: Paint;
};
export type BackgroundId = 'gradient' | 'solid' | 'octagons' | 'squares' | 'snow' | 'sparkles' | 'image' | 'none'; // add new ids here
export type Picture = { id: string; img: HTMLImageElement };
export type Options = {
  direction: 'vertical' | 'horizontal';
  gap: number;
  padding: number;
  radius: number;
  match: boolean;
  background: BackgroundId;
};

// To add a background type: add an entry with a label, fields and a paint function.
export const BACKGROUNDS: Record<BackgroundId, Background> = {
  gradient: {
    label: 'Gradient',
    fields: [
      { key: 'from', label: 'Start', type: 'color', value: '#5b6cff' },
      { key: 'to', label: 'End', type: 'color', value: '#ff8a7a' },
      { key: 'angle', label: 'Angle', type: 'range', min: 0, max: 360, value: 135 },
    ],
    paint(ctx, w, h, { from, to, angle }) {
      const a = (Number(angle) * Math.PI) / 180;
      const x = Math.sin(a), y = -Math.cos(a);
      const half = (Math.abs(w * x) + Math.abs(h * y)) / 2;
      const g = ctx.createLinearGradient(w / 2 - x * half, h / 2 - y * half, w / 2 + x * half, h / 2 + y * half);
      g.addColorStop(0, String(from));
      g.addColorStop(1, String(to));
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
    },
  },
  solid: {
    label: 'Solid',
    fields: [{ key: 'color', label: 'Color', type: 'color', value: '#e8eaf2' }],
    paint(ctx, w, h, { color }) {
      ctx.fillStyle = String(color);
      ctx.fillRect(0, 0, w, h);
    },
  },
  octagons: { label: 'Octagons', fields: patternFields('#14213d', '#8ecae6', 70), paint: octagons },
  squares: { label: 'Squares', fields: patternFields('#fdf0d5', '#c1121f', 56), paint: squares },
  snow: { label: 'Snow', fields: patternFields('#0b1d3a', '#e8f4ff', 90), paint: snow },
  sparkles: { label: 'Sparkles', fields: patternFields('#1a1038', '#c4b5fd', 80), paint: sparkles },
  image: { label: 'Your image', fields: [{ key: 'dim', label: 'Darken', type: 'range', min: 0, max: 80, value: 0 }], paint: customImage },
  none: { label: 'Transparent', fields: [], paint() {} },
};

export type Frame = { width: number; height: number; items: { id: string; img: HTMLImageElement; x: number; y: number; w: number; h: number; a: number }[] };
export type Layout = Frame & { vertical: boolean; seams: number[] };
export type Info = ReturnType<typeof draw> & { fullW: number; fullH: number; vertical: boolean; seams: number[] };
type Style = { radius: number; background: BackgroundId; values: Values; bgImage?: HTMLImageElement | null };

export function layout(images: Picture[], { direction, gap, padding, match }: Options): Layout {
  const vertical = direction === 'vertical';
  // "match" gives every image the same width (vertical) or height (horizontal), never upscaling.
  const target = Math.min(...images.map(({ img }) => (vertical ? img.naturalWidth : img.naturalHeight)));
  const sizes = images.map(({ id, img }) => {
    const k = match ? target / (vertical ? img.naturalWidth : img.naturalHeight) : 1;
    return { id, img, w: img.naturalWidth * k, h: img.naturalHeight * k };
  });
  const main = sizes.reduce((n, s) => n + (vertical ? s.h : s.w), 0) + gap * (sizes.length - 1);
  const cross = Math.max(...sizes.map((s) => (vertical ? s.w : s.h)));
  const width = (vertical ? cross : main) + padding * 2;
  const height = (vertical ? main : cross) + padding * 2;
  let offset = padding;
  const items = sizes.map((s) => {
    const x = vertical ? padding + (cross - s.w) / 2 : offset;
    const y = vertical ? offset : padding + (cross - s.h) / 2;
    offset += (vertical ? s.h : s.w) + gap;
    return { ...s, x, y, a: 1 };
  });
  const seams = items.slice(0, -1).map((it) => ((vertical ? it.y + it.h : it.x + it.w) + gap / 2) / (vertical ? height : width));
  return { width, height, items, vertical, seams };
}

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

// A frame part-way between two layouts: images present in both glide, new ones fade in.
export function mix(from: Frame, to: Frame, t: number): Frame {
  const e = 1 - Math.pow(1 - t, 3);
  const before = new Map(from.items.map((i) => [i.id, i]));
  return {
    width: lerp(from.width, to.width, e),
    height: lerp(from.height, to.height, e),
    items: to.items.map((i) => {
      const p = before.get(i.id);
      return p ? { ...i, x: lerp(p.x, i.x, e), y: lerp(p.y, i.y, e), w: lerp(p.w, i.w, e), h: lerp(p.h, i.h, e) } : { ...i, a: e };
    }),
  };
}

export function draw(canvas: HTMLCanvasElement, { width, height, items }: Frame, { radius, background, values, bgImage }: Style) {
  // Browsers fail silently on very large canvases, so scale down if needed.
  const scale = Math.min(1, 16000 / Math.max(width, height), Math.sqrt(16e6 / (width * height)));
  canvas.width = Math.round(width * scale);
  canvas.height = Math.round(height * scale);
  const ctx = canvas.getContext('2d')!;
  ctx.scale(scale, scale);
  ctx.imageSmoothingQuality = 'high';
  BACKGROUNDS[background].paint(ctx, width, height, values, bgImage);
  for (const { img, x, y, w, h, a } of items) {
    ctx.save();
    ctx.globalAlpha = a;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, radius);
    ctx.clip();
    ctx.drawImage(img, x, y, w, h);
    ctx.restore();
  }
  return { width: canvas.width, height: canvas.height, scaled: scale < 1 };
}
