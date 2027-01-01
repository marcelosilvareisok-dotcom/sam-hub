'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import Social from './social';
import HubAssistant from './hub-assistant';
import ShareCorner from './share-corner';
import PasswordInput from './password-input';
import HeartParty from './heart-party';
import ElementParty from './element-party';
import OwnerContact from './owner-contact';
import SupportHub from './support-hub';
import MuseInvite from './muse-invite';
import WelcomeCelebration from './welcome-celebration';
import MusicBox from './music-box';
import Aprender from './aprender';
import HubSettings from './hub-settings';
import { BotaoMinimizar, useMinimizado, irParaSecao } from './minimizar';

const ELEMENT_COLOR = { terra: 'var(--terra)', fogo: 'var(--fogo)', ar: 'var(--ar)', agua: 'var(--agua)', coracao: 'var(--coracao)' };
const BADGE_LABEL = { gratis: 'Grátis', teste: 'Grátis', 'em-breve': 'Em breve' };
const SHARE_MESSAGE = 'Oi! Te mando o HUB Criado por Marcelo da Silva Reis: caixinhas e projetos, aprender, cinema, músicas, ideias e comunidade num lugar só. Dá uma olhada sem conta, é grátis: ';
const NAV_ITEMS = [
  ['caixinhas', 'Caixinhas'],
  ['ideias', 'Ideias'],
  ['cinema', 'Cinema'],
  ['musicas', 'Músicas'],
  ['aprender', 'Aprender'],
  ['contribua', 'Contribua'],
  ['amigos', 'Amigos'],
  ['minha-pagina', 'Minha página'],
];

async function api(path, options = {}) {
  let res;
  try {
    res = await fetch(path, { headers: { 'Content-Type': 'application/json' }, ...options });
  } catch {
    throw new Error('Sem internet agora. Pra entrar e enviar coisas precisa de conexão — o que você já viu continua salvo no celular.');
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'Não deu certo agora. Tente de novo daqui a pouco.');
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
        <span className="pill">{member.has_email ? 'tem e-mail de recuperação' : 'sem e-mail de recuperação'}</span>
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
          <button className="btn small gold" onClick={save}>{saved ? 'Salvo' : 'Salvar permissões'}</button>
          <button className="btn small ghost" onClick={async () => {
            if (!confirm(`Gerar código de recuperação de senha para @${member.nickname}? O código anterior dele para de valer.`)) return;
            const d = await onResetPassword(member.id);
            if (d) setReset(d);
          }}>Gerar código de recuperação</button>
          <button className="btn small ghost" onClick={onRemove}>Remover membro</button>
        </div>
        {reset && (
          <div className="reset-code">
            Código para <b>@{reset.nickname}</b> (vale {reset.ttlHours}h, uso único — copie agora, ele não aparece de novo):<br />
            <b>{reset.resetCode}</b><br />
            Passe para a pessoa e peça para ela abrir <b>{typeof window !== 'undefined' ? window.location.origin : ''}{reset.resetLink}</b> ou
            entrar em “Esqueci minha senha” → já tenho um código. Depois de usar, oriente cadastrar um e-mail em Meu perfil.
          </div>
        )}
      </div>
    </div>
  );
}


// Uma caixinha da home. Quem ainda não abriu já começa minimizada pra
// não ocupar espaço; a pessoa maximiza quando quiser (e a escolha fica
// guardada no aparelho). Serve pra qualquer caixinha.
function Caixinha({ box, i, me, onOpen, onEdit, onRemove }) {
  const naoAbriu = box.badge === 'em-breve' || !box.url;
  const [minimizado, alternar] = useMinimizado(`caixinha-${box.id}`, naoAbriu);
  return (
    <article className={`box${minimizado ? ' minimizada' : ''}`}
      style={{ '--accent': ELEMENT_COLOR[box.element] || 'var(--gold)', animationDelay: `${i * 70}ms` }}>
      <div className="box-top">
        <div className="icon">{box.icon}</div>
        <BotaoMinimizar minimizado={minimizado} onClick={alternar} rotulo={`caixinha ${box.title}`} />
      </div>
      <h3>{box.title}</h3>
      {minimizado ? (
        <div className="foot"><span className="cat">{naoAbriu ? 'Ainda não abriu' : box.category}</span>
          <span className={`badge ${box.badge}`}>{BADGE_LABEL[box.badge] || box.badge}</span></div>
      ) : (
        <>
          <p>{box.description}</p>
          <div className="foot"><span className="cat">{box.category}</span>
            <span className={`badge ${box.badge}`}>{BADGE_LABEL[box.badge] || box.badge}</span></div>
          <button className="btn open" onClick={onOpen}>
            {naoAbriu ? 'Ainda não abriu' : 'Abrir →'}
          </button>
          {me?.isAdmin && (
            <div className="foot" style={{ marginTop: 10 }}>
              <button className="btn small ghost" onClick={onEdit}>Editar</button>
              <button className="btn small ghost" onClick={onRemove}>Remover</button>
            </div>
          )}
        </>
      )}
    </article>
  );
}

