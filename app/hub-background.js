'use client';

import { useEffect, useRef, useState } from 'react';

// Plano de fundo do HUB na virada: capa Feliz 2027 do Marcelo
// (passagem do 6 pro 7). Cada pessoa pode personalizar o seu:
// escolher uma foto própria ou tirar o fundo. A escolha fica só
// no aparelho dela; o padrão de todo mundo é a capa do Marcelo.
import { FELIZ_2027_BG } from './feliz-2027-bg';
const DEFAULT_BG = ''; // fundo limpo por padrão; capa/foto na engrenagem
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
    const onChange = () => { try { const v = localStorage.getItem(KEY); if (v !== null) setBg(v); } catch {} };
    window.addEventListener('hub-bg-change', onChange);
    return () => window.removeEventListener('hub-bg-change', onChange);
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
    </>
  );
}
