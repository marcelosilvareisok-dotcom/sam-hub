'use client';
import { useCallback, useEffect, useState } from 'react';

const ELEMENT_COLOR = { terra: 'var(--terra)', fogo: 'var(--fogo)', ar: 'var(--ar)', agua: 'var(--agua)', coracao: 'var(--coracao)' };
const BADGE_LABEL = { gratis: 'Grátis', teste: 'Teste grátis', 'em-breve': 'Em breve' };
const SHARE_MESSAGE = 'Conheça o SAM Hub 🙏 Todos os projetos do Marcelo num lugar só: comunidade, mídia, jogos, estudos e negócios — cada um na sua caixinha. Entre grátis para ver: ';

async function api(path, options = {}) {
  const res = await fetch(path, { headers: { 'Content-Type': 'application/json' }, ...options });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'Algo deu errado. Tente de novo.');
  return data;
}

export default function Home() {
  const [boxes, setBoxes] = useState([]);
  const [me, setMe] = useState(null);
  const [access, setAccess] = useState({ state: 'visitante', daysLeft: 0 });
  const [config, setConfig] = useState({ trialDays: 30, mercadoPagoUrl: '' });
  const [modal, setModal] = useState(null); // 'login' | 'register' | 'assinatura'
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [suggestions, setSuggestions] = useState([]);
  const [members, setMembers] = useState([]);
  const [editing, setEditing] = useState(null);

  const load = useCallback(async () => {
    const [b, a] = await Promise.all([api('/api/boxes'), api('/api/auth')]);
    setBoxes(b.boxes); setMe(a.user); setAccess(a.access); setConfig(a.config);
    if (a.user) {
      const s = await api('/api/suggestions').catch(() => ({ suggestions: [] }));
      setSuggestions(s.suggestions);
      if (a.user.isAdmin) {
        const m = await api('/api/members').catch(() => ({ members: [] }));
        setMembers(m.members);
      }
    } else { setSuggestions([]); setMembers([]); }
  }, []);

  useEffect(() => { load().catch((e) => setError(e.message)); }, [load]);

  function share() {
    const url = 'https://wa.me/?text=' + encodeURIComponent(SHARE_MESSAGE + window.location.origin);
    window.open(url, '_blank');
  }

  function openBox(box) {
    if (!box.url || box.badge === 'em-breve') { setNotice(`“${box.title}” está em breve. Crie sua conta grátis e a gente te avisa por aqui quando abrir.`); return; }
    if (!me) { setModal('register'); return; }
    if (access.state === 'expirado') {
      // Pagamento é só alicerce por enquanto: sem link do Mercado Pago,
      // o usuário NÃO vê tela de pagamento (decisão do Marcelo).
      if (config.mercadoPagoUrl) { setModal('assinatura'); return; }
      // Sem monetização ligada, o acesso continua liberado.
    }
    window.open(box.url, '_blank');
  }

  async function authSubmit(e, mode) {
    e.preventDefault(); setError('');
    const f = new FormData(e.target);
    try {
      await api('/api/auth', { method: 'POST', body: JSON.stringify({ action: mode, nickname: f.get('nickname'), displayName: f.get('displayName'), password: f.get('password') }) });
      setModal(null); setNotice(mode === 'register' ? `Conta criada! Você ganhou ${config.trialDays} dias grátis para usar tudo. 🎉` : 'Bem-vindo de volta!');
      await load();
    } catch (err) { setError(err.message); }
  }

  async function suggestSubmit(e) {
    e.preventDefault(); setError('');
    const f = new FormData(e.target);
    try {
      await api('/api/suggestions', { method: 'POST', body: JSON.stringify({ title: f.get('title'), description: f.get('description'), url: f.get('url'), category: f.get('category') }) });
      e.target.reset(); setNotice('Sugestão enviada! Ela entra como caixa depois da aprovação do dono. 🙏');
      await load();
    } catch (err) { setError(err.message); }
  }

  async function boxSubmit(e) {
    e.preventDefault(); setError('');
    const f = new FormData(e.target);
    const payload = { icon: f.get('icon'), title: f.get('title'), description: f.get('description'), category: f.get('category'), url: f.get('url'), badge: f.get('badge'), element: f.get('element'), sortOrder: f.get('sortOrder') };
    try {
      if (editing) await api('/api/boxes', { method: 'PATCH', body: JSON.stringify({ id: editing.id, ...payload }) });
      else await api('/api/boxes', { method: 'POST', body: JSON.stringify(payload) });
      setEditing(null); e.target.reset(); setNotice('Caixa salva!'); await load();
    } catch (err) { setError(err.message); }
  }

  async function decide(id, status) {
    try { await api('/api/suggestions', { method: 'PATCH', body: JSON.stringify({ id, status }) }); await load(); }
    catch (err) { setError(err.message); }
  }

  return (
    <>
      <div className="topbar"><div className="topbar-in">
        <div className="brand"><div className="mark">❤️‍🔥</div>
          <div><b>SAM Hub</b><small>criado por Marcelo da Silva Reis</small></div>
        </div>
        <button className="btn whats" onClick={share}>📲 Compartilhar</button>
        {me ? (
          <>
            <span className="pill">{me.isAdmin ? '👑 ' : ''}@{me.nickname}</span>
            <button className="btn ghost" onClick={async () => { await api('/api/auth', { method: 'POST', body: JSON.stringify({ action: 'logout' }) }); load(); }}>Sair</button>
          </>
        ) : (
          <>
            <button className="btn ghost" onClick={() => { setError(''); setModal('login'); }}>Entrar</button>
            <button className="btn gold" onClick={() => { setError(''); setModal('register'); }}>Criar conta grátis</button>
          </>
        )}
      </div></div>

      <main className="wrap">
        <header className="hero">
          <div className="elements">🌍 ☀️ ☄️ 🌊 ❤️‍🔥</div>
          <h1>Tudo do Marcelo,<br /><span className="grad">num lugar só.</span></h1>
          <p>Cada projeto na sua caixinha: comunidade, mídia, jogos, estudos e negócios. Entre grátis para ver — e, para usar, crie sua conta e aproveite {config.trialDays} dias grátis.</p>
          <div className="cta">
            {!me && <button className="btn gold" onClick={() => setModal('register')}>Começar grátis</button>}
            <button className="btn whats" onClick={share}>📲 Compartilhar no WhatsApp</button>
          </div>
          {me && (
            <div className="status">
              {access.state === 'dono' && <>👑 Você é o <b>dono</b> do SAM Hub: acesso livre para sempre.</>}
              {access.state === 'teste' && <>🎁 Período grátis ativo: faltam <b>{access.daysLeft} dia(s)</b> para usar tudo sem pagar.</>}
              {access.state === 'expirado' && (config.mercadoPagoUrl
                ? <>⏰ Seu período grátis acabou. <button className="switch" onClick={() => setModal('assinatura')}>Ver assinatura</button> para continuar usando.</>
                : <>🎁 Seu período grátis acabou, mas por enquanto <b>ninguém está cobrando nada</b> por aqui. Aproveite!</>)}
            </div>
          )}
          {notice && <div className="status">{notice}</div>}
          {error && !modal && <div className="status" style={{ color: '#ffb4b4' }}>{error}</div>}
        </header>

        <div className="grid">
          {boxes.map((box, i) => (
            <article className="box" key={box.id} style={{ '--accent': ELEMENT_COLOR[box.element] || 'var(--gold)', animationDelay: `${i * 70}ms` }}>
              <div className="icon">{box.icon}</div>
              <h3>{box.title}</h3>
              <p>{box.description}</p>
              <div className="foot"><span className="cat">{box.category}</span>
                <span className={`badge ${box.badge}`}>{BADGE_LABEL[box.badge] || box.badge}</span></div>
              <button className="btn open" onClick={() => openBox(box)}>
                {box.badge === 'em-breve' || !box.url ? 'Em breve ✨' : me ? 'Abrir projeto →' : 'Entrar grátis para usar'}
              </button>
              {me?.isAdmin && (
                <div className="foot" style={{ marginTop: 10 }}>
                  <button className="btn small ghost" onClick={() => setEditing(box)}>Editar</button>
                  <button className="btn small ghost" onClick={async () => { if (confirm(`Remover a caixa “${box.title}”?`)) { await api('/api/boxes', { method: 'DELETE', body: JSON.stringify({ id: box.id }) }); load(); } }}>Remover</button>
                </div>
              )}
            </article>
          ))}
        </div>

        <section className="panel">
          <h2>✨ Sugerir um projeto</h2>
          <p className="sub">Sabe criar? Sugira seu projeto para virar uma caixinha aqui dentro. Ele entra como <b>aguardando aprovação</b> e o dono aprova.</p>
          {me ? (
            <form onSubmit={suggestSubmit}>
              <div className="row">
                <div><label>Nome do projeto</label><input name="title" required maxLength="80" placeholder="Ex.: Meu app de receitas" /></div>
                <div><label>Categoria</label><input name="category" maxLength="40" placeholder="Ex.: Ferramentas" /></div>
              </div>
              <label>Descrição curta</label><textarea name="description" rows="2" maxLength="300" placeholder="O que ele faz, em uma frase?" />
              <label>Link do projeto</label><input name="url" placeholder="https://..." />
              <button className="btn gold" type="submit">Enviar sugestão</button>
            </form>
          ) : (
            <button className="btn gold" onClick={() => setModal('register')}>Criar conta grátis para sugerir</button>
          )}
          {suggestions.length > 0 && (
            <div style={{ marginTop: 18 }}>
              {suggestions.map((s) => (
                <div className="item" key={s.id}>
                  <div className="grow"><b>{s.title}</b> <span className={`pill ${s.status}`}>{s.status === 'pendente' ? 'aguardando aprovação' : s.status}</span>
                    <small>{s.description}{s.author ? ` · por @${s.author}` : ''}{s.url ? ` · ${s.url}` : ''}</small></div>
                  {me?.isAdmin && s.status === 'pendente' && (
                    <>
                      <button className="btn small gold" onClick={() => decide(s.id, 'aprovada')}>Aprovar</button>
                      <button className="btn small ghost" onClick={() => decide(s.id, 'rejeitada')}>Rejeitar</button>
                    </>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>

        {me?.isAdmin && (
          <section className="panel">
            <h2>👑 Área do dono</h2>
            <p className="sub">{editing ? `Editando a caixa “${editing.title}”.` : 'Adicione uma caixa nova. A ordem é pelo número: menor aparece primeiro.'}</p>
            <form onSubmit={boxSubmit} key={editing?.id || 'nova'}>
              <div className="row">
                <div><label>Ícone (emoji)</label><input name="icon" defaultValue={editing?.icon || '📦'} maxLength="8" /></div>
                <div><label>Título</label><input name="title" required defaultValue={editing?.title || ''} maxLength="80" /></div>
              </div>
              <label>Descrição</label><textarea name="description" rows="2" maxLength="300" defaultValue={editing?.description || ''} />
              <div className="row">
                <div><label>Categoria</label><input name="category" defaultValue={editing?.category || 'Geral'} maxLength="40" /></div>
                <div><label>Link (vazio = em breve)</label><input name="url" defaultValue={editing?.url || ''} placeholder="https://..." /></div>
              </div>
              <div className="row">
                <div><label>Selo</label><select name="badge" defaultValue={editing?.badge || 'gratis'}>
                  <option value="gratis">Grátis</option><option value="teste">Teste grátis</option><option value="em-breve">Em breve</option></select></div>
                <div><label>Elemento (cor)</label><select name="element" defaultValue={editing?.element || 'coracao'}>
                  <option value="terra">🌍 Terra</option><option value="fogo">☀️ Fogo</option><option value="ar">☄️ Ar</option>
                  <option value="agua">🌊 Água</option><option value="coracao">❤️‍🔥 Coração</option></select></div>
              </div>
              <label>Ordem</label><input name="sortOrder" type="number" defaultValue={editing?.sort_order ?? 100} />
              <button className="btn gold" type="submit">{editing ? 'Salvar caixa' : 'Adicionar caixa'}</button>
              {editing && <button className="btn ghost" type="button" style={{ marginLeft: 8 }} onClick={() => setEditing(null)}>Cancelar</button>}
            </form>

            <h2 style={{ marginTop: 34 }}>Membros ({members.length})</h2>
            {members.map((m) => (
              <div className="item" key={m.id}>
                <div className="grow"><b>{m.display_name}</b> <span className="pill">@{m.nickname}</span>
                  <small>{m.is_admin ? 'dono 👑' : m.access.state === 'teste' ? `teste grátis: ${m.access.daysLeft} dia(s)` : 'teste expirado'} · desde {new Date(m.created_at).toLocaleDateString('pt-BR')}</small></div>
                {!m.is_admin && <button className="btn small ghost" onClick={async () => { if (confirm(`Remover @${m.nickname}?`)) { await api('/api/members', { method: 'DELETE', body: JSON.stringify({ id: m.id }) }); load(); } }}>Remover</button>}
              </div>
            ))}
          </section>
        )}

        <footer>
          <div className="sig">SAM Hub ❤️‍🔥</div>
          criado por Marcelo da Silva Reis · 🌍 Terra · ☀️ Fogo · ☄️ Ar · 🌊 Água
        </footer>
      </main>

      {modal && (
        <div className="modal-bg" onClick={() => setModal(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            {modal === 'assinatura' ? (
              <>
                <h2>Continuar usando 💛</h2>
                <p className="sub">Seu período grátis de {config.trialDays} dias acabou. Assine para continuar usando todos os projetos do SAM Hub.</p>
                {config.mercadoPagoUrl ? (
                  <a className="btn gold" style={{ width: '100%', justifyContent: 'center' }} href={config.mercadoPagoUrl} target="_blank" rel="noreferrer">Assinar pelo Mercado Pago</a>
                ) : (
                  <div className="ok">A assinatura está chegando em breve. Por enquanto, aproveite para ver as caixinhas — e volte logo! 🙏</div>
                )}
                <p className="sub" style={{ marginTop: 16 }}><button className="switch" onClick={() => setModal(null)}>Agora não</button></p>
              </>
            ) : (
              <>
                <h2>{modal === 'register' ? 'Criar conta grátis' : 'Entrar'}</h2>
                <p className="sub">{modal === 'register' ? `Usuário e senha, sem e-mail. Você ganha ${config.trialDays} dias grátis para usar tudo.` : 'Que bom te ver de novo!'}</p>
                {error && <div className="error">{error}</div>}
                <form onSubmit={(e) => authSubmit(e, modal)}>
                  {modal === 'register' && <><label>Seu nome</label><input name="displayName" maxLength="60" placeholder="Como quer ser chamado?" /></>}
                  <label>Apelido (usuário)</label><input name="nickname" required placeholder="ex.: maria.silva" autoCapitalize="none" />
                  <label>Senha</label><input name="password" type="password" required minLength="6" placeholder="Mínimo 6 caracteres" />
                  <button className="btn gold" style={{ width: '100%', justifyContent: 'center' }} type="submit">
                    {modal === 'register' ? 'Criar conta e começar grátis' : 'Entrar'}
                  </button>
                </form>
                <p className="sub" style={{ marginTop: 16 }}>
                  {modal === 'register'
                    ? <>Já tem conta? <button className="switch" onClick={() => { setError(''); setModal('login'); }}>Entrar</button></>
                    : <>Ainda não tem conta? <button className="switch" onClick={() => { setError(''); setModal('register'); }}>Criar grátis</button></>}
                </p>
              </>
            )}
          </div>
        </div>
      )}
    </>
  );
}
