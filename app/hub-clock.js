'use client';

import { useEffect, useRef, useState } from 'react';

// Relógio clássico do HUB: hora atual + tempo de uso nesta visita.
// Fica no topo (sem cobrir o compartilhar embaixo) e dá pra arrastar
// pra onde a pessoa quiser. Propósito: perceber o tempo e pausar.
export default function HubClock() {
  const [now, setNow] = useState(null);
  const [start, setStart] = useState(null);
  const [enabled, setEnabled] = useState(true);
  const [pos, setPos] = useState(null); // {x,y} quando arrastado
  const drag = useRef(null);

  useEffect(() => {
    let s = Number(sessionStorage.getItem('hub-clock-start'));
    if (!s) {
      s = Date.now();
      sessionStorage.setItem('hub-clock-start', String(s));
    }
    setStart(s);
    try {
      if (localStorage.getItem('hub-clock-enabled') === '0') setEnabled(false);
      const saved = JSON.parse(localStorage.getItem('hub-clock-pos') || 'null');
      if (saved && typeof saved.x === 'number') setPos(saved);
    } catch {}
    setNow(new Date());
    const t = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(t);
  }, []);

  if (!now) return null;
  if (!enabled) return (
    <button type="button" aria-label="Ligar o relógio do HUB" title="Ligar o relógio"
      onClick={() => { setEnabled(true); try { localStorage.setItem('hub-clock-enabled', '1'); } catch {} }}
      style={{ position: 'fixed', right: 12, top: 76, zIndex: 60, width: 40, height: 40,
        borderRadius: '50%', border: '1px solid rgba(255,179,71,.45)',
        background: 'rgba(11,14,23,.88)', color: '#fff3d6', cursor: 'pointer', fontSize: 17 }}>🕐</button>
  );

  const hora = now.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
  const mins = start ? Math.floor((now.getTime() - start) / 60000) : 0;
  const uso = mins < 1 ? 'agora há pouco' : mins === 1 ? 'há 1 min' : `há ${mins} min`;
  const pausa = mins >= 30;

  const sec = now.getSeconds();
  const min = now.getMinutes() + sec / 60;
  const hr = (now.getHours() % 12) + min / 60;
  const hand = (deg, len, w, color) => (
    <span aria-hidden="true" style={{
      position: 'absolute', left: '50%', top: '50%', width: w, height: len,
      marginLeft: -w / 2, borderRadius: 999, background: color,
      transformOrigin: '50% 100%',
      transform: `translateY(-100%) rotate(${deg}deg)`,
    }} />
  );

  function onPointerDown(e) {
    if (e.target.closest('button')) return;
    const rect = e.currentTarget.getBoundingClientRect();
    drag.current = { dx: e.clientX - rect.left, dy: e.clientY - rect.top, moved: false };
    e.currentTarget.setPointerCapture(e.pointerId);
  }
  function onPointerMove(e) {
    if (!drag.current) return;
    drag.current.moved = true;
    const x = Math.min(Math.max(4, e.clientX - drag.current.dx), window.innerWidth - 120);
    const y = Math.min(Math.max(4, e.clientY - drag.current.dy), window.innerHeight - 64);
    setPos({ x, y });
  }
  function onPointerUp() {
    if (drag.current?.moved && pos) {
      try { localStorage.setItem('hub-clock-pos', JSON.stringify(pos)); } catch {}
    }
    drag.current = null;
  }

  return (
    <div
      role="status"
      aria-label={`Relógio do HUB: ${hora}, você está aqui ${uso}. Arraste para mover.`}
      title="Arraste para mover o relógio"
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      style={{
        position: 'fixed',
        ...(pos ? { left: pos.x, top: pos.y } : { right: 12, top: 76 }),
        zIndex: 60,
        display: 'flex', alignItems: 'center', gap: 8,
        padding: '6px 10px 6px 6px', borderRadius: 999,
        background: 'rgba(11, 14, 23, 0.88)',
        border: '1px solid rgba(255, 179, 71, 0.45)',
        color: '#fff3d6', fontSize: 13, lineHeight: 1.2,
        boxShadow: '0 6px 24px rgba(0,0,0,0.35)',
        backdropFilter: 'blur(6px)',
        cursor: 'grab', touchAction: 'none', userSelect: 'none',
      }}
    >
      <span aria-hidden="true" style={{
        position: 'relative', width: 34, height: 34, borderRadius: '50%',
        background: '#fff8e7', border: '2px solid #e8c476', flex: 'none',
      }}>
        {hand(hr * 30, 9, 3, '#333')}
        {hand(min * 6, 13, 2, '#555')}
        {hand(sec * 6, 14, 1, '#ff4d7e')}
        <span style={{
          position: 'absolute', left: '50%', top: '50%', width: 5, height: 5,
          margin: '-2.5px 0 0 -2.5px', borderRadius: '50%', background: '#333',
        }} />
      </span>
      <span style={{ display: 'flex', flexDirection: 'column' }}>
        <b style={{ fontVariantNumeric: 'tabular-nums' }}>{hora}</b>
        <span style={{ opacity: 0.85, fontSize: 11 }}>aqui {uso}{pausa ? ' · pausa? ❤️‍🔥' : ''}</span>
      </span>
      <button
        type="button"
        aria-label="Desligar o relógio"
        onClick={() => { setEnabled(false); try { localStorage.setItem('hub-clock-enabled', '0'); } catch {} }}
        style={{
          border: 'none', background: 'transparent', color: 'inherit',
          cursor: 'pointer', fontSize: 14, padding: '2px 4px',
        }}
      >
        ×
      </button>
    </div>
  );
}
