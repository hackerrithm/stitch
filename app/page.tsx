'use client';

import { useCallback, useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { BACKGROUNDS, draw, layout, mix, type BackgroundId, type Frame, type Info, type Options, type Picture, type Values } from '../lib/stitch';
import { Icon, Logo } from '../lib/icons';
import { SAMPLES } from '../lib/samples';
import Hero from './Hero';

type Theme = 'system' | 'light-table' | 'darkroom';
const THEMES: [Theme, string][] = [['system', 'System'], ['light-table', 'Light table'], ['darkroom', 'Darkroom']];
const MP_CAP = 16;
const ICON_FOR: Record<string, string> = { vertical: 'stack', horizontal: 'side' };
const SETTINGS = 'stitch:settings';
const THEME = 'stitch:theme';

const defaultOpts: Options = { direction: 'vertical', gap: 24, padding: 64, radius: 12, match: true, background: 'gradient' };
const defaultValues = Object.fromEntries(
  Object.entries(BACKGROUNDS).map(([id, b]) => [id, Object.fromEntries(b.fields.map((f) => [f.key, f.value]))])
) as Record<BackgroundId, Values>;

function Seam({ at, vertical, gap, label, unit, onGap }: {
  at: number; vertical: boolean; gap: number; label: string; unit: () => number; onGap: (g: number) => void;
}) {
  const start = useRef<{ p: number; g: number; u: number } | null>(null);
  const [drag, setDrag] = useState(false);
  const clamp = (g: number) => Math.max(0, Math.min(200, Math.round(g)));
  const pos = (e: PointerEvent) => (vertical ? e.clientY : e.clientX);
  const keys = vertical ? ['ArrowUp', 'ArrowDown'] : ['ArrowLeft', 'ArrowRight'];
  const onKey = (e: KeyboardEvent) => {
    const step = e.shiftKey ? 10 : 1;
    if (e.key === keys[1] || e.key === 'ArrowRight' || e.key === 'ArrowDown') onGap(clamp(gap + step));
    else if (e.key === keys[0] || e.key === 'ArrowLeft' || e.key === 'ArrowUp') onGap(clamp(gap - step));
    else return;
    e.preventDefault();
  };
  return (
    <div
      role="slider" tabIndex={0} aria-label={label} aria-orientation={vertical ? 'vertical' : 'horizontal'}
      aria-valuemin={0} aria-valuemax={200} aria-valuenow={gap} aria-valuetext={`${gap} pixels`}
      className={`seam ${vertical ? 'v' : 'h'}${drag ? ' drag' : ''}`}
      style={vertical ? { top: `${at * 100}%` } : { left: `${at * 100}%` }}
      onKeyDown={onKey}
      onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); start.current = { p: pos(e), g: gap, u: unit() }; setDrag(true); }}
      onPointerMove={(e) => { if (start.current) onGap(clamp(start.current.g + (pos(e) - start.current.p) / start.current.u)); }}
      onPointerUp={() => { start.current = null; setDrag(false); }}
      onPointerCancel={() => { start.current = null; setDrag(false); }}
    ><b aria-hidden="true">{gap}</b></div>
  );
}

