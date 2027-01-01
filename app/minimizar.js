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