export default function Home() {
  const [boxes, setBoxes] = useState([]);
  const [ownerLinks, setOwnerLinks] = useState([]);
  const [ownerName, setOwnerName] = useState('');
  const [me, setMe] = useState(null);
  const [ownerGate, setOwnerGate] = useState(false);
  const [clockOn, setClockOn] = useState(true);
  const [access, setAccess] = useState({ state: 'visitante' });
  const [permissions, setPermissions] = useState(null);
  const [modal, setModal] = useState(null); // 'login' | 'register' | 'forgot'
  const [googleEnabled, setGoogleEnabled] = useState(false); // botão só com as chaves ligadas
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
  const [celebration, setCelebration] = useState(false); // comemoração de conta nova ❤️‍🔥🎊
  const celebratedForRef = useRef(null); // conta que já comemorou nesta visita
  const [howHint, setHowHint] = useState(false); // indicador "comece por aqui" (1ª visita)
  const [showSuggest, setShowSuggest] = useState(false); // formulário recolhido
  const [activeSection, setActiveSection] = useState('caixinhas');
  const [caixinhasMinimizado, alternarCaixinhas] = useMinimizado('secao-caixinhas');
  const [redesMinimizado, alternarRedes] = useMinimizado('secao-redes');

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
      setNotice('Sem internet: estou mostrando as caixinhas que já ficaram salvas no seu celular. Pra entrar e ver coisa nova, precisa de conexão.');
    }
    const a = await api('/api/auth').catch(() => ({ user: null, access: { state: 'visitante' }, permissions: null }));
    const r = await api('/api/ranking').catch(() => ({ launch: null }));
    setLaunch(r.launch);
    setBoxes(b.boxes); setOwnerLinks(b.ownerLinks || []); setOwnerName(b.ownerName || ''); setMemberProjects(b.memberProjects || []); setMe(a.user); setAccess(a.access); setPermissions(a.permissions); setGoogleEnabled(!!a.googleEnabled);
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
  // Dono entrando: primeira coisa é perguntar se quer ir pro Painel.
  useEffect(() => {
    if (me?.isAdmin && window.location.pathname !== '/painel'
        && !sessionStorage.getItem('hub-owner-gate-asked')) {
      setOwnerGate(true);
    }
    try { setClockOn(localStorage.getItem('hub-clock-enabled') !== '0'); } catch {}
  }, [me]);

  // Volta do "Entrar com Google": avisa como foi e limpa o endereço.
  useEffect(() => {
    const param = new URLSearchParams(window.location.search).get('google');
    if (!param) return;
    if (param === 'ok') setNotice('Entrou pelo Google. Que bom te ver por aqui.');
    else if (param === 'novo') setNotice('Conta criada pelo Google.');
    else if (param === 'em-breve') setNotice('Entrar com Google chega em breve. Por enquanto, entra com apelido e senha.');
    else setNotice('Não deu pra entrar pelo Google dessa vez. Tenta de novo ou entra com apelido e senha.');
    window.history.replaceState(null, '', window.location.pathname + window.location.hash);
  }, []);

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
    if (!seen && !me?.welcomeSeen) { setWelcome(true); } // um aviso só na chegada: sem dica empilhada
  }, [me?.id, me?.welcomeSeen]);
  // Indicador discreto apontando pro "❓ Como funciona" na primeira visita:
  // some ao abrir a explicação, ao fechar as boas-vindas ou no ✕ dele.
  function dismissHowHint() {
    setHowHint(false);
    try { localStorage.setItem('hub-dica-como-funciona', 'visto'); } catch { /* sem problema */ }
  }
  // Comemoração de conta nova: só na primeira vez. A conta nova nasce com
  // celebrationSeen=false no servidor; quando a comemoração aparece, marca
  // no aparelho e na conta — nos próximos logins, não repete.
  useEffect(() => {
    if (!me || me.celebrationSeen !== false) return;
    if (celebratedForRef.current === me.id) return;
    let seenOnDevice = false;
    try { seenOnDevice = localStorage.getItem(`hub-comemoracao-${me.id}`) === 'visto'; } catch { /* sem problema */ }
    celebratedForRef.current = me.id;
    if (seenOnDevice) {
      // Já comemorou neste aparelho: só acerta a marca na conta.
      api('/api/auth', { method: 'POST', body: JSON.stringify({ action: 'celebration-seen' }) }).catch(() => {});
      return;
    }
    setCelebration(true);
  }, [me?.id, me?.celebrationSeen]);
  function markCelebrationSeen() {
    if (!me) return;
    try { localStorage.setItem(`hub-comemoracao-${me.id}`, 'visto'); } catch { /* sem problema */ }
    api('/api/auth', { method: 'POST', body: JSON.stringify({ action: 'celebration-seen' }) }).catch(() => {});
  }

  function openWelcome() {
    setWelcome(true); dismissHowHint();
    // O painel fica abaixo do hero: rola até ele pra pessoa ver onde abriu,
    // mesmo tocando no "?" no meio da página.
    requestAnimationFrame(() => {
      const el = document.getElementById('como-funciona');
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  }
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
    if (box.badge === 'em-breve') { setNotice(`“${box.title}” ainda não abriu. Quando estiver pronto, aparece aqui.`); return; }
    if (!me) { setModal('register'); return; }
    // 100% gratuito: só a permissão definida pelo dono pode limitar o acesso.
    if (permissions && !permissions.canAccessBoxes) {
      setNotice(permissions.reason || 'O acesso às caixinhas está desligado na sua conta. Fala com o Marcelo pra resolver.');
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
      setModal(null); setNotice(mode === 'register' ? 'Conta criada. Pode usar à vontade, não custa nada.' : 'Que bom te ver de novo.');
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
      setNotice('Código gerado. Copia e passa pra pessoa.');
      return d;
    } catch (err) { setError(err.message); return null; }
  }

  async function suggestSubmit(e) {
    e.preventDefault(); setError('');
    const f = new FormData(e.target);
    if (!me) {
      try { localStorage.setItem('hub-sugestao-rascunho', JSON.stringify({ title: f.get('title'), description: f.get('description'), url: f.get('url'), code: f.get('code'), category: f.get('category') })); } catch { /* sem problema */ }
      setNotice('Tua ideia ficou guardada neste aparelho. Cria tua conta grátis (ou entra) e toca em Enviar de novo pra ela chegar no Marcelo.');
      setModal('register');
      return;
    }
    const code = String(f.get('code') || '').trim();
    const description = [String(f.get('description') || '').trim(), code ? `Código: ${code}` : ''].filter(Boolean).join(' — ').slice(0, 300);
    try {
      await api('/api/suggestions', { method: 'POST', body: JSON.stringify({ title: f.get('title'), description, url: f.get('url'), category: f.get('category') }) });
      e.target.reset(); setShowSuggest(false); setNotice('Sugestão enviada. Se o dono aprovar, ela vira caixinha aqui.');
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
      setEditing(null); e.target.reset(); setNotice('Caixa salva.'); await load();
    } catch (err) { setError(err.message); }
  }

  async function decide(id, status) {
    try { await api('/api/suggestions', { method: 'PATCH', body: JSON.stringify({ id, status }) }); await load(); }
    catch (err) { setError(err.message); }
  }

  async function savePermissions(payload) {
    try {
      await api('/api/admin', { method: 'PATCH', body: JSON.stringify(payload) });
      setNotice('Permissões salvas.');
      await load();
    } catch (err) { setError(err.message); throw err; }
  }

  return (
    <>
      {ownerGate && me?.isAdmin && (
        <div className="owner-gate" role="dialog" aria-modal="true" aria-labelledby="owner-gate-title">
          <div className="owner-gate-card">
            <div style={{ fontSize: 40 }} aria-hidden="true">❤️‍🔥</div>
            <h2 id="owner-gate-title">Oi, Marcelo! Quer ir pro Painel do dono?</h2>
            <p className="sub">Lá você vê se chegou alguém novo, a análise do HUB e continua o processo. Só você vê essa parte.</p>
            <div className="owner-gate-actions">
              <a className="btn gold" href="/painel"
                onClick={() => sessionStorage.setItem('hub-owner-gate-asked', '1')}>👑 Ir pro Painel do dono</a>
              <button className="btn ghost" type="button"
                onClick={() => { sessionStorage.setItem('hub-owner-gate-asked', '1'); setOwnerGate(false); }}>
                Ficar no HUB</button>
            </div>
          </div>
        </div>
      )}
      {celebration && me && (
        <WelcomeCelebration
          name={me.displayName}
          onShown={markCelebrationSeen}
          onClose={() => setCelebration(false)}
        />
      )}
      <div className="topbar" id="topo">
        <div className="topbar-in">
          <div className="brand"><HeartParty />
            <div><b>HUB</b><small>Criado por Marcelo da Silva Reis</small></div>
          </div>
          {howHint && (
            <span className="how-hint">comece por aqui
              <button type="button" aria-label="Fechar dica" onClick={dismissHowHint}>✕</button>
            </span>
          )}
          <button className="btn ghost" onClick={openWelcome} aria-label="Como funciona"><span className="hide-mobile">Como funciona</span><span aria-hidden="true">?</span></button>
          <button className="btn whats topbar-share" onClick={share} aria-label="Compartilhar o HUB no WhatsApp" title="Compartilhar o HUB no WhatsApp"><svg className="whats-icone" viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false"><path fill="currentColor" d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm5.2 14.2c-.2.6-1.3 1.2-1.8 1.2-.5.1-1 .2-3.4-.7-2.9-1.2-4.7-4.1-4.9-4.3-.1-.2-1.1-1.5-1.1-2.9s.7-2 1-2.3c.2-.3.5-.3.7-.3h.5c.2 0 .4 0 .6.5l.9 2.1c.1.2.1.4 0 .6l-.4.6-.4.5c-.1.1-.3.3-.1.6.2.3.8 1.4 1.8 2.2 1.2 1.1 2.3 1.5 2.6 1.6.3.1.5.1.7-.1l1-1.2c.2-.3.4-.2.7-.1l2.1 1c.3.2.5.3.6.4 0 .1 0 .7-.2 1.2Z"/></svg><span className="hide-mobile">Compartilhar</span></button>
          {me ? (
            <>
              {me.isAdmin && <a className="btn gold" href="/painel"><span className="hide-mobile">Painel do dono</span><span className="only-mobile">Painel</span></a>}
              <span className="pill topbar-nick">@{me.nickname}{me.isAdmin ? ' · dono' : ''}</span>
              <button className="btn ghost" onClick={async () => { await api('/api/auth', { method: 'POST', body: JSON.stringify({ action: 'logout' }) }); load(); }}>Sair</button>
            </>
          ) : (
            <>
              <button className="btn ghost" onClick={() => { setError(''); setModal('login'); }}>Entrar</button>
              <button className="btn gold" onClick={() => { setError(''); setModal('register'); }}>Criar conta</button>
            </>
          )}
        </div>
        <nav className="main-nav" aria-label="Navegação principal do HUB">
          <div className="main-nav-in">
            <HubSettings />
            {NAV_ITEMS.map(([id, label]) => (
              <a key={id} href={`#${id}`} onClick={(e) => irParaSecao(e, id)} className={activeSection === id ? 'active' : ''}
                aria-current={activeSection === id ? 'true' : undefined}>{label}</a>
            ))}
            <a href="/por-dentro">Por dentro do HUB</a>
          </div>
        </nav>
      </div>

      <main className="wrap">
        <header className="hero">
          <ElementParty />
          <p className="hub-nome"><strong>HUB</strong><span>Criado por Marcelo da Silva Reis</span></p>
          <h1>Tudo num só lugar,<br /><span className="grad">pra todo mundo.</span></h1>
          <p>Caixinhas e projetos, aprender, cinema, músicas, ideias e comunidade — pra quem quer usar, criar e trocar ideia. Olha à vontade, sem conta. Pra participar, cria a tua: não custa nada.</p>
          <ul className="hub-valor" aria-label="O que tem no HUB">
            <li><a href="#caixinhas" onClick={(e) => irParaSecao(e, 'caixinhas')}>Caixinhas e projetos</a></li><li><a href="#aprender" onClick={(e) => irParaSecao(e, 'aprender')}>Aprender</a></li><li><a href="#cinema" onClick={(e) => irParaSecao(e, 'cinema')}>Cinema</a></li><li><a href="#musicas" onClick={(e) => irParaSecao(e, 'musicas')}>Músicas</a></li><li><a href="#ideias" onClick={(e) => irParaSecao(e, 'ideias')}>Ideias e comunidade</a></li>
          </ul>
          <p className="significado-link"><a href="#significado">O que quer dizer HUB? E “tudo num só lugar, pra todo mundo”?</a></p>
          <div className="cta">
            <a className="btn gold" href="#caixinhas">Ver o que tem aqui</a>
            {!me && <button className="btn ghost" onClick={() => setModal('register')}>Criar minha conta</button>}
            <button className="btn whats" onClick={share}>Mandar no WhatsApp</button>
          </div>
          <figure className="celebrate-example">
            <svg viewBox="0 0 760 360" role="img" aria-label="Celular com coração em chamas no meio dos quatro elementos, dedo tocando e confete com fumacinha celebrando">
              <rect width="760" height="360" rx="18" fill="#0b1020" />
              <g opacity=".55" fill="none" stroke-linecap="round">
                <path d="M30 90 C140 30 210 150 330 95" stroke="#ff7a9e" stroke-width="16" />
                <path d="M430 80 C550 20 620 140 735 75" stroke="#c9b8ff" stroke-width="16" />
                <path d="M25 285 C150 225 220 330 340 275" stroke="#7bc47f" stroke-width="14" />
                <path d="M425 290 C545 230 625 335 738 278" stroke="#6ec3ff" stroke-width="14" />
              </g>
              <g>
                <rect x="105" y="55" width="16" height="8" rx="2" fill="#ff7a9e" transform="rotate(28 113 59)" />
                <rect x="640" y="45" width="16" height="8" rx="2" fill="#ffb347" transform="rotate(-24 648 49)" />
                <rect x="90" y="300" width="16" height="8" rx="2" fill="#6ec3ff" transform="rotate(-30 98 304)" />
                <rect x="665" y="305" width="16" height="8" rx="2" fill="#7bc47f" transform="rotate(25 673 309)" />
                <circle cx="170" cy="130" r="5" fill="#ffb347" /><circle cx="600" cy="140" r="5" fill="#ff7a9e" />
                <circle cx="150" cy="245" r="5" fill="#c9b8ff" /><circle cx="620" cy="250" r="5" fill="#ffb347" />
              </g>
              <rect x="285" y="28" width="190" height="304" rx="30" fill="#111827" stroke="#3b4763" stroke-width="3" />
              <rect x="355" y="42" width="50" height="10" rx="5" fill="#05070d" />
              <circle cx="330" cy="105" r="27" fill="rgba(255,179,71,.18)" stroke="#ffb347" stroke-width="2" />
              <circle cx="430" cy="105" r="27" fill="rgba(201,184,255,.18)" stroke="#c9b8ff" stroke-width="2" />
              <circle cx="330" cy="255" r="27" fill="rgba(123,196,127,.18)" stroke="#7bc47f" stroke-width="2" />
              <circle cx="430" cy="255" r="27" fill="rgba(110,195,255,.18)" stroke="#6ec3ff" stroke-width="2" />
              <text x="330" y="114" textAnchor="middle" fontSize="24">☀️</text>
              <text x="430" y="114" textAnchor="middle" fontSize="24">☄️</text>
              <text x="330" y="264" textAnchor="middle" fontSize="24">🌍</text>
              <text x="430" y="264" textAnchor="middle" fontSize="24">🌊</text>
              <path d="M380 232 C330 195 318 158 340 138 C358 122 378 132 380 148 C382 132 402 122 420 138 C442 158 430 195 380 232 Z" fill="#ff4d7e" stroke="#ffb347" stroke-width="4" />
              <path d="M352 132 C340 112 356 100 350 82 C368 96 366 116 380 104 C394 116 392 96 410 82 C404 100 420 112 408 132 C396 120 364 120 352 132 Z" fill="#ff8a3d" opacity=".9" />
              <circle cx="380" cy="238" r="17" fill="none" stroke="#fff1f5" stroke-width="3" opacity=".85" />
              <circle cx="380" cy="238" r="27" fill="none" stroke="#ff7a9e" stroke-width="2" opacity=".6" />
              <path d="M368 360 L374 262 Q375 246 386 246 Q397 246 397 262 L400 360 Z" fill="#f2b28c" stroke="#d98d63" stroke-width="2" />
              <ellipse cx="386" cy="258" rx="7" ry="10" fill="#ffd9c4" />
            </svg>
            <figcaption>Toca nos elementos e no coração ❤️‍🔥 pra celebrar em tela cheia — o coração faz parte dos elementos.</figcaption>
          </figure>
          {me && (
            <div className="status">
              {access.state === 'dono' && <>Você é o <b>dono</b> da casa. As aprovações e permissões ficam no “Painel do dono”, ali no topo.</>}
              {access.state === 'membro' && (permissions?.withinWindow === false
                ? <>⏰ {permissions.reason}</>
                : <>Tudo liberado pra você, sem custo. Fica à vontade.</>)}
            </div>
          )}
          {notice && <div className="status">{notice}</div>}
          {error && !modal && <div className="status" style={{ color: '#ffb4b4' }}>{error}</div>}
        </header>

        <HubAssistant />

        {welcome && (
          <section className="welcome" id="como-funciona" aria-label="Como funciona o HUB">
            <button className="welcome-close" aria-label="Fechar" onClick={closeWelcome}>✕</button>
            <h2>Como funciona — oi, bem-vindo ao HUB</h2>
            <p className="sub">A ideia é simples: juntar tudo num lugar só, pra ninguém se perder. Rapidinho:</p>
            <ol className="welcome-steps">
              <li><b>Olha à vontade, sem conta</b> — caixinhas, aprender, cinema e o que a comunidade deixou.</li>
              <li><b>Usa uma coisa de cada vez</b> — só o que tu preferir; o resto continua aqui.</li>
              <li><b>Cria tua conta quando quiser participar</b> — ideia, voto, amigo, música e tua página. Grátis.</li>
            </ol>
            <div className="link-row">
              <a className="btn gold" href="#caixinhas" onClick={closeWelcome}>Ver o que tem aqui</a>
              {!me && <button className="btn ghost" onClick={() => { closeWelcome(); setModal('register'); }}>Criar minha conta</button>}
            </div>
          </section>
        )}


        <section className="panel significado" id="significado" aria-labelledby="significado-title">
          <h2 id="significado-title">O que quer dizer HUB</h2>
          <p className="significado-letras" aria-hidden="true"><span>H</span><span>U</span><span>B</span></p>
          <p><b>HUB</b> é uma palavra em inglês pra <b>centro, ponto de encontro</b> — o lugar onde tudo se conecta. Não é sigla de outra coisa: é o nome do ponto onde as coisas se encontram. Aqui, esse ponto é meu: <b>HUB Criado por Marcelo da Silva Reis</b>, uma central multimídia com cara própria, sem parecer outro site.</p>
          <h3>“Tudo num só lugar”</h3>
          <p>Caixinhas e projetos, aprender, cinema, músicas, ideias e comunidade juntos, num lugar só, pra ninguém se perder procurando em dez cantos. Tu usa uma coisa de cada vez, do teu jeito — e o resto continua aqui, esperando.</p>
          <h3>“Pra todo mundo”</h3>
          <p>Qualquer pessoa pode entrar. Olhar não custa nada, participar também não: usa uma caixinha ou usa tudo, deixa tua ideia, cria teu projeto junto. O HUB nasceu da comunidade e cresce com quem chega — primeiro entregar valor, depois o retorno vem.</p>
          <p className="sub">Essa é a filosofia: simples na entrada, completo por trás. Quem quer só uma coisa, usa só uma coisa. Quem quer tudo, tem tudo num só lugar.</p>
        </section>

        <section className="home-section" id="caixinhas" aria-labelledby="caixinhas-title">
          <div className="section-head">
            <div>
              <h2 id="caixinhas-title">📦 Caixinhas</h2>
              <p className="sub">Cada projeto tem seu canto aqui. Toca num pra abrir.</p>
            </div>
            <div className="section-actions">
              <button className="btn gold section-action" type="button" aria-expanded={showSuggest} aria-controls="sugerir-projeto"
                onClick={() => { const abrir = !showSuggest; setShowSuggest(abrir); if (abrir) setTimeout(() => document.getElementById('sugerir-projeto')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 60); }}>
                {showSuggest ? 'Fechar' : 'Sugerir um projeto'}
              </button>
              <BotaoMinimizar minimizado={caixinhasMinimizado} onClick={alternarCaixinhas} rotulo="seção Caixinhas" />
            </div>
          </div>
        {showSuggest && (
          <div className="collapsible-form sugerir-projeto" id="sugerir-projeto">
          <h3>Sugerir um projeto</h3>
          <p className="sub">Conta como tu quer teu projeto. O Marcelo dá uma olhada e, se aprovar, vira caixinha aqui. Tem três jeitos — escolhe o teu:</p>
          <ol className="sugerir-passos">
            <li><b>Sem IA, aqui mesmo:</b> descreve a ideia no formulário abaixo e envia. Não precisa saber programar.</li>
            <li><b>Já tem link ou código:</b> cola no campo próprio, junto com a descrição.</li>
            <li><b>Criar com o Muse:</b> toca no botão “Criar no Muse” mais abaixo, entra com o código <b>F5QX8D</b> quando ele pedir, descreve teu projeto pra ele e depois volta aqui e deixa o link.</li>
          </ol>
          {me && permissions && !permissions.canSuggest ? (
            <div className="status" style={{ margin: 0 }}>{permissions.reason || 'As sugestões estão desligadas na sua conta. Fala com o Marcelo.'}</div>
          ) : (
            <form onSubmit={suggestSubmit}>
              {!me && <p className="status" style={{ margin: '0 0 12px' }}>Pra enviar precisa de conta, mas é grátis e rapidinho. Pode escrever agora: se tocar em enviar sem conta, tua ideia fica guardada neste aparelho e a gente te leva pra criar a conta.</p>}
              <div className="row">
                <div><label>Nome do projeto</label><input name="title" required maxLength="80" placeholder="Ex.: Meu app de receitas" /></div>
                <div><label>Categoria</label><input name="category" maxLength="40" placeholder="Ex.: Ferramentas" /></div>
              </div>
              <label>Descreve como tu quer</label><textarea name="description" rows="4" maxLength="240" placeholder="O que ele faz, pra quem é, como tu imagina a tela..." />
              <div className="row">
                <div><label>Link do projeto (se já tiver)</label><input name="url" placeholder="https://..." /></div>
                <div><label>Código (se tiver)</label><input name="code" maxLength="60" placeholder="Código de convite ou do projeto" /></div>
              </div>
              <div className="link-row">
                <button className="btn gold" type="submit">{me ? 'Enviar pro Marcelo aprovar' : 'Enviar (criar conta grátis)'}</button>
                {!me && <button className="btn ghost" type="button" onClick={() => { setError(''); setModal('login'); }}>Já tenho conta, entrar</button>}
              </div>
            </form>
          )}
          <div className="sugerir-muse">
            <h4>Criar no Muse, passo a passo</h4>
            <p className="sub">1. Toca em “Criar no Muse”. 2. Cria tua conta lá e, quando pedir código de indicação, coloca <b>F5QX8D</b>. 3. Conta tua ideia do teu jeito, como numa conversa. 4. Quando teu projeto ficar pronto, volta aqui, toca em “Sugerir um projeto” e cola o link dele no formulário.</p>
            <a className="btn open" href="https://muse.ai/join" target="_blank" rel="noreferrer">Criar no Muse →</a>
            <p className="sub" style={{ marginTop: 10 }}>Não tem IA ou não quer usar? Sem problema: só descreve aqui em cima e envia. A ideia chega do mesmo jeito.</p>
          </div>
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
        <div hidden={caixinhasMinimizado}>
        <div className="grid">
          {[...new Map(boxes.map((b) => [(b.title || '').trim().toLowerCase(), b])).values()]
            .sort((a, b) => ((a.badge === 'em-breve' || !a.url) ? 1 : 0) - ((b.badge === 'em-breve' || !b.url) ? 1 : 0))
            .map((box, i) => (
            <Caixinha key={box.id} box={box} i={i} me={me}
              onOpen={() => openBox(box)}
              onEdit={() => setEditing(box)}
              onRemove={async () => { if (confirm(`Remover a caixa “${box.title}”?`)) { await api('/api/boxes', { method: 'DELETE', body: JSON.stringify({ id: box.id }) }); load(); } }} />
          ))}
          <article className="box" style={{ '--accent': 'var(--gold)' }}>
            <div className="icon">✨</div>
            <h3>Cria o teu com o Muse</h3>
            <p>Indicação do Marcelo: o HUB nasceu criando com o Muse. Quer criar tua caixinha, teu projeto, tua ideia? Entra pela indicação dele, com o código <b>F5QX8D</b>.</p>
            <div className="foot"><span className="cat">Indicação do dono</span>
              <span className="badge gratis">Pra criar</span></div>
            <a className="btn open" href="https://muse.ai/join" target="_blank" rel="noreferrer">Usar o Muse pra criar →</a>
          </article>
        </div>

        {memberProjects.length > 0 && (
          <div className="subsection" id="projetos-comunidade">
            <h3>📦 Projetos da comunidade</h3>
            <p className="sub">Projetos de quem participa daqui. Os teus você cria em <b>Meu perfil → Meus projetos</b>.</p>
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

        </div>

        </section>

        {launch && (
          <section className="launch" id="lancamento-do-dia" aria-label="Lançamento do dia">
            <div className="launch-tag">Destaque de hoje</div>
            <p className="launch-intro">O que a comunidade mais votou hoje.</p>
            <h2>{launch.title}</h2>
            {launch.description && <p>{launch.description}</p>}
            <div className="launch-meta">
              <span className="pill pendente">{launch.votes_today} voto(s) hoje</span>
              <span className="pill">{launch.kind === 'ideia' ? 'ideia' : 'contribuição'} de @{launch.author}</span>
              <a className="btn small gold" href={launch.kind === 'ideia' ? '#ideias' : '#contribua'}>Ver e votar</a>
            </div>
          </section>
        )}

        <Social me={me} permissions={permissions} onNotice={setNotice} onError={setError}
          onOpenRegister={() => { setError(''); setModal('register'); }} reloadHub={load} />

        <MusicBox me={me} onNotice={setNotice} onError={setError} />

        <Aprender />

        <section className="panel redes-destaque" id="redes" aria-labelledby="redes-title">
          <div className="section-head">
            <div>
              <h2 id="redes-title">🌐 Redes sociais</h2>
              <p className="sub">Se gostou daqui, manda pra alguém. É assim que a comunidade cresce, um convite de cada vez.</p>
            </div>
            <div className="section-actions">
              <button className="btn whats section-action" type="button" onClick={share}>Compartilhar</button>
              <BotaoMinimizar minimizado={redesMinimizado} onClick={alternarRedes} rotulo="seção Redes sociais" />
            </div>
          </div>
          <div hidden={redesMinimizado}>
          {ownerLinks.length > 0 && (
            <div className="link-row">
              {ownerLinks.map((l) => (
                <a key={l.key} className="btn gold" href={l.url} target="_blank" rel="noreferrer">{l.icon} {l.label}{ownerName ? ` de ${ownerName}` : ''}</a>
              ))}
            </div>
          )}
          <div className="link-row">
            <button className="btn whats" onClick={share}>Mandar no WhatsApp</button>
            <button className="btn ghost" onClick={() => window.open('https://www.facebook.com/sharer/sharer.php?u=' + encodeURIComponent(window.location.origin), '_blank')}>Compartilhar no Facebook</button>
            <button className="btn ghost" onClick={() => window.open('https://twitter.com/intent/tweet?text=' + encodeURIComponent(SHARE_MESSAGE) + '&url=' + encodeURIComponent(window.location.origin), '_blank')}>𝕏 Compartilhar no X</button>
          </div>
          <div className="grupo-comunidade">
            <h3>Comunidade no WhatsApp</h3>
            <p className="sub">Criei o grupo <b>HUB Criado por Marcelo da Silva Reis</b> — tudo num só lugar, pra todo mundo. Entra pra tirar dúvida, deixar ideia e participar junto com a gente. Quem quiser, entra; é grátis.</p>
            <a className="btn whats grupo-comunidade-btn" href="https://chat.whatsapp.com/Jnc4zBJyFv89K05zZUHfYh?s=cl&p=a&iam=2" target="_blank" rel="noreferrer" aria-label="Entrar no grupo da comunidade do HUB no WhatsApp">
              <svg className="whats-icone" viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" focusable="false"><path fill="currentColor" d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm5.2 14.2c-.2.6-1.3 1.2-1.8 1.2-.5.1-1 .2-3.4-.7-2.9-1.2-4.7-4.1-4.9-4.3-.1-.2-1.1-1.5-1.1-2.9s.7-2 1-2.3c.2-.3.5-.3.7-.3h.5c.2 0 .4 0 .6.5l.9 2.1c.1.2.1.4 0 .6l-.4.6-.4.5c-.1.1-.3.3-.1.6.2.3.8 1.4 1.8 2.2 1.2 1.1 2.3 1.5 2.6 1.6.3.1.5.1.7-.1l1-1.2c.2-.3.4-.2.7-.1l2.1 1c.3.2.5.3.6.4 0 .1 0 .7-.2 1.2Z"/></svg>
              Entrar no grupo da comunidade
            </a>
          </div>
          <OwnerContact />
          <SupportHub />
          <MuseInvite />
          </div>
        </section>

        {me?.isAdmin && (
          <section className="panel" id="painel-dono" aria-labelledby="painel-dono-title">
            <div className="section-head">
              <div>
                <h2 id="painel-dono-title">Painel do dono</h2>
                <p className="sub">Só você vê esta parte: quem entrou, permissões e o que está esperando aprovação.</p>
              </div>
              <a className="btn gold section-action" href="/painel">Abrir painel completo →</a>
            </div>

            {admin?.stats && (
              <div className="stats">
                <div className="stat"><b>{admin.stats.members}</b><small>membros</small></div>
                <div className="stat"><b>{admin.stats.new_members_7d ?? 0}</b><small>novos membros (7 dias)</small></div>
                <div className="stat"><b>{admin.stats.logins_7d}</b><small>entradas (7 dias)</small></div>
                <div className="stat"><b>{admin.stats.never_entered}</b><small>nunca entraram</small></div>
                <div className="stat"><b>{admin.stats.boxes}</b><small>caixinhas</small></div>
                <div className="stat"><b>{admin.stats.pending}</b><small>sugestões pendentes</small></div>
                <div className="stat"><b>{admin.stats.pending_contributions ?? 0}</b><small>contribuições pendentes</small></div>
                <div className="stat"><b>{admin.stats.pending_projects ?? 0}</b><small>projetos p/ home</small></div>
                <div className="stat"><b>{admin.stats.pending_cinema ?? 0}</b><small>cinema pendente</small></div>
              </div>
            )}


            <h2 style={{ marginTop: 30 }}>🎛️ Controles do HUB</h2>
            <div className="item"><div className="grow">
              <b>🕐 Relógio do HUB</b>
              <small>Relógio clássico no topo, arrastável, com tempo de visita e lembrete de pausa. Vale neste aparelho.</small>
            </div>
              <button className="btn small gold" type="button" onClick={() => {
                const next = !clockOn; setClockOn(next);
                try { localStorage.setItem('hub-clock-enabled', next ? '1' : '0'); } catch {}
                window.location.reload();
              }}>{clockOn ? 'Desligar relógio' : 'Ligar relógio'}</button>
            </div>

            <h2 style={{ marginTop: 30 }}>💰 Plano de monetização a longo prazo</h2>
            <p className="sub">Só você vê este plano. Filosofia do Marcelo: <b>primeiro sempre entregar valor; por último, o valor será entregue de volta como retorno.</b> Regra de ouro: <b>para a pessoa é sempre grátis</b> — quem paga é quem quer aparecer para ela. Igual TV aberta: primeiro a plateia, depois o patrocinador.</p>
            <div className="item"><div className="grow"><b>Fase 1 — Juntar gente (agora)</b><p className="sub">Meta: primeiros 100 membros. Divulgar de graça no WhatsApp, Facebook KuidaPromoções, Instagram e TikTok: “entra, é grátis, toca no coraçãozinho”. Cada pessoa precisa de motivo para voltar (ideias da comunidade, Cinema, músicas) e para chamar outra. Nada de anúncio nem cobrança nesta fase — cobrar cedo espanta todo mundo.</p></div></div>
            <div className="item"><div className="grow"><b>Fase 2 — Primeiros reais sem cobrar do usuário (100–1.000 membros)</b><p className="sub">Links de afiliado nas promoções (a pessoa compra na loja pelo seu link, preço igual para ela, comissão para você) e botão “apoia o HUB” com Pix voluntário, só para quem quiser ajudar. Meta: pagar os custos do HUB (domínio, serviços) sem sair do seu bolso.</p></div></div>
            <div className="item"><div className="grow"><b>Fase 3 — Patrocínio local (1.000+ membros ou comunidade ativa)</b><p className="sub">Lojinha e serviço da sua cidade pagam um valor mensal para ter caixinha de destaque no HUB. Para a pessoa continua grátis; para o negócio, é aparecer para a comunidade. Começar com 1 patrocinador conhecido, preço simbólico, e subir conforme a plateia cresce.</p></div></div>
            <div className="item"><div className="grow"><b>Fase 4 — Anúncio de verdade (muita visita + domínio próprio)</b><p className="sub">Rede de anúncios tipo Google só vale com tráfego grande e domínio próprio. Antes disso rende centavos e polui a casa. Quando chegar a hora, anúncio discreto, sem travar a experiência.</p></div></div>
            <div className="item"><div className="grow"><b>Regras que não mudam</b><p className="sub">Sem paywall, sem cobrar da pessoa para usar, sem vender dado de ninguém, sem anúncio enganoso. Se um dia existir algo pago, é extra opcional de quem quer apoiar — nunca trava do que já é grátis. Crescer devagar e orgânico, sem comprar anúncio no começo.</p></div></div>

            <h2 style={{ marginTop: 30 }}>Novos membros ❤️‍🔥</h2>
            <p className="sub">Quem chegou por último, pra você saber logo que entrou gente nova.</p>
            {admin?.newMembers?.length ? admin.newMembers.map((m) => (
              <div className="item" key={m.id}>
                <div className="grow"><b>{m.display_name}</b> <span className="pill">@{m.nickname}</span>
                  {m.is_recent && <span className="pill novo">novo 🎊</span>}
                  {m.via_google && <span className="pill">pelo Google</span>}
                  {m.is_admin && <span className="pill">dono</span>}
                  <small>criou a conta em {fmtDateTime(m.created_at)} · {m.login_count} entrada(s)</small></div>
              </div>
            )) : <p className="sub">Nenhum membro ainda.</p>}

            <h2 style={{ marginTop: 30 }}>Últimos acessos</h2>
            {admin?.logs?.length ? admin.logs.slice(0, 20).map((l) => (
              <div className="item" key={l.id}>
                <div className="grow"><b>{l.display_name}</b> <span className="pill">@{l.nickname}</span>
                  <small>{{
                    cadastro: 'criou a conta e entrou',
                    'cadastro-google': 'criou a conta pelo Google ❤️‍🔥',
                    'login-google': 'entrou pelo Google',
                  }[l.event] || 'entrou'} · {fmtDateTime(l.created_at)}</small></div>
              </div>
            )) : <p className="sub">Nenhum acesso registrado ainda.</p>}

            <h2 style={{ marginTop: 30 }}>Membros e permissões ({members.length})</h2>
            <p className="sub">Ative/desative recursos e defina janelas de data e horário por usuário. Campos vazios = sem limite. Horário de Belém.</p>
            {members.filter((m) => !m.is_admin).map((m) => (
              <MemberAdmin key={m.id} member={m} onSave={savePermissions} onResetPassword={resetMemberPassword}
                onRemove={async () => { if (confirm(`Remover @${m.nickname}?`)) { await api('/api/members', { method: 'DELETE', body: JSON.stringify({ id: m.id }) }); load(); } }} />
            ))}
            {members.filter((m) => !m.is_admin).length === 0 && <p className="sub">Nenhum membro ainda além de você.</p>}

            <h2 style={{ marginTop: 30 }}>Sugestões de projetos</h2>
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

            <h2 style={{ marginTop: 30 }}>Contribuições da comunidade</h2>
            <p className="sub">Código, vídeo e texto que os membros compartilharam. Aprovada, fica pública na área Contribua, com votação.</p>
            {admin?.contributions?.length ? admin.contributions.map((c) => (
              <div className="item" key={c.id}>
                <div className="grow"><b>{c.title}</b> <span className={`pill ${c.status}`}>{c.status === 'pendente' ? 'aguardando aprovação' : c.status}</span>
                  <small>{c.description} · por @{c.author}{c.url ? ` · ${c.url}` : ''}</small>
                  {c.fileUrl && <small><a className="chat-file" href={c.fileUrl} target="_blank" rel="noreferrer">📎 {c.file_name}</a></small>}
                </div>
                {c.status === 'pendente' && (
                  <>
                    <button className="btn small gold" onClick={async () => { try { await api('/api/contributions', { method: 'PATCH', body: JSON.stringify({ id: c.id, action: 'approve' }) }); setNotice('Contribuição aprovada. Já está pública.'); load(); } catch (err) { setError(err.message); } }}>Aprovar</button>
                    <button className="btn small ghost" onClick={async () => { try { await api('/api/contributions', { method: 'PATCH', body: JSON.stringify({ id: c.id, action: 'reject' }) }); load(); } catch (err) { setError(err.message); } }}>Rejeitar</button>
                  </>
                )}
                <button className="btn small ghost" onClick={async () => { if (confirm(`Apagar a contribuição “${c.title}”?`)) { await api('/api/contributions', { method: 'DELETE', body: JSON.stringify({ id: c.id }) }); load(); } }}>Apagar</button>
              </div>
            )) : <p className="sub">Nenhuma contribuição ainda.</p>}

            <h2 style={{ marginTop: 30 }}>Indicações de cinema</h2>
            <p className="sub">Filmes e canais legais indicados pelos membros. Aprovada, fica pública na área Diversão — Cinema, com votação. O HUB não hospeda filmes.</p>
            {admin?.cinema?.length ? admin.cinema.map((c) => (
              <div className="item" key={c.id}>
                <div className="grow"><b>{c.title}</b> <span className={`pill ${c.status}`}>{c.status === 'pendente' ? 'aguardando aprovação' : c.status}</span>
                  <small>{c.description} · {c.author ? `por @${c.author}` : 'indicação do dono'} · {c.url}</small></div>
                {c.status === 'pendente' && (
                  <>
                    <button className="btn small gold" onClick={async () => { try { await api('/api/cinema', { method: 'PATCH', body: JSON.stringify({ id: c.id, action: 'approve' }) }); setNotice('Indicação aprovada. Já está pública.'); load(); } catch (err) { setError(err.message); } }}>Aprovar</button>
                    <button className="btn small ghost" onClick={async () => { try { await api('/api/cinema', { method: 'PATCH', body: JSON.stringify({ id: c.id, action: 'reject' }) }); load(); } catch (err) { setError(err.message); } }}>Rejeitar</button>
                  </>
                )}
                <button className="btn small ghost" onClick={async () => { if (confirm(`Apagar a indicação “${c.title}”?`)) { await api('/api/cinema', { method: 'DELETE', body: JSON.stringify({ id: c.id }) }); load(); } }}>Apagar</button>
              </div>
            )) : <p className="sub">Nenhuma indicação de cinema ainda.</p>}

            <h2 style={{ marginTop: 30 }}>Projetos dos membros na página inicial</h2>
            <p className="sub">Projeto de membro aparece na página dele sempre. Aqui você aprova (ou não) ele aparecer também na página inicial.</p>
            {admin?.projects?.length ? admin.projects.map((proj) => (
              <div className="item" key={proj.id}>
                <div className="grow"><b>{proj.icon} {proj.title}</b> <span className={`pill ${proj.home_status === 'aprovado' ? 'aprovada' : 'pendente'}`}>{proj.home_status === 'aprovado' ? 'na página inicial' : 'aguardando aprovação'}</span>
                  <small>{proj.description} · por @{proj.author}{proj.url ? ` · ${proj.url}` : ''}</small></div>
                {proj.home_status === 'pendente' && (
                  <>
                    <button className="btn small gold" onClick={async () => { try { await api('/api/projects', { method: 'PATCH', body: JSON.stringify({ id: proj.id, action: 'approve-home' }) }); setNotice('Projeto aprovado. Já aparece na página inicial.'); load(); } catch (err) { setError(err.message); } }}>Aprovar na home</button>
                    <button className="btn small ghost" onClick={async () => { try { await api('/api/projects', { method: 'PATCH', body: JSON.stringify({ id: proj.id, action: 'reject-home' }) }); load(); } catch (err) { setError(err.message); } }}>Não aprovar</button>
                  </>
                )}
                {proj.home_status === 'aprovado' && (
                  <button className="btn small ghost" onClick={async () => { try { await api('/api/projects', { method: 'PATCH', body: JSON.stringify({ id: proj.id, action: 'reject-home' }) }); load(); } catch (err) { setError(err.message); } }}>Tirar da home</button>
                )}
              </div>
            )) : <p className="sub">Nenhum projeto de membro aguardando ou na home ainda.</p>}

            <h2 style={{ marginTop: 30 }}>Caixinhas</h2>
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
                  <option value="terra">Terra</option><option value="fogo">Fogo</option><option value="ar">Ar</option>
                  <option value="agua">Água</option><option value="coracao">Coração</option></select></div>
              </div>
              <label>Ordem</label><input name="sortOrder" type="number" defaultValue={editing?.sort_order ?? 100} />
              <button className="btn gold" type="submit">{editing ? 'Salvar caixa' : 'Adicionar caixa'}</button>
              {editing && <button className="btn ghost" type="button" style={{ marginLeft: 8 }} onClick={() => setEditing(null)}>Cancelar</button>}
            </form>

          </section>
        )}

        <footer>
          <div className="sig">HUB</div>
          criado por Marcelo da Silva Reis · Terra · Fogo · Ar · Água · Coração
          <nav className="footer-nav" aria-label="Atalhos do HUB">
            {NAV_ITEMS.map(([id, label]) => <a key={id} href={`#${id}`} onClick={(e) => irParaSecao(e, id)}>{label}</a>)}
            <a href="#redes">Redes sociais</a>
            <a href="/por-dentro">Por dentro do HUB</a>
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
                <h2>Esqueci minha senha</h2>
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
                <h2>{modal === 'register' ? 'Criar conta' : 'Entrar'}</h2>
                <p className="sub">{modal === 'register'
                  ? 'Só apelido e senha. Se quiser, deixa um e-mail pra recuperar a senha depois — ele nunca fica público.'
                  : 'Que bom te ver de novo. Entra com teu apelido ou e-mail.'}</p>
                {error && <div className="error">{error}</div>}
                {googleEnabled ? (
                  <>
                    <a className="btn google-btn" href="/api/auth/google">Entrar com Google</a>
                    <p className="sub google-note">Sem criar outra senha. Ao entrar pelo Google, você aceita os{' '}
                      <a href="/termos" target="_blank" rel="noreferrer">Termos de Uso e Privacidade</a>.</p>
                    <div className="auth-or" aria-hidden="true"><span>ou com apelido e senha</span></div>
                  </>
                ) : (
                  <p className="sub google-note">Entrar com Google chega em breve.</p>
                )}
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
                    {modal === 'register' ? 'Criar conta' : 'Entrar'}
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
                    : <>Ainda não tem conta? <button className="switch" onClick={() => { setError(''); setModal('register'); }}>Criar conta</button></>}
                </p>
              </>
            )}
          </div>
        </div>
      )}
    </>
  );
}
