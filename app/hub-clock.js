'use client';

import { useEffect, useState } from 'react';

// Relógio do HUB bem pequenininho, fixo no cantinho: só o número da
// hora, sem atrapalhar o uso. Depois de 30 min na visita, o número
// ganha um coraçãozinho lembrando da pausa.
export default function HubClock() {
  const [now, setNow] = useState(null);
  const [start, setStart] = useState(null);

  useEffect(() => {
    try { if (localStorage.getItem('hub-clock-enabled') === '0') return; } catch {}
    let s = Number(sessionStorage.getItem('hub-clock-start'));
    if (!s) {
      s = Date.now();
      sessionStorage.setItem('hub-clock-start', String(s));
    }
    setStart(s);
    setNow(new Date());
    const t = setInterval(() => setNow(new Date()), 15000);
    return () => clearInterval(t);
  }, []);

  if (!now) return null;
  const hora = now.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
  const mins = start ? Math.floor((now.getTime() - start) / 60000) : 0;
  const pausa = mins >= 30;

  return (
    <div className="hub-clock"
      role="status"
      aria-label={`Hora agora: ${hora}. Você está aqui há ${mins} minutos.${pausa ? ' Que tal uma pausa?' : ''}`}
      title={pausa ? 'Que tal uma pausa? ❤️‍🔥' : `Aqui há ${mins} min`}
      style={{
        position: 'fixed', right: 12, bottom: 78, zIndex: 55,
        padding: '2px 8px', borderRadius: 999,
        background: 'rgba(11,14,23,0.72)', color: '#fff3d6',
        fontSize: 12, fontVariantNumeric: 'tabular-nums', lineHeight: 1.4,
        pointerEvents: 'none', userSelect: 'none',
      }}
    >
      {hora}{pausa ? ' ❤️‍🔥' : ''}
    </div>
  );
}