export default function Home() {
  const [images, setImages] = useState<Picture[]>([]);
  const [opts, setOpts] = useState<Options>(defaultOpts);
  const [values, setValues] = useState(defaultValues);
  const [theme, setTheme] = useState<Theme>('system');
  const [info, setInfo] = useState<Info | null>(null);
  const [toasts, setToasts] = useState<{ id: number; text: string; tone: 'info' | 'success' | 'error'; leaving?: boolean }[]>([]);
  const toastId = useRef(0);
  const [busy, setBusy] = useState(false);
  const [over, setOver] = useState(false);
  const [bgImage, setBgImage] = useState<HTMLImageElement | null>(null);
  const [canShare, setCanShare] = useState(false);
  const [ready, setReady] = useState(false);
  const [panel, setPanel] = useState(true);
  const [moving, setMoving] = useState(false);
  const shown = useRef<Frame | null>(null);
  const lastKey = useRef('');
  const canvas = useRef<HTMLCanvasElement>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const actions = useRef({ download: () => {}, copy: () => {} });
  const dismiss = useCallback((id: number) => {
    setToasts((t) => t.map((x) => (x.id === id ? { ...x, leaving: true } : x)));
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 280);
  }, []);
  const notify = useCallback((text: string, tone: 'info' | 'success' | 'error' = 'info') => {
    const id = ++toastId.current;
    setToasts((t) => [...t.slice(-2), { id, text, tone }]);
    setTimeout(() => dismiss(id), tone === 'error' ? 5500 : 3200);
  }, [dismiss]);
  const set = <K extends keyof Options>(key: K, value: Options[K]) => setOpts((o) => ({ ...o, [key]: value }));

  useEffect(() => {
    // Restoring saved settings is client-only state, so it has to be applied after hydration.
    /* eslint-disable react-hooks/set-state-in-effect */
    try {
      const saved = JSON.parse(localStorage.getItem(SETTINGS) ?? 'null');
      if (saved) { setOpts({ ...defaultOpts, ...saved.opts }); setValues({ ...defaultValues, ...saved.values }); setPanel(saved.panel ?? true); }
      const t = localStorage.getItem(THEME);
      if (t === 'light-table' || t === 'darkroom') setTheme(t);
    } catch {}
    setReady(true);
    setCanShare(typeof navigator.canShare === 'function' && navigator.canShare({ files: [new File([''], 'a.png', { type: 'image/png' })] }));
    /* eslint-enable react-hooks/set-state-in-effect */
  }, []);
  useEffect(() => {
    if (!ready) return;
    try { localStorage.setItem(SETTINGS, JSON.stringify({ opts, values, panel })); } catch {}
  }, [ready, opts, values, panel]);
  useEffect(() => {
    if (!ready) return;
    if (theme === 'system') document.documentElement.removeAttribute('data-theme');
    else document.documentElement.dataset.theme = theme;
    try { if (theme === 'system') localStorage.removeItem(THEME); else localStorage.setItem(THEME, theme); } catch {}
  }, [ready, theme]);

  const add = useCallback(async (files: Iterable<File>) => {
    const list = [...files].filter((f) => f.type.startsWith('image/'));
    if (!list.length) { notify('No readable image found. Try a PNG, JPG or WebP.', 'error'); return; }
    setBusy(true);
    const loaded = await Promise.all(list.map(async (file) => {
      const img = new Image();
      img.src = URL.createObjectURL(file);
      try { await img.decode(); } catch { URL.revokeObjectURL(img.src); return null; }
      return { id: crypto.randomUUID(), img };
    }));
    const ok = loaded.filter((p): p is Picture => p !== null);
    setImages((l) => [...l, ...ok]);
    setBusy(false);
    if (ok.length) notify(`Added ${ok.length} image${ok.length > 1 ? 's' : ''}`, 'success');
    if (ok.length < list.length) notify(`${list.length - ok.length} file(s) could not be read.`, 'error');
  }, [notify]);

  const trySamples = async () => {
    try {
      const files = await Promise.all(SAMPLES.map(async (u) => new File([await (await fetch(u)).blob()], u.split('/').pop()!, { type: 'image/svg+xml' })));
      await add(files);
    } catch { notify('Could not load the sample images.', 'error'); }
  };

  useEffect(() => {
    const typing = (e: Event) => ['INPUT', 'SELECT', 'TEXTAREA'].includes((e.target as HTMLElement)?.tagName);
    const onPaste = (e: ClipboardEvent) => add(e.clipboardData?.files ?? []);
    const onDrag = (e: DragEvent) => { e.preventDefault(); setOver(true); };
    const onLeave = () => setOver(false);
    const onDrop = (e: DragEvent) => { e.preventDefault(); setOver(false); add(e.dataTransfer?.files ?? []); };
    const onKey = (e: globalThis.KeyboardEvent) => {
      const mod = e.metaKey || e.ctrlKey;
      if (mod && e.key === 's') { e.preventDefault(); actions.current.download(); }
      else if (mod && e.key === 'Enter') { e.preventDefault(); actions.current.copy(); }
      else if (!mod && e.key === '[' && !typing(e)) setPanel((p) => !p);
      else if (!mod && !e.altKey && e.key.toLowerCase() === 'o' && !typing(e)) { e.preventDefault(); fileInput.current?.click(); }
    };
    window.addEventListener('paste', onPaste); window.addEventListener('dragover', onDrag);
    window.addEventListener('dragleave', onLeave); window.addEventListener('drop', onDrop); window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('paste', onPaste); window.removeEventListener('dragover', onDrag);
      window.removeEventListener('dragleave', onLeave); window.removeEventListener('drop', onDrop); window.removeEventListener('keydown', onKey);
    };
  }, [add]);

  // Changing the order, count, direction or size matching glides images to their new places.
  // Sliders and backdrop changes redraw instantly so dragging stays responsive.
  useEffect(() => {
    if (!images.length || !canvas.current) { shown.current = null; lastKey.current = ''; return; }
    const cv = canvas.current;
    const target = layout(images, opts);
    const style = { radius: opts.radius, background: opts.background, values: values[opts.background], bgImage };
    const finish = () => {
      shown.current = target;
      setInfo({ ...draw(cv, target, style), fullW: target.width, fullH: target.height, vertical: target.vertical, seams: target.seams });
      setMoving(false);
    };
    const key = `${images.map((i) => i.id).join()}|${opts.direction}|${opts.match}`;
    const changed = key !== lastKey.current;
    lastKey.current = key;
    let raf = 0;
    if (changed && shown.current && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      const from = shown.current;
      const t0 = performance.now();
      setMoving(true);
      const step = (now: number) => {
        const t = Math.min(1, (now - t0) / 380);
        if (t >= 1) return finish();
        const f = mix(from, target, t);
        shown.current = f;
        draw(cv, f, style);
        raf = requestAnimationFrame(step);
      };
      raf = requestAnimationFrame(step);
    } else raf = requestAnimationFrame(finish);
    return () => cancelAnimationFrame(raf);
  }, [images, opts, values, bgImage]);

  const pickBackground = async (file?: File) => {
    if (!file || !file.type.startsWith('image/')) return;
    const img = new Image();
    img.src = URL.createObjectURL(file);
    try { await img.decode(); } catch { URL.revokeObjectURL(img.src); notify('That background could not be read.', 'error'); return; }
    if (bgImage) URL.revokeObjectURL(bgImage.src);
    setBgImage(img);
  };
  const share = async () => {
    try {
      const file = new File([await toBlob()], 'stitched.png', { type: 'image/png' });
      await navigator.share({ files: [file], title: 'Stitched image' });
    } catch (e) { if ((e as Error).name !== 'AbortError') notify('Sharing failed. Use Copy or Save instead.', 'error'); }
  };
  const move = (i: number, by: number) => setImages((l) => { const n = [...l]; [n[i], n[i + by]] = [n[i + by], n[i]]; return n; });
  const remove = (item: Picture) => { URL.revokeObjectURL(item.img.src); setImages((l) => l.filter((x) => x.id !== item.id)); };
  const clear = () => { images.forEach((x) => URL.revokeObjectURL(x.img.src)); setImages([]); setInfo(null); };

  const toBlob = () => new Promise<Blob>((res, rej) => canvas.current!.toBlob((b) => (b ? res(b) : rej(new Error('Export failed'))), 'image/png'));
  useEffect(() => { actions.current = {
    download: async () => {
      if (!images.length) return;
      try {
        const url = URL.createObjectURL(await toBlob());
        Object.assign(document.createElement('a'), { href: url, download: 'stitched.png' }).click();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
        notify('Saved stitched.png', 'success');
      } catch { notify('Could not export. Try fewer or smaller images.', 'error'); }
    },
    copy: async () => {
      if (!images.length) return;
      try { await navigator.clipboard.write([new ClipboardItem({ 'image/png': toBlob() })]); notify('Copied to clipboard', 'success'); }
      catch { notify('This browser blocked copying. Use Save instead.', 'error'); }
    },
  }; });

  const slider = (label: string, key: 'gap' | 'padding' | 'radius', max: number) => (
    <label>{label}<span>{opts[key]}px</span>
      <input type="range" min="0" max={max} value={opts[key]} onChange={(e) => set(key, Number(e.target.value))} />
    </label>
  );
  const choice = <K extends 'direction' | 'background'>(key: K, items: [Options[K], string][]) => (
    <div className="choice">
      {items.map(([id, label]) => (
        <button key={id} aria-pressed={opts[key] === id} onClick={() => set(key, id)}><Icon name={ICON_FOR[id] ?? id} />{label}</button>
      ))}
    </div>
  );
  const unit = () => {
    const r = canvas.current!.getBoundingClientRect();
    return info!.vertical ? r.height / info!.fullH : r.width / info!.fullW;
  };
  const mp = info ? (info.width * info.height) / 1e6 : 0;
  const fields = BACKGROUNDS[opts.background].fields;

  return (
    <>
      <header className="top">
        <button className="icon" aria-label={panel ? 'Hide controls' : 'Show controls'} aria-expanded={panel} aria-controls="controls" title="Toggle controls ([)" onClick={() => setPanel((p) => !p)}><Icon name="panel" /></button>
        <span className="brand"><Logo />stitch</span>
        <span className="grow">{busy ? 'Reading images…' : images.length ? `${images.length} image${images.length > 1 ? 's' : ''}` : 'No images yet'}</span>
        <select aria-label="Theme" value={theme} onChange={(e) => setTheme(e.target.value as Theme)}>
          {THEMES.map(([id, label]) => <option key={id} value={id}>{label}</option>)}
        </select>
        {images.length > 0 && <>
          <button onClick={clear}><Icon name="trash" />Clear</button>
          {canShare && <button onClick={share}><Icon name="share" />Share</button>}
          <button onClick={() => actions.current.copy()} title="Ctrl/⌘ Enter"><Icon name="copy" />Copy</button>
          <button className="primary" onClick={() => actions.current.download()} title="Ctrl/⌘ S"><Icon name="download" />Save PNG</button>
        </>}
      </header>
      <main className="layout" data-panel={panel ? 'open' : 'closed'}>
        <aside id="controls" inert={!panel}>
          <div className="inner">
          <label className="picker"><Icon name="image" />Choose images<input ref={fileInput} type="file" accept="image/*" multiple onChange={(e) => { add(e.target.files ?? []); e.target.value = ''; }} /></label>
          {images.length > 0 && (
            <ol aria-label="Images, in stitching order">
              {images.map((item, i) => (
                <li key={item.id}>
                  <span className="n">{String(i + 1).padStart(2, '0')}</span>
                  {/* eslint-disable-next-line @next/next/no-img-element -- blob: URLs cannot use next/image */}
                  <img src={item.img.src} alt={`Image ${i + 1}, ${item.img.naturalWidth} by ${item.img.naturalHeight} pixels`} />
                  <button aria-label={`Move image ${i + 1} earlier`} disabled={i === 0} onClick={() => move(i, -1)}><Icon name="up" /></button>
                  <button aria-label={`Move image ${i + 1} later`} disabled={i === images.length - 1} onClick={() => move(i, 1)}><Icon name="down" /></button>
                  <button aria-label={`Remove image ${i + 1}`} onClick={() => remove(item)}><Icon name="x" /></button>
                </li>
              ))}
            </ol>
          )}
          <h2>Layout</h2>
          {choice('direction', [['vertical', 'Stacked'], ['horizontal', 'Side by side']])}
          <label className="check"><input type="checkbox" checked={opts.match} onChange={(e) => set('match', e.target.checked)} />
            Match {opts.direction === 'vertical' ? 'width' : 'height'} to smallest image</label>
          {slider('Gap', 'gap', 200)}
          {slider('Padding', 'padding', 300)}
          {slider('Corner radius', 'radius', 60)}
          <h2>Backdrop</h2>
          {choice('background', (Object.keys(BACKGROUNDS) as BackgroundId[]).map((id) => [id, BACKGROUNDS[id].label]))}
          {opts.background === 'image' && (
            <label className="picker"><Icon name="upload" />{bgImage ? 'Change background' : 'Upload background'}
              <input type="file" accept="image/*" onChange={(e) => { pickBackground(e.target.files?.[0]); e.target.value = ''; }} />
            </label>
          )}
          {fields.map((f) => (
            <label key={f.key}>{f.label}{f.type === 'range' && <span>{values[opts.background][f.key]}</span>}
              <input type={f.type} min={f.min} max={f.max} value={values[opts.background][f.key]}
                onChange={(e) => setValues((v) => ({ ...v, [opts.background]: { ...v[opts.background], [f.key]: e.target.value } }))} />
            </label>
          ))}
          {info && <>
            <h2>Export</h2>
            <dl className="ledger" style={{ margin: 0 }}>
              <div><dt>Natural size</dt><dd>{Math.round(info.fullW)} × {Math.round(info.fullH)}</dd></div>
              <div><dt>Export size</dt><dd>{info.width} × {info.height}</dd></div>
              <div><dt>Budget</dt><dd>{mp.toFixed(1)} / {MP_CAP} MP</dd></div>
            </dl>
            <div className="bar" aria-hidden="true"><i style={{ width: `${Math.min(100, (mp / MP_CAP) * 100)}%` }} /></div>
            <p className={info.scaled ? 'warn' : ''}>{info.scaled ? 'Scaled down to fit the browser limit. Use fewer images or the other layout to keep full size.' : 'Exports at full size, no downscaling.'}</p>
          </>}
          </div>
        </aside>
        <section className="stage">
          {images.length ? (
            <div className="frame">
              <h1 className="sr">Stitched preview</h1>
              <canvas ref={canvas} role="img" aria-label={`Preview of ${images.length} stitched images`} />
              {!moving && info?.seams.map((at, i) => (
                <Seam key={i} at={at} vertical={info.vertical} gap={opts.gap} unit={unit}
                  label={`Gap between image ${i + 1} and ${i + 2}`} onGap={(g) => set('gap', g)} />
              ))}
            </div>
          ) : (
            <div className={`empty${over ? ' drag-over' : ''}`}>
              <Hero onBrowse={() => fileInput.current?.click()} onSamples={trySamples} />
            </div>
          )}
        </section>
      </main>
      <div className="toasts" role="status" aria-live="polite">
        {toasts.map((t) => (
          <div key={t.id} className={`toast ${t.tone}${t.leaving ? ' leaving' : ''}`}>
            <Icon name={t.tone === 'success' ? 'check' : t.tone === 'error' ? 'alert' : 'info'} />
            <span>{t.text}</span>
            <button aria-label="Dismiss notification" onClick={() => dismiss(t.id)}><Icon name="x" /></button>
          </div>
        ))}
      </div>
    </>
  );
}
