// Contato particular do Marcelo, do jeito que ele pediu pra deixar visível
// no HUB: WhatsApp e redes dele. Só entram endereços confirmados —
// nada de link inventado.
export const OWNER_CONTACTS = [
  { key: 'call', label: '📞 Ligar pro Marcelo', detail: '(94) 99103-0406', url: 'tel:+5594991030406' },
  { key: 'whatsapp', label: '💬 WhatsApp do Marcelo', detail: 'abre a conversa; toca no telefone pra ligar', url: 'https://wa.me/5594991030406' },
  { key: 'instagram', label: 'Instagram', detail: '@kuidapromocoes', url: 'https://instagram.com/kuidapromocoes' },
  { key: 'tiktok', label: 'TikTok', detail: '@sam.os.quatro.ele', url: 'https://tiktok.com/@sam.os.quatro.ele' },
  { key: 'design', label: '🎨 Marcelo Design Profissional', detail: 'Pedir tua arte/trabalho web profissional', url: 'https://wa.me/5594991030406' },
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
        <a className="btn whats grupo-comunidade-btn" style={{ width: '100%', justifyContent: 'center', marginBottom: 12 }} href="https://chat.whatsapp.com/Jnc4zBJyFv89K05zZUHfYh?s=cl&p=a&iam=2" target="_blank" rel="noreferrer" aria-label="Entrar no grupo do HUB no WhatsApp">
          <svg className="whats-icone" viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" focusable="false"><path fill="currentColor" d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm5.2 14.2c-.2.6-1.3 1.2-1.8 1.2-.5.1-1 .2-3.4-.7-2.9-1.2-4.7-4.1-4.9-4.3-.1-.2-1.1-1.5-1.1-2.9s.7-2 1-2.3c.2-.3.5-.3.7-.3h.5c.2 0 .4 0 .6.5l.9 2.1c.1.2.1.4 0 .6l-.4.6-.4.5c-.1.1-.3.3-.1.6.2.3.8 1.4 1.8 2.2 1.2 1.1 2.3 1.5 2.6 1.6.3.1.5.1.7-.1l1-1.2c.2-.3.4-.2.7-.1l2.1 1c.3.2.5.3.6.4 0 .1 0 .7-.2 1.2Z"/></svg>
          Grupo do HUB no WhatsApp — entrar
        </a>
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
        <a className="btn whats grupo-comunidade-btn" style={{ width: '100%', justifyContent: 'center', marginBottom: 12 }} href="https://chat.whatsapp.com/Jnc4zBJyFv89K05zZUHfYh?s=cl&p=a&iam=2" target="_blank" rel="noreferrer" aria-label="Entrar no grupo do HUB no WhatsApp">
          <svg className="whats-icone" viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" focusable="false"><path fill="currentColor" d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm5.2 14.2c-.2.6-1.3 1.2-1.8 1.2-.5.1-1 .2-3.4-.7-2.9-1.2-4.7-4.1-4.9-4.3-.1-.2-1.1-1.5-1.1-2.9s.7-2 1-2.3c.2-.3.5-.3.7-.3h.5c.2 0 .4 0 .6.5l.9 2.1c.1.2.1.4 0 .6l-.4.6-.4.5c-.1.1-.3.3-.1.6.2.3.8 1.4 1.8 2.2 1.2 1.1 2.3 1.5 2.6 1.6.3.1.5.1.7-.1l1-1.2c.2-.3.4-.2.7-.1l2.1 1c.3.2.5.3.6.4 0 .1 0 .7-.2 1.2Z"/></svg>
          Grupo do HUB no WhatsApp — entrar
        </a>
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
