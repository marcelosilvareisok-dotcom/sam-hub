'use client';
import { useCallback, useEffect, useState } from 'react';
import Social from './social';
import HubAssistant from './hub-assistant';
import ShareCorner from './share-corner';
import PasswordInput from './password-input';

const ELEMENT_COLOR = { terra: 'var(--terra)', fogo: 'var(--fogo)', ar: 'var(--ar)', agua: 'var(--agua)', coracao: 'var(--coracao)' };
const BADGE_LABEL = { gratis: 'Grátis', teste: 'Grátis', 'em-breve': 'Em breve' };
const SHARE_MESSAGE = 'Conheça o HUB 🙏 Tudo num só lugar, pra todo mundo: comunidade, ideias, amigos e projetos que resolvem problemas reais — 100% grátis. Entra pra ver: ';
const NAV_ITEMS = [
  ['caixinhas', '📦 Caixinhas'],
  ['ideias', '💡 Ideias'],
  ['cinema', '🎬 Cinema'],
  ['contribua', '🤲 Contribua'],
  ['amigos', '👥 Amigos'],
  ['minha-pagina', '🔗 Minha página'],
];

async function api(path, options = {}) {
  let res;
  try {
    res = await fetch(path, { headers: { 'Content-Type': 'application/json' }, ...options });
  } catch {
    throw new Error('Sem internet agora. Entrar na conta e enviar dados precisa de internet — o que já foi visto continua salvo no celular.');
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'Algo deu errado. Tente de novo.');
  return data;
}


