import { ImageResponse } from 'next/og';

export const alt = 'Stitch: combine screenshots into one image';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

const card = (bg: string, bars: string[]) => (
  <div style={{ display: 'flex', flexDirection: 'column', width: 130, height: 300, background: bg, borderRadius: 18, padding: 16, gap: 12 }}>
    {bars.map((b, i) => <div key={i} style={{ display: 'flex', height: i === 0 ? 36 : 28, width: i % 2 ? '70%' : '100%', background: b, borderRadius: 10 }} />)}
  </div>
);

export default function Image() {
  return new ImageResponse(
    (
      <div style={{ display: 'flex', width: '100%', height: '100%', background: '#14161f', color: '#eceef6', padding: 72, alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', flexDirection: 'column', width: 520 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginBottom: 36 }}>
            <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', width: 64, height: 64, background: '#c6f432', borderRadius: 16, padding: 14 }}>
              <div style={{ display: 'flex', height: 14, background: '#14161f', borderRadius: 4 }} />
              <div style={{ display: 'flex', height: 14, background: '#14161f', borderRadius: 4 }} />
            </div>
            <div style={{ display: 'flex', fontSize: 44, fontStyle: 'italic' }}>stitch</div>
          </div>
          <div style={{ display: 'flex', fontSize: 58, fontWeight: 700, lineHeight: 1.1 }}>Combine screenshots into one image.</div>
          <div style={{ display: 'flex', fontSize: 28, color: '#9a988f', marginTop: 28 }}>Paste, arrange, add a backdrop and share. Runs in your browser.</div>
        </div>
        <div style={{ display: 'flex', gap: 16, padding: 40, borderRadius: 40, background: 'linear-gradient(135deg, #5b6cff, #ff8a7a)' }}>
          {card('#f2f2f7', ['#2563eb', '#ffffff', '#2563eb', '#ffffff'])}
          {card('#0f172a', ['#38bdf8', '#1e3a5f', '#1e293b', '#1e293b'])}
          {card('#f2f2f7', ['#ffffff', '#34c759', '#ffffff', '#34c759'])}
        </div>
      </div>
    ),
    size,
  );
}
