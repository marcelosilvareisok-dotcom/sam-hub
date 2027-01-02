'use client';

import { useEffect, useState } from 'react';

// Guia inteligente do HUB: não deixa a pessoa parada. Sugere o próximo
// passo ("faz isso, clica ali, conhece tal coisa") pra estimular quem
// está usando — qualquer pessoa, não só o dono. Quem não quiser, fecha
// no × e ele não volta nesta visita. Filosofia: entregar valor primeiro.

const STEPS = [
  { text: 'Toca no coraçãozinho e nos elementos lá em cima pra ver a celebração ❤️‍🔥', href: '#topo', cta: 'Ir lá' },
  { text: 'Conhece a área Diversão — Cinema e indica um filme pra comunidade 🎬', href: '#cinema', cta: 'Conhecer' },
  { text: 'Manda uma ideia tua: se o Marcelo aprovar, ela vira caixinha no HUB 💡', href: '#ideias', cta: 'Mandar ideia' },
  { text: 'Adiciona uma música tua na caixinha Minhas Músicas e ouve aqui 🎵', href: '#musicas', cta: 'Adicionar' },
  { text: 'Aprende algo novo de graça na caixinha Aprender 📚', href: '#aprender', cta: 'Aprender' },
  { text: 'Fala com o assistente de voz no botão 🎙️ do cantinho, ele te explica tudo', href: null, cta: 'Entendi' },
  { text: 'Chama um amigo pra conhecer: compartilha o HUB, é grátis pra todo mundo 🤝', href: null, cta: 'Entendi' },
  { text: 'Quer criar teu projeto? O Marcelo indica o Muse pra criar, igual ele fez o HUB ✨', href: 'https://muse.ai/join', cta: 'Conhecer' },
  { text: 'Cria tua conta grátis pra participar de tudo, sem pagar nada ✨', href: '#topo', cta: 'Criar conta' },
];

export default function HubGuide() {
  const [step, setStep] = useState(null);
  const [closed, setClosed] = useState(false);
  const [livre, setLivre] = useState(false); // um aviso por vez

  useEffect(() => {
    try {
      if (localStorage.getItem('hub-boas-vindas') !== 'visto') { setClosed(true); return; } // chegada limpa
      if (localStorage.getItem('hub-guide-enabled') === '0') { setClosed(true); return; }
      if (sessionStorage.getItem('hub-guide-closed') === '1') { setClosed(true); return; }
      const done = JSON.parse(localStorage.getItem('hub-guide-done') || '[]');
      const next = STEPS.findIndex((_, i) => !done.includes(i));
      setStep(next === -1 ? null : next);
    } catch { setStep(0); }
  }, []);

  useEffect(() => {
    if (closed || step === null) return;
    const checar = () => setLivre(!document.querySelector('.hub-novidades, .install-card'));
    checar();
    const t = setInterval(checar, 1000);
    return () => clearInterval(t);
  }, [closed, step]);

  if (closed || step === null || !livre) return null;
  const s = STEPS[step];

  function advance() {
    try {
      const done = JSON.parse(localStorage.getItem('hub-guide-done') || '[]');
      if (!done.includes(step)) done.push(step);
      localStorage.setItem('hub-guide-done', JSON.stringify(done));
      const next = STEPS.findIndex((_, i) => !done.includes(i));
      setStep(next === -1 ? null : next);
    } catch { setStep(null); }
  }

  function close() {
    setClosed(true);
    try { sessionStorage.setItem('hub-guide-closed', '1'); } catch { /* segue */ }
  }

  return (
    <div className="hub-guide" style={{
      position: 'fixed', left: 14, bottom: 150, zIndex: 56,
      width: 'min(300px, calc(100vw - 28px))', padding: '12px 14px',
      borderRadius: 16, background: 'rgba(13,16,23,0.95)', color: '#f4f1ea',
      border: '1px solid rgba(232,196,118,0.45)', boxShadow: '0 12px 40px rgba(0,0,0,0.5)',
      fontSize: 14, lineHeight: 1.45,
    }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
        <b>✨ Que tal agora?</b>
        <button type="button" aria-label="Fechar sugestões" onClick={close}
          style={{ background: 'none', border: 'none', color: '#f4f1ea', fontSize: 18, cursor: 'pointer', lineHeight: 1 }}>×</button>
      </div>
      <p style={{ margin: '6px 0 10px', opacity: 0.92 }}>{s.text}</p>
      <div style={{ display: 'flex', gap: 8 }}>
        {s.href ? (
          <a href={s.href} onClick={advance} style={{
            flex: 1, textAlign: 'center', padding: '9px 0', borderRadius: 12,
            background: '#e8c476', color: '#14100a', fontWeight: 700, textDecoration: 'none',
          }}>{s.cta}</a>
        ) : (
          <button type="button" onClick={advance} style={{
            flex: 1, padding: '9px 0', borderRadius: 12, border: 'none', cursor: 'pointer',
            background: '#e8c476', color: '#14100a', fontWeight: 700, fontSize: 14,
          }}>{s.cta}</button>
        )}
        <button type="button" onClick={advance} style={{
          padding: '9px 14px', borderRadius: 12, cursor: 'pointer', fontSize: 14,
          background: 'transparent', color: '#e8c476', border: '1px solid rgba(232,196,118,0.6)',
        }}>Depois</button>
      </div>
    </div>
  );
}