function fmtDateTime(v) {
  if (!v) return 'nunca entrou';
  return new Date(v).toLocaleString('pt-BR', { timeZone: 'America/Belem', dateStyle: 'short', timeStyle: 'short' });
}
function toLocalInput(v) {
  if (!v) return '';
  const d = new Date(v);
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

// Editor de permissões de um membro (só aparece no painel do dono).
function MemberAdmin({ member, onSave, onRemove, onResetPassword }) {
  const [canSuggest, setCanSuggest] = useState(member.can_suggest);
  const [canAccessBoxes, setCanAccessBoxes] = useState(member.can_access_boxes);
  const [canSocial, setCanSocial] = useState(member.can_social !== false);
  const [accessStart, setAccessStart] = useState(toLocalInput(member.access_start));
  const [accessEnd, setAccessEnd] = useState(toLocalInput(member.access_end));
  const [hoursStart, setHoursStart] = useState(member.allowed_hours_start ?? '');
  const [hoursEnd, setHoursEnd] = useState(member.allowed_hours_end ?? '');
  const [saved, setSaved] = useState(false);
  const [reset, setReset] = useState(null); // código de recuperação gerado (mostrado uma vez)
  async function save() {
    await onSave({
      id: member.id, canSuggest, canAccessBoxes, canSocial,
      accessStart: accessStart ? new Date(accessStart).toISOString() : null,
      accessEnd: accessEnd ? new Date(accessEnd).toISOString() : null,
      hoursStart: hoursStart === '' ? null : Number(hoursStart),
      hoursEnd: hoursEnd === '' ? null : Number(hoursEnd),
    });
    setSaved(true); setTimeout(() => setSaved(false), 2500);
  }
  return (
    <div className="item">
      <div className="grow">
        <b>{member.display_name}</b> <span className="pill">@{member.nickname}</span>
        <span className="pill">{member.has_email ? '✉️ tem e-mail de recuperação' : 'sem e-mail de recuperação'}</span>
        {member.neverEntered && <span className="pill rejeitada">nunca entrou</span>}
        <small>
          Último acesso: {fmtDateTime(member.last_login_at)} · {member.login_count} entrada(s) ·
          cadastro em {new Date(member.created_at).toLocaleDateString('pt-BR')}
          {member.permissions && !member.permissions.withinWindow ? ` · ⏰ ${member.permissions.reason}` : ''}
        </small>
        <div className="perm-grid">
          <label className="check"><input type="checkbox" checked={canAccessBoxes} onChange={(e) => setCanAccessBoxes(e.target.checked)} /> Acessar caixinhas</label>
          <label className="check"><input type="checkbox" checked={canSuggest} onChange={(e) => setCanSuggest(e.target.checked)} /> Sugerir projeto</label>
          <label className="check"><input type="checkbox" checked={canSocial} onChange={(e) => setCanSocial(e.target.checked)} /> Social (ideias, amigos, conversa e Contribua)</label>
          <div><label>Acesso a partir de (opcional)</label>
            <input type="datetime-local" value={accessStart} onChange={(e) => setAccessStart(e.target.value)} /></div>
          <div><label>Acesso até (opcional)</label>
            <input type="datetime-local" value={accessEnd} onChange={(e) => setAccessEnd(e.target.value)} /></div>
          <div><label>Horário liberado: das (0–23, opcional)</label>
            <input type="number" min="0" max="23" value={hoursStart} onChange={(e) => setHoursStart(e.target.value)} placeholder="ex.: 8" /></div>
          <div><label>às (1–24, opcional)</label>
            <input type="number" min="1" max="24" value={hoursEnd} onChange={(e) => setHoursEnd(e.target.value)} placeholder="ex.: 22" /></div>
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button className="btn small gold" onClick={save}>{saved ? 'Salvo ✓' : 'Salvar permissões'}</button>
          <button className="btn small ghost" onClick={async () => {
            if (!confirm(`Gerar código de recuperação de senha para @${member.nickname}? O código anterior dele para de valer.`)) return;
            const d = await onResetPassword(member.id);
            if (d) setReset(d);
          }}>🔑 Gerar código de recuperação</button>
          <button className="btn small ghost" onClick={onRemove}>Remover membro</button>
        </div>
        {reset && (
          <div className="reset-code">
            🔑 Código para <b>@{reset.nickname}</b> (vale {reset.ttlHours}h, uso único — copie agora, ele não aparece de novo):<br />
            <b>{reset.resetCode}</b><br />
            Passe para a pessoa e peça para ela abrir <b>{typeof window !== 'undefined' ? window.location.origin : ''}{reset.resetLink}</b> ou
            entrar em “Esqueci minha senha” → já tenho um código. Depois de usar, oriente cadastrar um e-mail em Meu perfil.
          </div>
        )}
      </div>
    </div>
  );
}

export default function Home() {
  const [boxes, setBoxes] = useState([]);
  const [ownerLinks, setOwnerLinks] = useState([]);
  const [ownerName, setOwnerName] = useState('');
  const [me, setMe] = useState(null);
  const [access, setAccess] = useState({ state: 'visitante' });
  const [permissions, setPermissions] = useState(null);
  const [modal, setModal] = useState(null); // 'login' | 'register' | 'forgot'
  const [forgotMsg, setForgotMsg] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [suggestions, setSuggestions] = useState([]);
  const [members, setMembers] = useState([]);
  const [admin, setAdmin] = useState(null); // { stats, logs } do painel do dono
  const [editing, setEditing] = useState(null);
  const [launch, setLaunch] = useState(null); // 🏆 lançamento do dia
  const [memberProjects, setMemberProjects] = useState([]);
  const [welcome, setWelcome] = useState(false); // painel de boas-vindas
  const [howHint, setHowHint] = useState(false); // indicador "comece por aqui" (1ª visita)
  const [showSuggest, setShowSuggest] = useState(false); // formulário recolhido
  const [activeSection, setActiveSection] = useState('caixinhas');

  const load = useCallback(async () => {
    // Offline: mostra as caixinhas já vistas (guardadas no celular).
    // Login e dados novos precisam de internet.
    let b;
    try {
      b = await api('/api/boxes');
      try { localStorage.setItem('sam-hub-caixinhas', JSON.stringify(b.boxes)); } catch { /* sem problema */ }
    } catch (err) {
      let saved = null;
      try { saved = JSON.parse(localStorage.getItem('sam-hub-caixinhas') || 'null'); } catch { /* sem problema */ }
      if (!saved) throw err;
      b = { boxes: saved };
      setNotice('📴 Sem internet: mostrando as caixinhas já salvas no seu celular. Entrar na conta e dados novos precisam de internet.');
    }
    const a = await api('/api/auth').catch(() => ({ user: null, access: { state: 'visitante' }, permissions: null }));
    const r = await api('/api/ranking').catch(() => ({ launch: null }));
    setLaunch(r.launch);
    setBoxes(b.boxes); setOwnerLinks(b.ownerLinks || []); setOwnerName(b.ownerName || ''); setMemberProjects(b.memberProjects || []); setMe(a.user); setAccess(a.access); setPermissions(a.permissions);
    if (a.user) {
      const s = await api('/api/suggestions').catch(() => ({ suggestions: [] }));
      setSuggestions(s.suggestions);
      if (a.user.isAdmin) {
        const adm = await api('/api/admin').catch(() => null);
        if (adm) { setAdmin(adm); setMembers(adm.members); }
      }
    } else { setSuggestions([]); setMembers([]); setAdmin(null); }
  }, []);

  useEffect(() => { load().catch((e) => setError(e.message)); }, [load]);

  // Menu principal: destaca a seção que está na tela, sem tirar o foco de ninguém.
  useEffect(() => {
    const sections = NAV_ITEMS.map(([id]) => document.getElementById(id)).filter(Boolean);
    if (!sections.length || typeof IntersectionObserver === 'undefined') return undefined;
    const observer = new IntersectionObserver((entries) => {
      const visible = entries.filter((entry) => entry.isIntersecting)
        .sort((a, b) => Math.abs(a.boundingClientRect.top) - Math.abs(b.boundingClientRect.top))[0];
      if (visible) setActiveSection(visible.target.id);
    }, { rootMargin: '-30% 0px -58% 0px' });
    sections.forEach((section) => observer.observe(section));
    return () => observer.disconnect();
  }, [me?.id]);

  // Boas-vindas: aparece na primeira visita/cadastro, some e não volta
  // (preferência no aparelho e, logado, também na conta). Não bloqueia nada.
  useEffect(() => {
    let seen = false; let hintSeen = false;
    try {
      seen = localStorage.getItem('hub-boas-vindas') === 'visto';
      hintSeen = localStorage.getItem('hub-dica-como-funciona') === 'visto';
    } catch { /* sem problema */ }
    if (!seen && !me?.welcomeSeen) { setWelcome(true); if (!hintSeen) setHowHint(true); }
  }, [me?.id, me?.welcomeSeen]);
  // Indicador discreto apontando pro "❓ Como funciona" na primeira visita:
  // some ao abrir a explicação, ao fechar as boas-vindas ou no ✕ dele.
  function dismissHowHint() {
    setHowHint(false);
    try { localStorage.setItem('hub-dica-como-funciona', 'visto'); } catch { /* sem problema */ }
  }
  function openWelcome() { setWelcome(true); dismissHowHint(); }
  function closeWelcome() {
    setWelcome(false);
    dismissHowHint();
    try { localStorage.setItem('hub-boas-vindas', 'visto'); } catch { /* sem problema */ }
    if (me) api('/api/profile', { method: 'PATCH', body: JSON.stringify({ welcomeSeen: true }) }).catch(() => {});
  }

  function share() {
    const url = 'https://wa.me/?text=' + encodeURIComponent(SHARE_MESSAGE + window.location.origin);
    window.open(url, '_blank');
  }

  function openBox(box) {
    if (box.badge === 'em-breve') { setNotice(`“${box.title}” está em breve. Crie sua conta grátis e a gente te avisa por aqui quando abrir.`); return; }
    if (!me) { setModal('register'); return; }
    // 100% gratuito: só a permissão definida pelo dono pode limitar o acesso.
    if (permissions && !permissions.canAccessBoxes) {
      setNotice(permissions.reason || 'O dono desativou o acesso às caixinhas para a sua conta. Fale com o Marcelo.');
      return;
    }
    if (!box.url) { setNotice(`“${box.title}” está em breve.`); return; }
    window.open(box.url, '_blank');
  }

  async function authSubmit(e, mode) {
    e.preventDefault(); setError('');
    const f = new FormData(e.target);
    try {
      await api('/api/auth', { method: 'POST', body: JSON.stringify({ action: mode, nickname: f.get('nickname'), identifier: f.get('nickname'), displayName: f.get('displayName'), email: f.get('email'), password: f.get('password'), termsAccepted: f.get('terms') === 'on' }) });
      setModal(null); setNotice(mode === 'register' ? 'Conta criada! Tudo aqui é 100% grátis para usar. 🎉' : 'Bem-vindo de volta!');
      await load();
    } catch (err) { setError(err.message); }
  }

  async function forgotSubmit(e) {
    e.preventDefault(); setError(''); setForgotMsg('');
    const f = new FormData(e.target);
    try {
      const d = await api('/api/password-reset', { method: 'POST', body: JSON.stringify({ identifier: f.get('identifier') }) });
      setForgotMsg(d.message);
    } catch (err) { setError(err.message); }
  }

  async function resetMemberPassword(id) {
    try {
      const d = await api('/api/admin', { method: 'PATCH', body: JSON.stringify({ id, action: 'reset-password' }) });
      setNotice('Código de recuperação gerado! Copie e passe para a pessoa. 🔑');
      return d;
    } catch (err) { setError(err.message); return null; }
  }

  async function suggestSubmit(e) {
    e.preventDefault(); setError('');
    const f = new FormData(e.target);
    try {
      await api('/api/suggestions', { method: 'POST', body: JSON.stringify({ title: f.get('title'), description: f.get('description'), url: f.get('url'), category: f.get('category') }) });
      e.target.reset(); setShowSuggest(false); setNotice('Sugestão enviada! Ela entra como caixa depois da aprovação do dono. 🙏');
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

  async function savePermissions(payload) {
    try {
      await api('/api/admin', { method: 'PATCH', body: JSON.stringify(payload) });
      setNotice('Permissões atualizadas. ✅');
      await load();
    } catch (err) { setError(err.message); throw err; }
  }

  return (
    <>
      <div className="topbar" id="topo">
        <div className="topbar-in">
          <div className="brand"><div className="mark">❤️‍🔥</div>
            <div><b>HUB</b><small>criado por Marcelo da Silva Reis</small></div>
          </div>
          {howHint && (
            <span className="how-hint">comece por aqui 👉
              <button type="button" aria-label="Fechar dica" onClick={dismissHowHint}>✕</button>
            </span>
          )}
          <button className="btn ghost" onClick={openWelcome} aria-label="Como funciona">❓ <span className="hide-mobile">Como funciona</span></button>
          <button className="btn whats topbar-share" onClick={share}>📲 <span className="hide-mobile">Compartilhar</span></button>
          {me ? (
            <>
              {me.isAdmin && <a className="btn gold" href="/painel">👑 <span className="hide-mobile">Painel do dono</span></a>}
              <span className="pill topbar-nick">{me.isAdmin ? '👑 ' : ''}@{me.nickname}</span>
              <button className="btn ghost" onClick={async () => { await api('/api/auth', { method: 'POST', body: JSON.stringify({ action: 'logout' }) }); load(); }}>Sair</button>
            </>
          ) : (
            <>
              <button className="btn ghost" onClick={() => { setError(''); setModal('login'); }}>Entrar</button>
              <button className="btn gold" onClick={() => { setError(''); setModal('register'); }}>Criar conta <span className="hide-mobile">grátis</span></button>
            </>
          )}
        </div>
        <nav className="main-nav" aria-label="Navegação principal do HUB">
          <div className="main-nav-in">
            {NAV_ITEMS.map(([id, label]) => (
              <a key={id} href={`#${id}`} className={activeSection === id ? 'active' : ''}
                aria-current={activeSection === id ? 'true' : undefined}>{label}</a>
            ))}
          </div>
        </nav>
      </div>

      <main className="wrap">
        <header className="hero">
          <div className="elements">🌍 ☀️ ☄️ 🌊 ❤️‍🔥</div>
          <h1>Tudo num só lugar,<br /><span className="grad">pra todo mundo.</span></h1>
          <p>Cada projeto na sua caixinha: comunidade, mídia, jogos, estudos e negócios. <b>100% grátis</b>: entre para ver e crie sua conta para usar tudo.</p>
          <div className="cta">
            {!me && <button className="btn gold" onClick={() => setModal('register')}>Começar grátis</button>}
            <button className="btn whats" onClick={share}>📲 Compartilhar no WhatsApp</button>
          </div>
          {me && (
            <div className="status">
              {access.state === 'dono' && <>👑 Você é o <b>dono</b> do HUB. Acesse pelo botão “Painel do dono” no topo.</>}
              {access.state === 'membro' && (permissions?.withinWindow === false
                ? <>⏰ {permissions.reason}</>
                : <>🎁 Tudo liberado e <b>100% grátis</b> para você. Aproveite!</>)}
            </div>
          )}
          {notice && <div className="status">{notice}</div>}
          {error && !modal && <div className="status" style={{ color: '#ffb4b4' }}>{error}</div>}
        </header>

        <HubAssistant />

        {welcome && (
          <section className="welcome" aria-label="Boas-vindas ao HUB">
            <button className="welcome-close" aria-label="Fechar" onClick={closeWelcome}>✕</button>
            <h2>👋 Bem-vindo ao HUB!</h2>
            <p className="sub">Tudo num só lugar, pra todo mundo — 100% grátis. Em 3 passos:</p>
            <ol className="welcome-steps">
              <li><b>Explore as caixinhas</b> — cada projeto mora na sua, sem nada se perder.</li>
              <li><b>Crie sua conta grátis</b> — deixe ideias, vote, faça amigos e converse.</li>
              <li><b>Monte sua área</b> — suas redes, seus links e seus projetos na sua página, do seu jeito. E compartilhe pra rede crescer. 📲</li>
            </ol>
            <div className="link-row">
              {!me && <button className="btn gold" onClick={() => { closeWelcome(); setModal('register'); }}>Criar conta grátis</button>}
              <button className="btn ghost" onClick={closeWelcome}>Entendi ✓</button>
            </div>
          </section>
        )}

        <section className="home-section" id="caixinhas" aria-labelledby="caixinhas-title">
          <div className="section-head">
            <div>
              <h2 id="caixinhas-title">📦 Caixinhas</h2>
              <p className="sub">Comece por aqui: cada projeto mora na sua caixinha. Toque em um para abrir — tudo <b>100% grátis</b>.</p>
            </div>
            <button className="btn gold section-action" type="button" aria-expanded={showSuggest} aria-controls="sugerir-projeto"
              onClick={() => { if (!me) { setError(''); setModal('register'); } else setShowSuggest((v) => !v); }}>
              {showSuggest ? 'Fechar formulário' : '✨ Sugerir projeto'}
            </button>
          </div>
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

        {memberProjects.length > 0 && (
          <div className="subsection" id="projetos-comunidade">
            <h3>📦 Projetos da comunidade</h3>
            <p className="sub">Projetos criados pelos membros, aprovados pelo dono para aparecer aqui. Crie os seus em <b>Meu perfil → Meus projetos</b>.</p>
            <div className="grid" style={{ marginTop: 8 }}>
              {memberProjects.map((proj) => (
                <article className="box" key={proj.id}>
                  <div className="icon">{proj.icon}</div>
                  <h3>{proj.title}</h3>
                  <p>{proj.description}</p>
                  <div className="foot"><span className="cat">por <a href={`/u/${proj.author}`}>@{proj.author}</a></span>
                    <span className="badge gratis">Grátis</span></div>
                  {proj.url
                    ? <a className="btn open" href={proj.url} target="_blank" rel="noreferrer">Abrir projeto →</a>
                    : <a className="btn open" href={`/u/${proj.author}`}>Ver na página de @{proj.author}</a>}
                </article>
              ))}
            </div>
          </div>
        )}

        {showSuggest && (
          <div className="collapsible-form" id="sugerir-projeto">
          <h3>✨ Sugerir um projeto</h3>
          <p className="sub">Sabe criar? Sugira seu projeto para virar uma caixinha aqui dentro. Ele entra como <b>aguardando aprovação</b> e o dono aprova.</p>
          {me && permissions && !permissions.canSuggest ? (
            <div className="status" style={{ margin: 0 }}>{permissions.reason || 'O dono desativou as sugestões para a sua conta. Fale com o Marcelo.'}</div>
          ) : me ? (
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
          {!me?.isAdmin && suggestions.length > 0 && (
            <div style={{ marginTop: 18 }}>
              {suggestions.map((s) => (
                <div className="item" key={s.id}>
                  <div className="grow"><b>{s.title}</b> <span className={`pill ${s.status}`}>{s.status === 'pendente' ? 'aguardando aprovação' : s.status}</span>
                    <small>{s.description}{s.url ? ` · ${s.url}` : ''}</small></div>
                </div>
              ))}
            </div>
          )}
        </div>
        )}

        </section>

        {launch && (
          <section className="launch" id="lancamento-do-dia" aria-label="Lançamento do dia">
            <div className="launch-tag">🏆 Lançamento do dia</div>
            <p className="launch-intro">O destaque de hoje da comunidade. Veja, vote e ajude a escolher o que cresce.</p>
            <h2>{launch.title}</h2>
            {launch.description && <p>{launch.description}</p>}
            <div className="launch-meta">
              <span className="pill pendente">❤️ {launch.votes_today} voto(s) hoje</span>
              <span className="pill">{launch.kind === 'ideia' ? '💡 ideia' : '🤲 contribuição'} de @{launch.author}</span>
              <a className="btn small gold" href={launch.kind === 'ideia' ? '#ideias' : '#contribua'}>Ver e votar</a>
            </div>
          </section>
        )}

        <Social me={me} permissions={permissions} onNotice={setNotice} onError={setError}
          onOpenRegister={() => { setError(''); setModal('register'); }} reloadHub={load} />

        <section className="panel redes-destaque" id="redes" aria-labelledby="redes-title">
          <div className="section-head">
            <div>
              <h2 id="redes-title">🌐 Redes sociais</h2>
              <p className="sub">Siga, fale com a gente e <b>compartilhe o HUB</b> para a comunidade crescer. Cada membro coloca as próprias redes no perfil.</p>
            </div>
            <button className="btn whats section-action" type="button" onClick={share}>📲 Compartilhar</button>
          </div>
          {ownerLinks.length > 0 && (
            <div className="link-row">
              {ownerLinks.map((l) => (
                <a key={l.key} className="btn gold" href={l.url} target="_blank" rel="noreferrer">{l.icon} {l.label}{ownerName ? ` de ${ownerName}` : ''}</a>
              ))}
            </div>
          )}
          <div className="link-row">
            <button className="btn whats" onClick={share}>📲 Compartilhar no WhatsApp</button>
            <button className="btn ghost" onClick={() => window.open('https://www.facebook.com/sharer/sharer.php?u=' + encodeURIComponent(window.location.origin), '_blank')}>👍 Compartilhar no Facebook</button>
            <button className="btn ghost" onClick={() => window.open('https://twitter.com/intent/tweet?text=' + encodeURIComponent(SHARE_MESSAGE) + '&url=' + encodeURIComponent(window.location.origin), '_blank')}>𝕏 Compartilhar no X</button>
          </div>
        </section>

        {me?.isAdmin && (
          <section className="panel" id="painel-dono" aria-labelledby="painel-dono-title">
            <div className="section-head">
              <div>
                <h2 id="painel-dono-title">👑 Painel do dono</h2>
                <p className="sub">Só você vê esta área: acompanhe acessos, permissões e aprovações. Para os membros, tudo continua <b>100% gratuito</b>.</p>
              </div>
              <a className="btn gold section-action" href="/painel">Abrir painel completo →</a>
            </div>

            {admin?.stats && (
              <div className="stats">
                <div className="stat"><b>{admin.stats.members}</b><small>membros</small></div>
                <div className="stat"><b>{admin.stats.logins_7d}</b><small>entradas (7 dias)</small></div>
                <div className="stat"><b>{admin.stats.never_entered}</b><small>nunca entraram</small></div>
                <div className="stat"><b>{admin.stats.boxes}</b><small>caixinhas</small></div>
                <div className="stat"><b>{admin.stats.pending}</b><small>sugestões pendentes</small></div>
                <div className="stat"><b>{admin.stats.pending_contributions ?? 0}</b><small>contribuições pendentes</small></div>
                <div className="stat"><b>{admin.stats.pending_projects ?? 0}</b><small>projetos p/ home</small></div>
                <div className="stat"><b>{admin.stats.pending_cinema ?? 0}</b><small>cinema pendente</small></div>
              </div>
            )}

            <h2 style={{ marginTop: 30 }}>🕘 Últimos acessos</h2>
            {admin?.logs?.length ? admin.logs.slice(0, 20).map((l) => (
              <div className="item" key={l.id}>
                <div className="grow"><b>{l.display_name}</b> <span className="pill">@{l.nickname}</span>
                  <small>{l.event === 'cadastro' ? '✨ criou a conta e entrou' : 'entrou'} · {fmtDateTime(l.created_at)}</small></div>
              </div>
            )) : <p className="sub">Nenhum acesso registrado ainda.</p>}

            <h2 style={{ marginTop: 30 }}>👥 Membros e permissões ({members.length})</h2>
            <p className="sub">Ative/desative recursos e defina janelas de data e horário por usuário. Campos vazios = sem limite. Horário de Belém.</p>
            {members.filter((m) => !m.is_admin).map((m) => (
              <MemberAdmin key={m.id} member={m} onSave={savePermissions} onResetPassword={resetMemberPassword}
                onRemove={async () => { if (confirm(`Remover @${m.nickname}?`)) { await api('/api/members', { method: 'DELETE', body: JSON.stringify({ id: m.id }) }); load(); } }} />
            ))}
            {members.filter((m) => !m.is_admin).length === 0 && <p className="sub">Nenhum membro ainda além de você.</p>}

            <h2 style={{ marginTop: 30 }}>✨ Sugestões de projetos</h2>
            {suggestions.length ? suggestions.map((sug) => (
              <div className="item" key={sug.id}>
                <div className="grow"><b>{sug.title}</b> <span className={`pill ${sug.status}`}>{sug.status === 'pendente' ? 'aguardando aprovação' : sug.status}</span>
                  <small>{sug.description}{sug.author ? ` · por @${sug.author}` : ''}{sug.url ? ` · ${sug.url}` : ''}</small></div>
                {sug.status === 'pendente' && (
                  <>
                    <button className="btn small gold" onClick={() => decide(sug.id, 'aprovada')}>Aprovar</button>
                    <button className="btn small ghost" onClick={() => decide(sug.id, 'rejeitada')}>Rejeitar</button>
                  </>
                )}
              </div>
            )) : <p className="sub">Nenhuma sugestão ainda.</p>}

            <h2 style={{ marginTop: 30 }}>🤲 Contribuições da comunidade</h2>
            <p className="sub">Código, vídeo e texto que os membros compartilharam. Aprovada, fica pública na área Contribua, com votação.</p>
            {admin?.contributions?.length ? admin.contributions.map((c) => (
              <div className="item" key={c.id}>
                <div className="grow"><b>{c.title}</b> <span className={`pill ${c.status}`}>{c.status === 'pendente' ? 'aguardando aprovação' : c.status}</span>
                  <small>{c.description} · por @{c.author}{c.url ? ` · ${c.url}` : ''}</small>
                  {c.fileUrl && <small><a className="chat-file" href={c.fileUrl} target="_blank" rel="noreferrer">📎 {c.file_name}</a></small>}
                </div>
                {c.status === 'pendente' && (
                  <>
                    <button className="btn small gold" onClick={async () => { try { await api('/api/contributions', { method: 'PATCH', body: JSON.stringify({ id: c.id, action: 'approve' }) }); setNotice('Contribuição aprovada e pública! 🤲'); load(); } catch (err) { setError(err.message); } }}>Aprovar</button>
                    <button className="btn small ghost" onClick={async () => { try { await api('/api/contributions', { method: 'PATCH', body: JSON.stringify({ id: c.id, action: 'reject' }) }); load(); } catch (err) { setError(err.message); } }}>Rejeitar</button>
                  </>
                )}
                <button className="btn small ghost" onClick={async () => { if (confirm(`Apagar a contribuição “${c.title}”?`)) { await api('/api/contributions', { method: 'DELETE', body: JSON.stringify({ id: c.id }) }); load(); } }}>Apagar</button>
              </div>
            )) : <p className="sub">Nenhuma contribuição ainda.</p>}

            <h2 style={{ marginTop: 30 }}>🎬 Indicações de cinema</h2>
            <p className="sub">Filmes e canais legais indicados pelos membros. Aprovada, fica pública na área Diversão — Cinema, com votação. O HUB não hospeda filmes.</p>
            {admin?.cinema?.length ? admin.cinema.map((c) => (
              <div className="item" key={c.id}>
                <div className="grow"><b>{c.title}</b> <span className={`pill ${c.status}`}>{c.status === 'pendente' ? 'aguardando aprovação' : c.status}</span>
                  <small>{c.description} · {c.author ? `por @${c.author}` : 'indicação do dono'} · {c.url}</small></div>
                {c.status === 'pendente' && (
                  <>
                    <button className="btn small gold" onClick={async () => { try { await api('/api/cinema', { method: 'PATCH', body: JSON.stringify({ id: c.id, action: 'approve' }) }); setNotice('Indicação de cinema aprovada e pública! 🎬'); load(); } catch (err) { setError(err.message); } }}>Aprovar</button>
                    <button className="btn small ghost" onClick={async () => { try { await api('/api/cinema', { method: 'PATCH', body: JSON.stringify({ id: c.id, action: 'reject' }) }); load(); } catch (err) { setError(err.message); } }}>Rejeitar</button>
                  </>
                )}
                <button className="btn small ghost" onClick={async () => { if (confirm(`Apagar a indicação “${c.title}”?`)) { await api('/api/cinema', { method: 'DELETE', body: JSON.stringify({ id: c.id }) }); load(); } }}>Apagar</button>
              </div>
            )) : <p className="sub">Nenhuma indicação de cinema ainda.</p>}

            <h2 style={{ marginTop: 30 }}>📦 Projetos dos membros na home</h2>
            <p className="sub">Projeto de membro aparece na página dele sempre. Aqui você aprova (ou não) ele aparecer também na página inicial.</p>
            {admin?.projects?.length ? admin.projects.map((proj) => (
              <div className="item" key={proj.id}>
                <div className="grow"><b>{proj.icon} {proj.title}</b> <span className={`pill ${proj.home_status === 'aprovado' ? 'aprovada' : 'pendente'}`}>{proj.home_status === 'aprovado' ? 'na home ✓' : 'aguardando aprovação'}</span>
                  <small>{proj.description} · por @{proj.author}{proj.url ? ` · ${proj.url}` : ''}</small></div>
                {proj.home_status === 'pendente' && (
                  <>
                    <button className="btn small gold" onClick={async () => { try { await api('/api/projects', { method: 'PATCH', body: JSON.stringify({ id: proj.id, action: 'approve-home' }) }); setNotice('Projeto aprovado na home! 📦'); load(); } catch (err) { setError(err.message); } }}>Aprovar na home</button>
                    <button className="btn small ghost" onClick={async () => { try { await api('/api/projects', { method: 'PATCH', body: JSON.stringify({ id: proj.id, action: 'reject-home' }) }); load(); } catch (err) { setError(err.message); } }}>Não aprovar</button>
                  </>
                )}
                {proj.home_status === 'aprovado' && (
                  <button className="btn small ghost" onClick={async () => { try { await api('/api/projects', { method: 'PATCH', body: JSON.stringify({ id: proj.id, action: 'reject-home' }) }); load(); } catch (err) { setError(err.message); } }}>Tirar da home</button>
                )}
              </div>
            )) : <p className="sub">Nenhum projeto de membro aguardando ou na home ainda.</p>}

            <h2 style={{ marginTop: 30 }}>📦 Caixinhas</h2>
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
                  <option value="gratis">Grátis</option><option value="em-breve">Em breve</option></select></div>
                <div><label>Elemento (cor)</label><select name="element" defaultValue={editing?.element || 'coracao'}>
                  <option value="terra">🌍 Terra</option><option value="fogo">☀️ Fogo</option><option value="ar">☄️ Ar</option>
                  <option value="agua">🌊 Água</option><option value="coracao">❤️‍🔥 Coração</option></select></div>
              </div>
              <label>Ordem</label><input name="sortOrder" type="number" defaultValue={editing?.sort_order ?? 100} />
              <button className="btn gold" type="submit">{editing ? 'Salvar caixa' : 'Adicionar caixa'}</button>
              {editing && <button className="btn ghost" type="button" style={{ marginLeft: 8 }} onClick={() => setEditing(null)}>Cancelar</button>}
            </form>

          </section>
        )}

        <footer>
          <div className="sig">HUB ❤️‍🔥</div>
          criado por Marcelo da Silva Reis · 🌍 Terra · ☀️ Fogo · ☄️ Ar · 🌊 Água
          <nav className="footer-nav" aria-label="Atalhos do HUB">
            {NAV_ITEMS.map(([id, label]) => <a key={id} href={`#${id}`}>{label}</a>)}
            <a href="#redes">🌐 Redes sociais</a>
          </nav>
          <div><a className="footer-link" href="/termos">Termos de Uso e Privacidade</a></div>
        </footer>
      </main>

      <ShareCorner />

      {modal && (
        <div className="modal-bg" onClick={() => setModal(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            {modal === 'forgot' ? (
              <>
                <h2>Esqueci minha senha 🔑</h2>
                <p className="sub">Informe seu <b>apelido ou e-mail</b>. Se sua conta tiver um e-mail
                  cadastrado, enviamos um link para criar uma senha nova (vale 30 minutos, uso único).
                  Sem e-mail cadastrado, fale com o dono do HUB, que ele gera um código para você.</p>
                {error && <div className="error">{error}</div>}
                {forgotMsg && <div className="ok">{forgotMsg}</div>}
                <form onSubmit={forgotSubmit}>
                  <label>Apelido ou e-mail</label>
                  <input name="identifier" required placeholder="ex.: maria.silva ou maria@email.com" autoCapitalize="none" autoComplete="username" />
                  <button className="btn gold" style={{ width: '100%', justifyContent: 'center' }} type="submit">
                    Enviar link de recuperação
                  </button>
                </form>
                <p className="sub" style={{ marginTop: 16 }}>
                  Já tem um código? <a className="switch" href="/recuperar-senha">Criar senha nova com o código</a>
                </p>
                <p className="sub">
                  Lembrou a senha? <button className="switch" onClick={() => { setError(''); setForgotMsg(''); setModal('login'); }}>Entrar</button>
                </p>
              </>
            ) : (
              <>
                <h2>{modal === 'register' ? 'Criar conta grátis' : 'Entrar'}</h2>
                <p className="sub">{modal === 'register'
                  ? 'Apelido e senha. O e-mail é opcional e serve só para recuperar a senha se esquecer — nunca fica público. Tudo 100% grátis.'
                  : 'Que bom te ver de novo! Entre com seu apelido ou e-mail.'}</p>
                {error && <div className="error">{error}</div>}
                <form onSubmit={(e) => authSubmit(e, modal)}>
                  {modal === 'register' && <><label>Seu nome</label><input name="displayName" maxLength="60" placeholder="Como quer ser chamado?" /></>}
                  <label>{modal === 'register' ? 'Apelido (usuário)' : 'Apelido ou e-mail'}</label>
                  <input name="nickname" required placeholder={modal === 'register' ? 'ex.: maria.silva' : 'ex.: maria.silva ou maria@email.com'} autoCapitalize="none" autoComplete="username" />
                  {modal === 'register' && (
                    <><label>E-mail (opcional, só para recuperar a senha)</label>
                    <input name="email" type="email" placeholder="ex.: maria@email.com" autoCapitalize="none" autoComplete="email" /></>
                  )}
                  <label>Senha</label>
                  <PasswordInput name="password" placeholder="Mínimo 6 caracteres"
                    autoComplete={modal === 'register' ? 'new-password' : 'current-password'} />
                  {modal === 'register' && (
                    <div className="terms-accept">
                      <input id="terms-accept" name="terms" type="checkbox" required />
                      <label htmlFor="terms-accept">Li e aceito os</label>
                      <a href="/termos" target="_blank" rel="noreferrer">Termos de Uso e Privacidade</a>
                    </div>
                  )}
                  <button className="btn gold" style={{ width: '100%', justifyContent: 'center' }} type="submit">
                    {modal === 'register' ? 'Criar conta grátis' : 'Entrar'}
                  </button>
                </form>
                {modal === 'login' && (
                  <p className="sub" style={{ marginTop: 14 }}>
                    <button className="switch" onClick={() => { setError(''); setForgotMsg(''); setModal('forgot'); }}>Esqueci minha senha</button>
                  </p>
                )}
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
