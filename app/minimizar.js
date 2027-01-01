'use client';
import { useEffect, useState } from 'react';

// Minimizar/maximizar leve, pra caixinha, seção e painel do HUB.
// A escolha fica guardada neste aparelho: quem minimizou encontra do
// mesmo jeito quando voltar, e maximiza quando quiser.
export function useMinimizado(id, padrao = false) {
  const [minimizado, setMinimizado] = useState(padrao);
  useEffect(() => {
    try {
      const salvo = localStorage.getItem(`hub-minimizado:${id}`);
      if (salvo !== null) setMinimizado(salvo === '1');
    } catch { /* sem problema */ }
  }, [id]);
  // Atalho/menu chamando esta seção: abre (maximiza) pra pessoa ver.
  useEffect(() => {
    const abrir = (e) => {
      if (e.detail !== id) return;
      setMinimizado(false);
      try { localStorage.setItem(`hub-minimizado:${id}`, '0'); } catch { /* sem problema */ }
    };
    window.addEventListener('hub-abrir-secao', abrir);
    return () => window.removeEventListener('hub-abrir-secao', abrir);
  }, [id]);
  const alternar = () => setMinimizado((atual) => {
    const novo = !atual;
    try { localStorage.setItem(`hub-minimizado:${id}`, novo ? '1' : '0'); } catch { /* sem problema */ }
    return novo;
  });
  return [minimizado, alternar];
}

export function BotaoMinimizar({ minimizado, onClick, rotulo }) {
  return (
    <button
      type="button"
      className="btn small ghost minimizar-btn"
      aria-expanded={!minimizado}
      aria-label={`${minimizado ? 'Maximizar' : 'Minimizar'} ${rotulo}`}
      title={minimizado ? 'Maximizar de novo' : 'Minimizar'}
      onClick={onClick}
    >
      {minimizado ? '+ Maximizar' : '− Minimizar'}
    </button>
  );
}

// Vai até uma seção do HUB: abre se estiver minimizada e rola até ela,
// visível abaixo do topo fixo (scroll-margin no CSS).
export function irParaSecao(event, secaoId) {
  if (event) event.preventDefault();
  const chave = { caixinhas: 'secao-caixinhas', redes: 'secao-redes', musicas: 'secao-musicas', aprender: 'secao-aprender' }[secaoId];
  if (chave) window.dispatchEvent(new CustomEvent('hub-abrir-secao', { detail: chave }));
  try { history.replaceState(null, '', `#${secaoId}`); } catch { /* sem problema */ }
  setTimeout(() => {
    document.getElementById(secaoId)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, 60);
}
