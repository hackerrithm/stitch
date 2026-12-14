'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { BACKGROUNDS, render, type BackgroundId, type Options, type Picture, type Values } from '../lib/stitch';

const defaults = Object.fromEntries(
  Object.entries(BACKGROUNDS).map(([id, b]) => [id, Object.fromEntries(b.fields.map((f) => [f.key, f.value]))])
) as Record<BackgroundId, Values>;

export default function Home() {
  const [images, setImages] = useState<Picture[]>([]);
  const [opts, setOpts] = useState<Options>({ direction: 'vertical', gap: 24, padding: 64, radius: 12, match: true, background: 'gradient' });
  const [values, setValues] = useState(defaults);
  const [info, setInfo] = useState<ReturnType<typeof render> | null>(null);
  const [status, setStatus] = useState('');
  const canvas = useRef<HTMLCanvasElement>(null);
  const set = <K extends keyof Options>(key: K, value: Options[K]) => setOpts((o) => ({ ...o, [key]: value }));

  const add = useCallback(async (files: Iterable<File>) => {
    const loaded = await Promise.all(
      [...files].filter((f) => f.type.startsWith('image/')).map(async (file) => {
        const img = new Image();
        img.src = URL.createObjectURL(file);
        try { await img.decode(); } catch { return null; }
        return { id: crypto.randomUUID(), img };
      })
    );
    const ok = loaded.filter((p): p is Picture => p !== null);
    setImages((list) => [...list, ...ok]);
    setStatus(ok.length ? '' : 'No readable image found. Try a PNG, JPG or WebP.');
  }, []);

  useEffect(() => {
    const onPaste = (e: ClipboardEvent) => add(e.clipboardData?.files ?? []);
    const onDrag = (e: DragEvent) => e.preventDefault();
    const onDrop = (e: DragEvent) => { e.preventDefault(); add(e.dataTransfer?.files ?? []); };
    window.addEventListener('paste', onPaste);
    window.addEventListener('dragover', onDrag);
    window.addEventListener('drop', onDrop);
    return () => {
      window.removeEventListener('paste', onPaste);
      window.removeEventListener('dragover', onDrag);
      window.removeEventListener('drop', onDrop);
    };
  }, [add]);

  useEffect(() => {
    if (images.length && canvas.current) setInfo(render(canvas.current, images, { ...opts, values: values[opts.background] }));
  }, [images, opts, values]);

  const move = (i: number, by: number) => setImages((list) => {
    const next = [...list];
    [next[i], next[i + by]] = [next[i + by], next[i]];
    return next;
  });
  const remove = (item: Picture) => {
    URL.revokeObjectURL(item.img.src);
    setImages((list) => list.filter((x) => x.id !== item.id));
  };

  const toBlob = () => new Promise<Blob>((res, rej) =>
    canvas.current!.toBlob((b) => (b ? res(b) : rej(new Error('Export failed'))), 'image/png'));

  async function download() {
    try {
      const url = URL.createObjectURL(await toBlob());
      const a = Object.assign(document.createElement('a'), { href: url, download: 'stitched.png' });
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch { setStatus('Could not export. Try fewer or smaller images.'); }
  }

  async function copy() {
    try {
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': toBlob() })]);
      setStatus('Image copied');
    } catch { setStatus('This browser blocked copying. Use Download instead.'); }
  }

  const slider = (label: string, key: 'gap' | 'padding' | 'radius', max: number) => (
    <label>{label}<span>{opts[key]}px</span>
      <input type="range" min="0" max={max} value={opts[key]} onChange={(e) => set(key, Number(e.target.value))} />
    </label>
  );

  const choice = <K extends 'direction' | 'background'>(key: K, items: [Options[K], string][]) => (
    <div className="choice">
      {items.map(([id, label]) => (
        <button key={id} aria-pressed={opts[key] === id} onClick={() => set(key, id)}>{label}</button>
      ))}
    </div>
  );

  return (
    <main>
      <aside>
        <h1>Stitch</h1>
        <label className="picker">
          Choose images
          <input type="file" accept="image/*" multiple onChange={(e) => { add(e.target.files ?? []); e.target.value = ''; }} />
        </label>
        <p>Or paste with Ctrl/⌘ V, or drop files anywhere.</p>

        {images.length > 0 && (
          <ol>
            {images.map((item, i) => (
              <li key={item.id}>
                <img src={item.img.src} alt={`Image ${i + 1}`} />
                <button aria-label="Move earlier" disabled={i === 0} onClick={() => move(i, -1)}>↑</button>
                <button aria-label="Move later" disabled={i === images.length - 1} onClick={() => move(i, 1)}>↓</button>
                <button aria-label="Remove" onClick={() => remove(item)}>✕</button>
              </li>
            ))}
          </ol>
        )}

        <h2>Layout</h2>
        {choice('direction', [['vertical', 'Stacked'], ['horizontal', 'Side by side']])}
        <label className="check">
          <input type="checkbox" checked={opts.match} onChange={(e) => set('match', e.target.checked)} />
          Match image sizes
        </label>
        {slider('Gap', 'gap', 200)}
        {slider('Padding', 'padding', 300)}
        {slider('Corner radius', 'radius', 60)}

        <h2>Background</h2>
        {choice('background', (Object.keys(BACKGROUNDS) as BackgroundId[]).map((id) => [id, BACKGROUNDS[id].label]))}
        {BACKGROUNDS[opts.background].fields.map((f) => (
          <label key={f.key}>{f.label}
            <input type={f.type} min={f.min} max={f.max} value={values[opts.background][f.key]}
              onChange={(e) => setValues((v) => ({ ...v, [opts.background]: { ...v[opts.background], [f.key]: e.target.value } }))} />
          </label>
        ))}
      </aside>

      <section>
        {images.length ? (
          <>
            <div className="bar">
              <span role="status">{status || (info && `${info.width} × ${info.height}${info.scaled ? ' (scaled to fit browser limits)' : ''}`)}</span>
              <button onClick={() => { images.forEach((x) => URL.revokeObjectURL(x.img.src)); setImages([]); setStatus(''); }}>Clear all</button>
              <button onClick={copy}>Copy image</button>
              <button className="primary" onClick={download}>Download PNG</button>
            </div>
            <canvas ref={canvas} />
          </>
        ) : (
          <div className="empty">
            <h2>Paste a screenshot to start</h2>
            <p role="status">{status || 'Your images stay on this device.'}</p>
          </div>
        )}
      </section>
    </main>
  );
}
