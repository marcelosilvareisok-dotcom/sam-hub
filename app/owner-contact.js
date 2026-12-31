// Contato particular do Marcelo, do jeito que ele pediu pra deixar visível
// no HUB: WhatsApp e redes dele. Só entram endereços confirmados —
// nada de link inventado.
export const OWNER_CONTACTS = [
  { key: 'call', label: '📞 Ligar pro Marcelo', detail: '(94) 99103-0406', url: 'tel:+5594991030406' },
  { key: 'whatsapp', label: '💬 WhatsApp do Marcelo', detail: 'abre a conversa; toca no telefone pra ligar', url: 'https://wa.me/5594991030406' },
  { key: 'instagram', label: 'Instagram', detail: '@kuidapromocoes', url: 'https://instagram.com/kuidapromocoes' },
  { key: 'tiktok', label: 'TikTok', detail: '@sam.os.quatro.ele', url: 'https://tiktok.com/@sam.os.quatro.ele' },
];

// variant: 'home' (botões da página inicial) ou 'page' (página do dono).
export default function OwnerContact({ variant = 'home' }) {
  if (variant === 'page') {
    return (
      <div className="link-page-section">
        <h2>Fala comigo</h2>
        <p className="sub" style={{ textAlign: 'center' }}>
          Sou o Marcelo, dono da casa. Precisou de alguma coisa, chama aqui:
        </p>
        <div className="link-page-links" style={{ marginTop: 12 }}>
          {OWNER_CONTACTS.map((c) => (
            <a key={c.key} className="link-page-btn" href={c.url} target="_blank" rel="noreferrer">
              {c.label} · {c.detail} <span aria-hidden="true">→</span>
            </a>
          ))}
        </div>
      </div>
    );
  }
  return (
    <div className="owner-contact">
      <h3>Fala comigo</h3>
      <p className="sub">
        Sou o Marcelo, dono da casa. Se travou em alguma coisa ou quer trocar
        uma ideia, chama aqui:
      </p>
      <div className="link-row">
        {OWNER_CONTACTS.map((c) => (
          <a
            key={c.key}
            className={`btn ${c.key === 'whatsapp' ? 'whats' : 'gold'}`}
            href={c.url}
            target="_blank"
            rel="noreferrer"
          >
            {c.label} · {c.detail}
          </a>
        ))}
      </div>
    </div>
  );
}
