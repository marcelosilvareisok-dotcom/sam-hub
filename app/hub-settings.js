'use client';
import { useEffect, useRef, useState } from 'react';
import { FELIZ_2027_BG } from './feliz-2027-bg';

// ⚙️ Central de funções do HUB: só o símbolo da engrenagem na parte
// superior, no começo do menu. Ao clicar, a engrenagem gira (animação
// de engenharia) e depois abre o painel. Não flutua nem cobre compartilhar.
export default function HubSettings() {
  const [open, setOpen] = useState(false);
  const [spinning, setSpinning] = useState(false);
  const [clock, setClock] = useState(true);
  const [guide, setGuide] = useState(true);
  const [vidro, setVidro] = useState(true);
  const fileRef = useRef(null);

  useEffect(() => {
    document.body.classList.toggle('hub-settings-open', open);
    return () => document.body.classList.remove('hub-settings-open');
  }, [open]);

  useEffect(() => {
    try {
      setClock(localStorage.getItem('hub-clock-enabled') !== '0');
      setGuide(localStorage.getItem('hub-guide-enabled') !== '0');
      const v = localStorage.getItem('hub-vidro-fosco') !== '0';
      setVidro(v);
      document.documentElement.classList.toggle('hub-vidro', v);
    } catch {}
  }, []);

  function toggle(key, value, setter) {
    setter(value);
    try { localStorage.setItem(key, value ? '1' : '0'); } catch {}
    window.location.reload();
  }
  function toggleVidro() {
    const v = !vidro;
    setVidro(v);
    try { localStorage.setItem('hub-vidro-fosco', v ? '1' : '0'); } catch {}
    document.documentElement.classList.toggle('hub-vidro', v);
  }
  function setBg(value) {
    try { localStorage.setItem('hub-background', value); } catch {}
    window.dispatchEvent(new Event('hub-bg-change'));
    setOpen(false);
  }
  function onFile(e) {
    const file = e.target.files?.[0]; e.target.value = '';
    if (!file) return;
    const img = new Image();
    img.onload = () => {
      const scale = Math.min(1, 1280 / Math.max(img.width, img.height));
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(img.width * scale);
      canvas.height = Math.round(img.height * scale);
      canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
      setBg(canvas.toDataURL('image/jpeg', 0.82));
      URL.revokeObjectURL(img.src);
    };
    img.src = URL.createObjectURL(file);
  }
  const row = { display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, padding: '10px 0', borderTop: '1px solid rgba(255,255,255,.12)' };
  const btn = { width: '100%', padding: '10px 0', borderRadius: 12, cursor: 'pointer', fontSize: 14, fontWeight: 700, marginTop: 8 };

  function onGearClick() {
    if (open) { setOpen(false); return; }
    let reduced = false;
    try { reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch {}
    if (reduced) { setOpen(true); return; }
    setSpinning(true);
    window.setTimeout(() => { setSpinning(false); setOpen(true); }, 650);
  }
  return (
    <div style={{ flex: 'none', display: 'flex', alignItems: 'center' }}>
      <button type="button" className="hub-gear-btn" aria-label="Configurações do HUB" title="Configurações do HUB"
        aria-expanded={open}
        onClick={onGearClick}>
        <span aria-hidden="true" className={spinning ? 'hub-gear-icon spinning' : 'hub-gear-icon'}>⚙️</span>
      </button>
      {open && (
        <div role="dialog" aria-label="Configurações do HUB" className="hub-settings-panel" style={{
          position: 'fixed', left: 12, top: 136, zIndex: 85,
          width: 'min(320px, calc(100vw - 24px))', maxHeight: 'calc(100dvh - 230px)', overflowY: 'auto',
          padding: 16, borderRadius: 18,
          background: 'rgba(13,16,23,.97)', color: '#f4f1ea',
          border: '1px solid rgba(232,196,118,.5)', boxShadow: '0 16px 48px rgba(0,0,0,.55)', fontSize: 14 }}>
          <b style={{ fontSize: 16 }}>⚙️ Configurações do HUB</b>
          <p style={{ margin: '6px 0 4px', opacity: .85 }}>Ativa, desativa e ajusta do teu jeito. Fica só no teu aparelho.</p>

          <div style={row}><span>🕐 Relógio no cantinho</span>
            <button type="button" className="btn small gold" onClick={() => toggle('hub-clock-enabled', !clock, setClock)}>
              {clock ? 'Desligar' : 'Ligar'}</button></div>
          <div style={row}><span>✨ Guia “Que tal agora?”</span>
            <button type="button" className="btn small gold" onClick={() => toggle('hub-guide-enabled', !guide, setGuide)}>
              {guide ? 'Desligar' : 'Ligar'}</button></div>

          <div style={row}><span>🪟 Vidro fosco</span>
            <button type="button" className="btn small gold" aria-pressed={vidro} onClick={toggleVidro}>
              {vidro ? 'Desligar' : 'Ligar'}</button></div>
          <p style={{ margin: '0 0 4px', opacity: .8 }}>Aparência de vidro no topo e nos painéis. Opcional, fica só no teu aparelho.</p>

          <div style={{ ...row, flexDirection: 'column', alignItems: 'stretch' }}>
            <span>🖼️ Plano de fundo</span>
            <button type="button" onClick={() => setBg(FELIZ_2027_BG)}
              style={{ ...btn, border: 'none', background: '#e8c476', color: '#14100a' }}>🎆 Capa Feliz 2027 do Marcelo</button>
            <button type="button" onClick={() => fileRef.current?.click()}
              style={{ ...btn, background: 'transparent', color: '#e8c476', border: '1px solid rgba(232,196,118,.6)' }}>📷 Escolher minha foto</button>
            <button type="button" onClick={() => setBg('')}
              style={{ ...btn, background: 'transparent', color: '#f4f1ea', border: '1px solid rgba(255,255,255,.25)' }}>Sem plano de fundo</button>
            <input ref={fileRef} type="file" accept="image/*" onChange={onFile} style={{ display: 'none' }} />
          </div>

          <div style={{ ...row, flexDirection: 'column', alignItems: 'stretch' }}>
            <span>🛠️ Atalhos</span>
            <a className="btn small ghost" href="#caixinhas">🧩 Caixinhas</a>
            <a className="btn small ghost" href="#musicas">🎵 Minhas Músicas</a>
            <a className="btn small ghost" href="/painel">👑 Painel do dono</a>
          </div>
          <button type="button" className="btn small ghost" style={{ width: '100%', marginTop: 12 }}
            onClick={() => setOpen(false)}>Fechar</button>
        </div>
      )}
    </div>
  );
}
