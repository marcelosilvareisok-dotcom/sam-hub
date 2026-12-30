'use client';
import { useState } from 'react';

// Cantinho discreto de compartilhar: WhatsApp, Facebook, X e copiar link.
// Fica no cantinho da tela, sem poluir — pra rede crescer de forma orgânica.
export default function ShareCorner({ text }) {
  const [copied, setCopied] = useState(false);
  const message = text || 'Conheça o HUB 🙏 Tudo num só lugar, pra todo mundo: comunidade, ideias, amigos e projetos que resolvem problemas reais — 100% grátis. Entra pra ver: ';
  function url() { return window.location.href.split('#')[0]; }
  function open(href) { window.open(href, '_blank', 'noopener'); }
  async function copy() {
    try {
      await navigator.clipboard.writeText(message + url());
      setCopied(true); setTimeout(() => setCopied(false), 2000);
    } catch { /* navegador sem permissão: sem problema */ }
  }
  return (
    <div className="share-corner" aria-label="Compartilhar">
      <span className="share-corner-label">Compartilhar</span>
      <button title="Compartilhar no WhatsApp" aria-label="Compartilhar no WhatsApp"
        onClick={() => open('https://wa.me/?text=' + encodeURIComponent(message + url()))}>💬</button>
      <button title="Compartilhar no Facebook" aria-label="Compartilhar no Facebook"
        onClick={() => open('https://www.facebook.com/sharer/sharer.php?u=' + encodeURIComponent(url()))}>👍</button>
      <button title="Compartilhar no X" aria-label="Compartilhar no X"
        onClick={() => open('https://twitter.com/intent/tweet?text=' + encodeURIComponent(message) + '&url=' + encodeURIComponent(url()))}>𝕏</button>
      <button title="Copiar link" aria-label="Copiar link" onClick={copy}>{copied ? '✓' : '🔗'}</button>
    </div>
  );
}
