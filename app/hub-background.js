'use client';

import { useEffect, useRef, useState } from 'react';

// Plano de fundo do HUB na virada: capa Feliz 2027 do Marcelo
// (passagem do 6 pro 7). Cada pessoa pode personalizar o seu:
// escolher uma foto própria ou tirar o fundo. A escolha fica só
// no aparelho dela; o padrão de todo mundo é a capa do Marcelo.
import { FELIZ_2027_BG } from './feliz-2027-bg';
const DEFAULT_BG = FELIZ_2027_BG;
const KEY = 'hub-background';

export default function HubBackground() {
  const [bg, setBg] = useState(DEFAULT_BG);
  const [open, setOpen] = useState(false);
  const fileRef = useRef(null);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(KEY);
      if (saved !== null) setBg(saved); // '' = sem fundo
    } catch { /* padrão */ }
  }, []);

  function choose(value) {
    setBg(value);
    try { localStorage.setItem(KEY, value); } catch { /* grande demais: fica nesta visita */ }
    setOpen(false);
  }

  function onFile(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    const img = new Image();
    img.onload = () => {
      const scale = Math.min(1, 1280 / Math.max(img.width, img.height));
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(img.width * scale);
      canvas.height = Math.round(img.height * scale);
      canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
      choose(canvas.toDataURL('image/jpeg', 0.82));
      URL.revokeObjectURL(img.src);
    };
    img.src = URL.createObjectURL(file);
  }

  const btn = {
    width: '100%', padding: '10px 0', borderRadius: 12, cursor: 'pointer',
    fontSize: 14, fontWeight: 700, marginTop: 8,
  };

  return (
    <>
      {bg && (
        <div aria-hidden="true" style={{
          position: 'fixed', inset: 0, zIndex: -1,
          backgroundImage: `linear-gradient(rgba(11,14,23,0.55), rgba(11,14,23,0.82)), url(${bg})`,
          backgroundSize: 'cover', backgroundPosition: 'center top',
        }} />
      )}
      <div style={{ position: 'fixed', right: 12, bottom: 34, zIndex: 58 }}>
        {open && (
          <div style={{
            width: 'min(260px, calc(100vw - 24px))', marginBottom: 8, padding: 14,
            borderRadius: 16, background: 'rgba(13,16,23,0.96)', color: '#f4f1ea',
            border: '1px solid rgba(232,196,118,0.45)', boxShadow: '0 12px 40px rgba(0,0,0,0.5)',
            fontSize: 14,
          }}>
            <b>🖼️ Plano de fundo</b>
            <p style={{ margin: '6px 0 2px', opacity: 0.85 }}>Personaliza do teu jeito. Fica só no teu aparelho.</p>
            <button type="button" onClick={() => choose(DEFAULT_BG)}
              style={{ ...btn, border: 'none', background: '#e8c476', color: '#14100a' }}>
              🎆 Capa Feliz 2027 do Marcelo
            </button>
            <button type="button" onClick={() => fileRef.current?.click()}
              style={{ ...btn, background: 'transparent', color: '#e8c476', border: '1px solid rgba(232,196,118,0.6)' }}>
              📷 Escolher minha foto
            </button>
            <button type="button" onClick={() => choose('')}
              style={{ ...btn, background: 'transparent', color: '#f4f1ea', border: '1px solid rgba(255,255,255,0.25)' }}>
              Sem plano de fundo
            </button>
            <input ref={fileRef} type="file" accept="image/*" onChange={onFile} style={{ display: 'none' }} />
          </div>
        )}
        <button type="button" aria-label="Personalizar plano de fundo" title="Plano de fundo"
          onClick={() => setOpen((v) => !v)}
          style={{
            width: 44, height: 44, borderRadius: 999, cursor: 'pointer', fontSize: 20,
            border: '1px solid rgba(232,196,118,0.6)', background: 'rgba(13,16,23,0.92)',
            color: '#f4f1ea', boxShadow: '0 8px 28px rgba(0,0,0,0.45)', marginLeft: 'auto', display: 'block',
          }}>🖼️</button>
      </div>
    </>
  );
}
