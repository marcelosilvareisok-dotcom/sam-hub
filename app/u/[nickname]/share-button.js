'use client';

// Compartilha a página da pessoa no WhatsApp com a URL atual dela.
export default function ShareButton({ displayName, nickname }) {
  function share() {
    const text = `Olha a página de ${displayName} (@${nickname}) no HUB, tudo num lugar só: ${window.location.href}`;
    window.open('https://wa.me/?text=' + encodeURIComponent(text), '_blank');
  }
  return (
    <button className="btn whats link-page-share" onClick={share}>
      Mandar no WhatsApp
    </button>
  );
}
