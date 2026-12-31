'use client';

import { useEffect, useState } from 'react';

// Relógio do HUB: hora atual + tempo de uso nesta visita.
// Propósito: ajudar as pessoas a perceber o tempo e lembrar de pausar.
export default function HubClock() {
  const [now, setNow] = useState(null);
  const [start, setStart] = useState(null);
  const [hidden, setHidden] = useState(false);

  useEffect(() => {
    let s = Number(sessionStorage.getItem('hub-clock-start'));
    if (!s) {
      s = Date.now();
      sessionStorage.setItem('hub-clock-start', String(s));
    }
    setStart(s);
    setNow(new Date());
    const t = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(t);
  }, []);

  if (!now || hidden) return null;

  const hora = now.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  const mins = start ? Math.floor((now.getTime() - start) / 60000) : 0;
  const uso = mins < 1 ? 'agora há pouco' : mins === 1 ? 'há 1 min' : `há ${mins} min`;
  const pausa = mins >= 30;

  return (
    <div
      role="status"
      aria-label={`Relógio do HUB: ${hora}, você está aqui ${uso}`}
      style={{
        position: 'fixed',
        right: 12,
        bottom: 12,
        zIndex: 60,
        display: 'flex',
        alignItems: 'center',
        gap: 8,
        padding: '8px 12px',
        borderRadius: 999,
        background: 'rgba(11, 14, 23, 0.88)',
        border: '1px solid rgba(255, 179, 71, 0.45)',
        color: '#fff3d6',
        fontSize: 13,
        lineHeight: 1.2,
        boxShadow: '0 6px 24px rgba(0,0,0,0.35)',
        backdropFilter: 'blur(6px)',
      }}
    >
      <span aria-hidden="true">🕐</span>
      <b style={{ fontVariantNumeric: 'tabular-nums' }}>{hora}</b>
      <span style={{ opacity: 0.85 }}>aqui {uso}</span>
      {pausa && <span>· que tal uma pausa? ❤️‍🔥</span>}
      <button
        type="button"
        aria-label="Esconder o relógio"
        onClick={() => setHidden(true)}
        style={{
          border: 'none',
          background: 'transparent',
          color: 'inherit',
          cursor: 'pointer',
          fontSize: 14,
          padding: '2px 4px',
        }}
      >
        ×
      </button>
    </div>
  );
}
