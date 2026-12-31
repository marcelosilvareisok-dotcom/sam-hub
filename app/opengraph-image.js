import { ImageResponse } from 'next/og';

export const runtime = 'edge';
export const alt = 'HUB — coração em chamas e os quatro elementos';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

const ELEMENTS = [
  { label: 'Terra', symbol: '🍃', color: '#7bc47f' },
  { label: 'Fogo', symbol: '🔥', color: '#ffb347' },
  { label: 'Ar', symbol: '🌬️', color: '#c9b8ff' },
  { label: 'Água', symbol: '💧', color: '#6ec3ff' },
];

// Prévia ao compartilhar o link (WhatsApp/redes): coração em chamas no
// meio dos quatro elementos, identidade do HUB.
export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div style={{
        width: '100%', height: '100%', display: 'flex', flexDirection: 'column',
        alignItems: 'center', justifyContent: 'center', textAlign: 'center',
        background: 'radial-gradient(circle at 50% 38%, #2a1630 0%, #0d1017 62%)',
        color: '#f4f1ea', fontFamily: 'sans-serif', padding: 48,
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 34 }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
            {ELEMENTS.slice(0, 2).map((el) => (
              <div key={el.label} style={{
                width: 92, height: 92, borderRadius: 999, display: 'flex',
                alignItems: 'center', justifyContent: 'center', fontSize: 46,
                color: el.color, border: `3px solid ${el.color}`,
                background: 'rgba(255,255,255,0.06)',
              }}>{el.symbol}</div>
            ))}
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
            <div style={{ fontSize: 54, lineHeight: 1 }}>🔥</div>
            <div style={{ fontSize: 190, lineHeight: 0.95, color: '#ff4d7e' }}>❤</div>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
            {ELEMENTS.slice(2).map((el) => (
              <div key={el.label} style={{
                width: 92, height: 92, borderRadius: 999, display: 'flex',
                alignItems: 'center', justifyContent: 'center', fontSize: 46,
                color: el.color, border: `3px solid ${el.color}`,
                background: 'rgba(255,255,255,0.06)',
              }}>{el.symbol}</div>
            ))}
          </div>
        </div>
        <div style={{ fontSize: 96, fontWeight: 700, lineHeight: 1, marginTop: 18 }}>HUB</div>
        <div style={{ fontSize: 36, color: '#e8c476', marginTop: 12 }}>
          Tudo num só lugar, pra todo mundo
        </div>
        <div style={{ fontSize: 25, color: '#a7adc2', marginTop: 16, letterSpacing: 3 }}>
          CRIADO POR MARCELO DA SILVA REIS
        </div>
      </div>
    ),
    size,
  );
}
