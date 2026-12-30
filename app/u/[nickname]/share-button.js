'use client';

// Compartilha a página da pessoa no WhatsApp com a URL atual dela.
export default function ShareButton({ displayName, nickname }) {
  function share() {
    const text = `Conheça a página de ${displayName} (@${nickname}) no HUB 🙏 Tudo num só lugar, pra todo mundo — 100% grátis: ${window.location.href}`;
    window.open('https://wa.me/?text=' + encodeURIComponent(text), '_blank');
  }
  return (
    <button className="btn whats link-page-share" onClick={share}>
      📲 Compartilhar no WhatsApp
    </button>
  );
}
