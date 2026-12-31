'use client';
import { useCallback, useEffect, useRef, useState } from 'react';

// Rede social do HUB: ideias com votação, amigos, perfil e conversa 1 a 1
// com foto/áudio/arquivo. 100% grátis; o dono pode desligar por usuário.

async function api(path, options = {}) {
  let res;
  try {
    res = await fetch(path, options.body instanceof FormData
      ? options
      : { headers: { 'Content-Type': 'application/json' }, ...options });
  } catch {
    throw new Error('Sem internet agora. Pra ver ideias, amigos e conversa, precisa de conexão.');
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'Não deu certo agora. Tente de novo daqui a pouco.');
  return data;
}

function fmtTime(v) {
  return new Date(v).toLocaleString('pt-BR', { timeZone: 'America/Belem', dateStyle: 'short', timeStyle: 'short' });
}
const LINK_FIELDS_UI = [
  ['whatsapp', 'WhatsApp', 'https://wa.me/55...'],
  ['instagram', 'Instagram', 'https://instagram.com/seuusuario'],
  ['facebook', 'Facebook', 'https://facebook.com/suapagina'],
  ['tiktok', 'TikTok', 'https://tiktok.com/@seuusuario'],
  ['youtube', 'YouTube', 'https://youtube.com/@seucanal'],
  ['site', 'Site / outro', 'https://...'],
];

// Anexa o arquivo ao FormData: tenta Blob (até 5 MB), senão servidor (até 2 MB).
async function attachFile(form, file) {
  if (file.size > 5 * 1024 * 1024) throw new Error('O arquivo pode ter no máximo 5 MB.');
  try {
    const { upload } = await import('@vercel/blob/client');
    const blob = await upload(file.name, file, {
      access: 'public', handleUploadUrl: '/api/blob-upload', contentType: file.type,
    });
    form.set('fileUrl', blob.url);
    form.set('fileName', file.name);
    form.set('fileType', file.type);
    form.set('fileSize', String(file.size));
  } catch {
    if (file.size > 2 * 1024 * 1024) {
      throw new Error('Esse arquivo é grande demais pra enviar agora. Tenta um de até 2 MB.');
    }
    form.set('file', file);
  }
}

const PERIODS = [['hoje', 'Hoje'], ['semana', 'Semana'], ['tudo', 'Tudo']];
const PERIOD_LABEL = { hoje: 'votos hoje', semana: 'votos na semana', tudo: 'votos' };
function RankSeal({ rank }) {
  if (!rank) return null;
  return <div className={`rank-seal ${rank <= 3 ? `r${rank}` : ''}`} title={`${rank}º lugar`}>{rank}º</div>;
}
function fmtSize(n) {
  if (!n) return '';
  return n >= 1024 * 1024 ? `${(n / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`;
}

// Botão "Melhorar com IA": pede uma sugestão ao servidor e mostra para a
// pessoa aceitar ou manter o texto dela — nunca substitui sem confirmar.
// Sem chave configurada no servidor, avisa "IA em breve" e nada quebra.
function AiImprove({ kind, label, title, description, onAccept }) {
  const [busy, setBusy] = useState(false);
  const [suggestion, setSuggestion] = useState(null);
  const [message, setMessage] = useState('');

  async function ask() {
    if (busy) return;
    setMessage('');
    setSuggestion(null);
    if (!title.trim() && !description.trim()) {
      setMessage('Escreve primeiro do teu jeito, mesmo curtinho. Depois a gente ajeita junto.');
      return;
    }
    setBusy(true);
    try {
      const status = await api('/api/ai').catch(() => ({ available: true }));
      if (!status.available) {
        setMessage('Essa ajuda ainda não está ligada. Pode publicar do teu jeito mesmo.');
        return;
      }
      const d = await api('/api/ai', {
        method: 'POST',
        body: JSON.stringify({ kind, title, description }),
      });
      setSuggestion(d.suggestion);
      setMessage(d.remaining != null ? `Pronto. Ainda dá pra pedir ajuda ${d.remaining} vez(es) hoje.` : 'Pronto, dá uma olhada.');
    } catch (e) {
      setMessage(e.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="ai-improve">
      <button type="button" className="btn small ghost" onClick={ask} disabled={busy}>
        {busy ? 'Ajeitando o texto…' : label}
      </button>
      {message && <p className="sub ai-message">{message}</p>}
      {suggestion && (
        <div className="ai-suggestion">
          <b>Uma versão pra você conferir</b>
          {suggestion.title && <div><b>{suggestion.title}</b></div>}
          {suggestion.description && <p className="sub">{suggestion.description}</p>}
          <div className="link-row">
            <button type="button" className="btn small gold" onClick={() => {
              onAccept(suggestion);
              setSuggestion(null);
              setMessage('Pronto. Lê com calma e muda o que não parecer com você.');
            }}>Usar essa versão</button>
            <button type="button" className="btn small ghost" onClick={() => {
              setSuggestion(null);
              setMessage('Beleza, fica o teu texto.');
            }}>Manter o meu texto</button>
          </div>
        </div>
      )}
    </div>
  );
}

export default function Social({ me, permissions, onNotice, onError, onOpenRegister, reloadHub }) {
  const [ideas, setIdeas] = useState([]);
  const [contributions, setContributions] = useState([]);
  const [cinema, setCinema] = useState([]);
  const [contribSending, setContribSending] = useState(false);
  const [ideaTitle, setIdeaTitle] = useState('');
  const [ideaDescription, setIdeaDescription] = useState('');
  const [contribTitle, setContribTitle] = useState('');
  const [contribDescription, setContribDescription] = useState('');
  const [showIdeaForm, setShowIdeaForm] = useState(false);
  const [showCinemaForm, setShowCinemaForm] = useState(false);
  const [showContribForm, setShowContribForm] = useState(false);
  const [period, setPeriod] = useState('semana');
  const [openComments, setOpenComments] = useState(null); // id da ideia aberta
  const [comments, setComments] = useState({}); // ideaId -> lista
  const [social, setSocial] = useState(null); // { members, friends, pendingReceived, pendingSent, unreadTotal }
  const [profile, setProfile] = useState(null);
  const [chatWith, setChatWith] = useState(null);
  const [messages, setMessages] = useState([]);
  const [chatText, setChatText] = useState('');
  const [sending, setSending] = useState(false);
  const chatEndRef = useRef(null);
  const canSocial = !!me && permissions?.canSocial !== false;

  const loadIdeas = useCallback(async (per = period) => {
    const d = await api(`/api/ideas?period=${per}`).catch(() => ({ ideas: [] }));
    setIdeas(d.ideas);
  }, [period]);
  const loadSocial = useCallback(async () => {
    if (!canSocial) { setSocial(null); return; }
    const d = await api('/api/friends').catch(() => null);
    if (d) setSocial(d);
  }, [canSocial]);

  const loadContributions = useCallback(async (per = period) => {
    const d = await api(`/api/contributions?period=${per}`).catch(() => ({ contributions: [] }));
    setContributions(d.contributions);
  }, [period]);
  const loadCinema = useCallback(async () => {
    const d = await api('/api/cinema').catch(() => ({ picks: [] }));
    setCinema(d.picks);
  }, []);
  useEffect(() => { loadIdeas(); loadContributions(); loadCinema(); }, [loadIdeas, loadContributions, loadCinema, me?.id]);
  useEffect(() => { loadSocial(); }, [loadSocial]);

  // Polling leve: não lidas a cada 15s; conversa aberta a cada 5s.
  useEffect(() => {
    if (!canSocial) return undefined;
    const t = setInterval(loadSocial, 15000);
    return () => clearInterval(t);
  }, [canSocial, loadSocial]);

  const loadMessages = useCallback(async (otherId) => {
    const d = await api(`/api/messages?with=${otherId}`);
    setMessages(d.messages);
  }, []);
  useEffect(() => {
    if (!chatWith) return undefined;
    loadMessages(chatWith.id).catch((e) => onError(e.message));
    const t = setInterval(() => loadMessages(chatWith.id).catch(() => {}), 5000);
    return () => clearInterval(t);
  }, [chatWith, loadMessages, onError]);
  useEffect(() => { chatEndRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [messages.length]);

  async function guard(fn) {
    try { onError(''); await fn(); } catch (e) { onError(e.message); }
  }

  async function ideaSubmit(e) {
    e.preventDefault();
    await guard(async () => {
      await api('/api/ideas', { method: 'POST', body: JSON.stringify({ title: ideaTitle, description: ideaDescription }) });
      setIdeaTitle('');
      setIdeaDescription('');
      setShowIdeaForm(false);
      onNotice('Ideia publicada. Agora é com a comunidade.');
      await loadIdeas();
    });
  }

  async function friendAction(action, userId) {
    await guard(async () => {
      await api('/api/friends', { method: 'POST', body: JSON.stringify({ action, userId }) });
      await loadSocial();
    });
  }

  async function openProfile(id) {
    await guard(async () => {
      const d = await api(`/api/profile?id=${id}`);
      setProfile(d.profile);
    });
  }

  async function toggleComments(ideaId) {
    if (openComments === ideaId) { setOpenComments(null); return; }
    setOpenComments(ideaId);
    await guard(async () => {
      const d = await api(`/api/idea-comments?ideaId=${ideaId}`);
      setComments((c) => ({ ...c, [ideaId]: d.comments }));
    });
  }

  async function commentSubmit(e, ideaId) {
    e.preventDefault();
    const body = new FormData(e.target).get('body');
    await guard(async () => {
      const d = await api('/api/idea-comments', { method: 'POST', body: JSON.stringify({ ideaId, body }) });
      e.target.reset();
      setComments((c) => ({ ...c, [ideaId]: [...(c[ideaId] || []), d.comment] }));
      setIdeas((list) => list.map((i) => (i.id === ideaId ? { ...i, comments_count: (i.comments_count || 0) + 1 } : i)));
    });
  }

  async function sendMessage(e) {
    e.preventDefault();
    if (!chatWith || sending) return;
    const fileInput = e.target.elements.file;
    const file = fileInput?.files?.[0];
    if (!chatText.trim() && !file) return;
    setSending(true);
    try {
      const form = new FormData();
      form.set('receiverId', String(chatWith.id));
      form.set('body', chatText.trim());
      if (file) await attachFile(form, file);
      const d = await api('/api/messages', { method: 'POST', body: form });
      setMessages((m) => [...m, d.message]);
      setChatText('');
      if (fileInput) fileInput.value = '';
      loadSocial();
    } catch (err) { onError(err.message); }
    setSending(false);
  }

  async function contributionSubmit(e) {
    e.preventDefault();
    if (contribSending) return;
    const f = new FormData(e.target);
    const file = e.target.elements.file?.files?.[0];
    setContribSending(true);
    try {
      const form = new FormData();
      form.set('title', f.get('title') || '');
      form.set('description', f.get('description') || '');
      form.set('url', f.get('url') || '');
      if (file) await attachFile(form, file);
      await api('/api/contributions', { method: 'POST', body: form });
      e.target.reset();
      setContribTitle('');
      setContribDescription('');
      setShowContribForm(false);
      onNotice('Contribuição enviada. Depois que o dono aprovar, ela aparece pra todo mundo.');
      await loadContributions();
    } catch (err) { onError(err.message); }
    setContribSending(false);
  }


  async function cinemaSubmit(e) {
    e.preventDefault();
    const f = new FormData(e.target);
    await guard(async () => {
      const d = await api('/api/cinema', {
        method: 'POST',
        body: JSON.stringify({ title: f.get('title'), description: f.get('description'), url: f.get('url') }),
      });
      e.target.reset();
      setShowCinemaForm(false);
      onNotice(d.status === 'aprovada'
        ? 'Indicação publicada.'
        : 'Indicação enviada. Depois que o dono aprovar, ela aparece pra todo mundo.');
      await loadCinema();
    });
  }

  return (
    <>
      <section className="panel" id="ideias" aria-labelledby="ideias-title">
        <div className="section-head">
          <div>
            <h2 id="ideias-title">💡 Ideias da comunidade</h2>
            <p className="sub">Tem um problema ou uma ideia? Conta aqui. Quem gostar vota, e a mais votada pode virar caixinha.</p>
          </div>
          {me && canSocial ? (
            <button className="btn gold section-action" type="button" aria-expanded={showIdeaForm} aria-controls="nova-ideia-form"
              onClick={() => setShowIdeaForm((v) => !v)}>{showIdeaForm ? 'Fechar' : 'Nova ideia'}</button>
          ) : !me ? (
            <button className="btn gold section-action" type="button" onClick={onOpenRegister}>Criar conta grátis</button>
          ) : null}
        </div>
        <div className="rank-tabs">
          {PERIODS.map(([key, label]) => (
            <button key={key} className={`btn small ${period === key ? 'gold' : 'ghost'}`}
              onClick={() => { setPeriod(key); loadIdeas(key); loadContributions(key); }}>{label}</button>
          ))}
        </div>
        {me && !canSocial ? (
          <div className="status" style={{ margin: 0 }}>{permissions?.reason || 'O dono desativou a parte social para a sua conta. Fale com o Marcelo.'}</div>
        ) : me && showIdeaForm ? (
          <form id="nova-ideia-form" className="collapsible-form" onSubmit={ideaSubmit}>
            <div className="row">
              <div><label>Título da ideia</label><input name="title" required maxLength="100" placeholder="Ex.: Caixinha de receitas da família" value={ideaTitle} onChange={(e) => setIdeaTitle(e.target.value)} /></div>
              <div><label>Descrição (opcional)</label><input name="description" maxLength="500" placeholder="Conta em uma frase como seria" value={ideaDescription} onChange={(e) => setIdeaDescription(e.target.value)} /></div>
            </div>
            <AiImprove
              kind="ideia"
              label="Melhorar o texto com IA"
              title={ideaTitle}
              description={ideaDescription}
              onAccept={(s) => { if (s.title) setIdeaTitle(s.title); if (s.description) setIdeaDescription(s.description); }}
            />
            <button className="btn gold" type="submit">Publicar ideia</button>
          </form>
        ) : null}
        <div style={{ marginTop: 10 }}>
          {ideas.length === 0 && <p className="sub">Ainda não tem ideia aqui. A primeira pode ser a tua.</p>}
          {ideas.map((idea, i) => (
            <div className={`item idea ${i === 0 && idea.votes_period > 0 ? 'top' : ''}`} key={idea.id}>
              <RankSeal rank={idea.rank} />
              <button
                className={`btn vote ${idea.my_vote ? 'gold' : 'ghost'}`}
                disabled={!canSocial}
                title={canSocial ? (idea.my_vote ? 'Tirar meu voto' : 'Votar nessa ideia') : 'Entre para votar'}
                onClick={() => guard(async () => {
                  await api('/api/ideas', { method: 'PATCH', body: JSON.stringify({ id: idea.id, action: 'vote' }) });
                  await loadIdeas();
                })}
              >
                <span>❤️</span><b>{idea.votes_period}</b><small>{PERIOD_LABEL[period]}</small>
              </button>
              <div className="grow">
                <b>{idea.title}</b>
                {i === 0 && idea.votes_period > 0 && <span className="pill pendente">mais votada</span>}
                {idea.box_id && <span className="pill aprovada">virou caixinha</span>}
                <small>{idea.description}{idea.description ? ' · ' : ''}por @{idea.author}</small>
              </div>
              {me?.isAdmin && !idea.box_id && (
                <button className="btn small gold" onClick={() => guard(async () => {
                  await api('/api/ideas', { method: 'PATCH', body: JSON.stringify({ id: idea.id, action: 'box' }) });
                  onNotice('Virou caixinha. O link você ajeita no Painel do dono.');
                  await loadIdeas(); reloadHub?.();
                })}>Virar caixinha</button>
              )}
              {(me?.isAdmin || me?.id === idea.author_id) && (
                <button className="btn small ghost" onClick={() => guard(async () => {
                  if (!confirm(`Apagar a ideia “${idea.title}”?`)) return;
                  await api('/api/ideas', { method: 'DELETE', body: JSON.stringify({ id: idea.id }) });
                  await loadIdeas();
                })}>Apagar</button>
              )}
              <button className="btn small ghost" onClick={() => toggleComments(idea.id)}>
                {idea.comments_count || 0} comentário(s)
              </button>
              {openComments === idea.id && (
                <div className="comments">
                  {(comments[idea.id] || []).map((c) => (
                    <div className="comment" key={c.id}>
                      <div className="grow"><b>{c.author_name}</b> <span className="pill">@{c.author}</span>
                        <div>{c.body}</div><small>{fmtTime(c.created_at)}</small></div>
                      {(me?.isAdmin || me?.id === c.author_id) && (
                        <button className="btn small ghost" onClick={() => guard(async () => {
                          await api('/api/idea-comments', { method: 'DELETE', body: JSON.stringify({ id: c.id }) });
                          setComments((all) => ({ ...all, [idea.id]: (all[idea.id] || []).filter((x) => x.id !== c.id) }));
                          setIdeas((list) => list.map((i) => (i.id === idea.id ? { ...i, comments_count: Math.max(0, (i.comments_count || 1) - 1) } : i)));
                        })}>Apagar</button>
                      )}
                    </div>
                  ))}
                  {(comments[idea.id] || []).length === 0 && <p className="sub">Ninguém comentou ainda.</p>}
                  {canSocial ? (
                    <form className="comment-form" onSubmit={(e) => commentSubmit(e, idea.id)}>
                      <input name="body" required maxLength="280" placeholder="Comentário curto…" />
                      <button className="btn small gold" type="submit">Comentar</button>
                    </form>
                  ) : (
                    <p className="sub">{me ? 'Parte social desativada para a sua conta.' : 'Entre para comentar.'}</p>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      </section>

      <section className="panel" id="cinema" aria-labelledby="cinema-title">
        <div className="section-head">
          <div>
            <h2 id="cinema-title">🎬 Diversão — Cinema</h2>
            <p className="sub">Indicações de filme e canal pra assistir sem dor de cabeça. Toca em <b>Assistir</b> e vai direto pra plataforma.</p>
          </div>
          {me && canSocial ? (
            <button className="btn gold section-action" type="button" aria-expanded={showCinemaForm} aria-controls="nova-indicacao-cinema"
              onClick={() => setShowCinemaForm((v) => !v)}>{showCinemaForm ? 'Fechar' : 'Indicar filme ou canal'}</button>
          ) : !me ? (
            <button className="btn gold section-action" type="button" onClick={onOpenRegister}>Criar conta grátis</button>
          ) : null}
        </div>
        <p className="sub">Só entra indicação de lugar certo pra assistir. <b>O HUB não guarda filme nenhum</b> — o link te leva pra plataforma.</p>
        {me && !canSocial ? (
          <div className="status" style={{ margin: 0 }}>{permissions?.reason || 'O dono desativou a parte social para a sua conta. Fale com o Marcelo.'}</div>
        ) : me && showCinemaForm ? (
          <form id="nova-indicacao-cinema" className="collapsible-form" onSubmit={cinemaSubmit}>
            <div className="row">
              <div><label>Nome do filme ou canal</label><input name="title" required maxLength="100" placeholder="Ex.: Canal de filmes de ação" /></div>
              <div><label>Descrição curta</label><input name="description" maxLength="300" placeholder="Ex.: filmes completos grátis no YouTube" /></div>
            </div>
            <label>Link de onde assistir (YouTube, Pluto TV, Tubi, Mercado Play, Netflix, Prime Video, Globoplay, Disney+, Max ou Apple TV)</label>
            <input name="url" required placeholder="https://youtube.com/@..." />
            <button className="btn gold" type="submit">Indicar para a comunidade</button>
          </form>
        ) : null}
        <div style={{ marginTop: 10 }}>
          <div className="item idea">
            <div className="grow">
              <b>😂 Vídeo engraçado do Marcelo</b>
              <small>Indicação do dono pra dar risada na área de entretenimento</small>
              <div className="link-row">
                <a className="btn small gold" href="https://youtube.com/shorts/t13EQNcEu9A?si=UXjGBy6XZP0oxSI2" target="_blank" rel="noreferrer">Assistir</a>
              </div>
            </div>
          </div>
          {cinema.length === 0 && <p className="sub">Ainda não tem indicação da comunidade aqui. Indica um filme ou canal!</p>}
          {cinema.map((c) => (
            <div className="item idea" key={c.id}>
              <button
                className={`btn vote ${c.my_vote ? 'gold' : 'ghost'}`}
                disabled={!canSocial || c.status !== 'aprovada'}
                title={c.status !== 'aprovada' ? 'Aguardando aprovação' : canSocial ? (c.my_vote ? 'Tirar meu voto' : 'Votar nessa indicação') : 'Entre para votar'}
                onClick={() => guard(async () => {
                  await api('/api/cinema', { method: 'PATCH', body: JSON.stringify({ id: c.id, action: 'vote' }) });
                  await loadCinema();
                })}
              >
                <span>❤️</span><b>{c.votes}</b><small>votos</small>
              </button>
              <div className="grow">
                <b>{c.title}</b>
                {c.status === 'pendente' && <span className="pill pendente">aguardando aprovação</span>}
                {c.status === 'rejeitada' && <span className="pill rejeitada">não aprovada</span>}
                <small>{c.description}{c.description ? ' · ' : ''}{c.author ? `indicado por @${c.author}` : 'indicação do dono'}</small>
                <div className="link-row">
                  <a className="btn small gold" href={c.url} target="_blank" rel="noreferrer">Assistir</a>
                </div>
              </div>
              {(me?.isAdmin || me?.id === c.author_id) && (
                <button className="btn small ghost" onClick={() => guard(async () => {
                  if (!confirm(`Apagar a indicação “${c.title}”?`)) return;
                  await api('/api/cinema', { method: 'DELETE', body: JSON.stringify({ id: c.id }) });
                  await loadCinema(); reloadHub?.();
                })}>Apagar</button>
              )}
            </div>
          ))}
        </div>
      </section>

      <section className="panel" id="contribua" aria-labelledby="contribua-title">
        <div className="section-head">
          <div>
            <h2 id="contribua-title">🤲 Contribua</h2>
            <p className="sub">Sabe fazer alguma coisa? Ensina aqui: código, vídeo ou texto. Depois da aprovação, fica pra todo mundo ver e votar.</p>
          </div>
          {me && canSocial ? (
            <button className="btn gold section-action" type="button" aria-expanded={showContribForm} aria-controls="nova-contribuicao-form"
              onClick={() => setShowContribForm((v) => !v)}>{showContribForm ? 'Fechar' : 'Nova contribuição'}</button>
          ) : !me ? (
            <button className="btn gold section-action" type="button" onClick={onOpenRegister}>Criar conta grátis</button>
          ) : null}
        </div>
        <div className="rank-tabs">
          {PERIODS.map(([key, label]) => (
            <button key={key} className={`btn small ${period === key ? 'gold' : 'ghost'}`}
              onClick={() => { setPeriod(key); loadIdeas(key); loadContributions(key); }}>{label}</button>
          ))}
        </div>
        {me && !canSocial ? (
          <div className="status" style={{ margin: 0 }}>{permissions?.reason || 'O dono desativou a parte social para a sua conta. Fale com o Marcelo.'}</div>
        ) : me && showContribForm ? (
          <form id="nova-contribuicao-form" className="collapsible-form" onSubmit={contributionSubmit}>
            <label>Título da contribuição</label>
            <input name="title" required maxLength="100" placeholder="Ex.: Como fiz meu primeiro site grátis" value={contribTitle} onChange={(e) => setContribTitle(e.target.value)} />
            <label>Explicação</label>
            <textarea name="description" required rows="3" maxLength="1000" placeholder="Conta o que é, pra que serve e como usa…" value={contribDescription} onChange={(e) => setContribDescription(e.target.value)} />
            <AiImprove
              kind="contribuicao"
              label="Melhorar o texto com IA"
              title={contribTitle}
              description={contribDescription}
              onAccept={(s) => { if (s.title) setContribTitle(s.title); if (s.description) setContribDescription(s.description); }}
            />
            <label>Link do vídeo/código (opcional)</label>
            <input name="url" placeholder="https://..." />
            <label>Ou arquivo: foto, áudio, PDF, ZIP ou texto (até 5 MB; sem Blob, até 2 MB)</label>
            <input name="file" type="file" accept="image/png,image/jpeg,image/gif,image/webp,audio/*,application/pdf,.zip,text/plain" />
            <button className="btn gold" type="submit" disabled={contribSending}>{contribSending ? 'Enviando…' : 'Enviar contribuição'}</button>
          </form>
        ) : null}
        <div style={{ marginTop: 10 }}>
          {contributions.length === 0 && <p className="sub">Ainda não tem contribuição aprovada aqui.</p>}
          {contributions.map((c) => (
            <div className={`item idea ${c.rank === 1 && c.votes_period > 0 ? 'top' : ''}`} key={c.id}>
              <RankSeal rank={c.rank} />
              <button
                className={`btn vote ${c.my_vote ? 'gold' : 'ghost'}`}
                disabled={!canSocial || c.status !== 'aprovada'}
                title={c.status !== 'aprovada' ? 'Aguardando aprovação' : canSocial ? (c.my_vote ? 'Tirar meu voto' : 'Votar nessa contribuição') : 'Entre para votar'}
                onClick={() => guard(async () => {
                  await api('/api/contributions', { method: 'PATCH', body: JSON.stringify({ id: c.id, action: 'vote' }) });
                  await loadContributions();
                })}
              >
                <span>❤️</span><b>{c.votes_period}</b><small>{PERIOD_LABEL[period]}</small>
              </button>
              <div className="grow">
                <b>{c.title}</b>
                {c.rank === 1 && c.votes_period > 0 && <span className="pill pendente">mais votada</span>}
                {c.status === 'pendente' && <span className="pill pendente">aguardando aprovação</span>}
                {c.status === 'rejeitada' && <span className="pill rejeitada">não aprovada</span>}
                <small>{c.description} · por @{c.author}</small>
                <div className="link-row">
                  {c.url && <a className="btn small ghost" href={c.url} target="_blank" rel="noreferrer">Abrir link</a>}
                  {c.fileUrl && c.fileType?.startsWith('image/') && (
                    <a href={c.fileUrl} target="_blank" rel="noreferrer"><img src={c.fileUrl} alt={c.fileName || 'foto'} className="chat-img" style={{ maxWidth: 260 }} /></a>
                  )}
                  {c.fileUrl && c.fileType?.startsWith('audio/') && <audio controls src={c.fileUrl} className="chat-audio" />}
                  {c.fileUrl && !c.fileType?.startsWith('image/') && !c.fileType?.startsWith('audio/') && (
                    <a className="btn small ghost" href={c.fileUrl} target="_blank" rel="noreferrer">📎 {c.fileName} {fmtSize(c.fileSize)}</a>
                  )}
                </div>
              </div>
              {(me?.isAdmin || me?.id === c.author_id) && (
                <button className="btn small ghost" onClick={() => guard(async () => {
                  if (!confirm(`Apagar a contribuição “${c.title}”?`)) return;
                  await api('/api/contributions', { method: 'DELETE', body: JSON.stringify({ id: c.id }) });
                  await loadContributions(); reloadHub?.();
                })}>Apagar</button>
              )}
            </div>
          ))}
        </div>
      </section>

      <section className="panel" id="amigos" aria-labelledby="amigos-title">
        <div className="section-head">
          <div>
            <h2 id="amigos-title">👥 Amigos {social?.unreadTotal > 0 && <span className="pill rejeitada">{social.unreadTotal} mensagem(ns) nova(s)</span>}</h2>
            <p className="sub">Gente da comunidade pra adicionar e conversar aqui dentro, com foto, áudio e arquivo.</p>
          </div>
          {!me && <button className="btn gold section-action" type="button" onClick={onOpenRegister}>Criar conta grátis</button>}
        </div>
        {!me ? (
          <div className="empty-action">
            <p className="sub">Com conta você vê quem está aqui, adiciona amigo e conversa.</p>
            <button className="btn gold" type="button" onClick={onOpenRegister}>Entrar para a comunidade</button>
          </div>
        ) : !canSocial ? (
          <div className="status" style={{ margin: 0 }}>{permissions?.reason || 'O dono desativou a parte social para a sua conta. Fale com o Marcelo.'}</div>
        ) : (
          <>
          {social?.pendingReceived?.length > 0 && (
            <>
              <h3 className="social-h">Pedidos para você ({social.pendingReceived.length})</h3>
              {social.pendingReceived.map((m) => (
                <div className="item" key={m.id}>
                  <div className="grow"><b>{m.display_name}</b> <span className="pill">@{m.nickname}</span>
                    {m.bio && <small>{m.bio}</small>}</div>
                  <button className="btn small gold" onClick={() => friendAction('accept', m.id)}>Aceitar</button>
                  <button className="btn small ghost" onClick={() => friendAction('decline', m.id)}>Recusar</button>
                </div>
              ))}
            </>
          )}

          <h3 className="social-h">Meus amigos ({social?.friends?.length || 0})</h3>
          {social?.friends?.length ? social.friends.map((m) => (
            <div className="item" key={m.id}>
              <div className="grow"><b>{m.display_name}</b> <span className="pill">@{m.nickname}</span>
                {m.unread > 0 && <span className="pill rejeitada">{m.unread} nova(s)</span>}
                {m.bio && <small>{m.bio}</small>}</div>
              <button className="btn small gold" onClick={() => setChatWith(m)}>Conversar</button>
              <button className="btn small ghost" onClick={() => openProfile(m.id)}>Perfil</button>
              <a className="btn small ghost" href={`/u/${m.nickname}`}>Página</a>
              <button className="btn small ghost" onClick={() => friendAction('remove', m.id)}>Desfazer</button>
            </div>
          )) : <p className="sub">Ainda sem amigo aqui. Dá uma olhada na lista abaixo.</p>}

          <h3 className="social-h">Pessoas no HUB</h3>
          {social?.members?.length ? social.members.map((m) => (
            <div className="item" key={m.id}>
              <div className="grow"><b>{m.display_name}</b> <span className="pill">@{m.nickname}</span>
                {m.is_admin && <span className="pill pendente">dono</span>}
                {m.bio && <small>{m.bio}</small>}</div>
              <button className="btn small ghost" onClick={() => openProfile(m.id)}>Perfil</button>
              <a className="btn small ghost" href={`/u/${m.nickname}`}>Página</a>
              {m.relation === 'nenhuma' && (
                <button className="btn small gold" onClick={() => friendAction('request', m.id)}>Adicionar</button>
              )}
              {m.relation === 'pedido-enviado' && <span className="pill pendente">pedido enviado…</span>}
              {m.relation === 'pedido-recebido' && (
                <button className="btn small gold" onClick={() => friendAction('accept', m.id)}>Aceitar pedido</button>
              )}
              {m.relation === 'amigos' && <span className="pill aprovada">amigos</span>}
            </div>
          )) : <p className="sub">Por enquanto só você. Manda o HUB pra alguém no WhatsApp pra turma crescer.</p>}

          </>
        )}
      </section>

      <section className="panel" id="minha-pagina" aria-labelledby="minha-pagina-title">
        <div className="section-head">
          <div>
            <h2 id="minha-pagina-title">🔗 Minha página</h2>
            <p className="sub">Tua página com <b>redes, links e projetos</b> num endereço só, pra mandar pra quem quiser.</p>
          </div>
          {me ? (
            <a className="btn gold section-action" href={`/u/${me.nickname}`}>Ver minha página →</a>
          ) : (
            <button className="btn gold section-action" type="button" onClick={onOpenRegister}>Criar minha página</button>
          )}
        </div>
        {me ? (
          <div className="link-row">
            <a className="btn ghost" href={`/u/${me.nickname}`}>/u/{me.nickname}</a>
            {canSocial && <button className="btn ghost" type="button" onClick={() => openProfile(me.id)}>Ver / editar meu perfil</button>}
            {!canSocial && <span className="pill pendente">edição social desativada pelo dono</span>}
          </div>
        ) : (
          <p className="sub">Com a conta, você monta a página em <b>Meu perfil</b>: um pouco de você, redes, links e projetos.</p>
        )}
      </section>

      {profile && (
        <div className="modal-bg" onClick={() => setProfile(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h2>{profile.display_name}</h2>
            <p className="sub">@{profile.nickname}{profile.is_admin ? ' · dono' : ''} · {profile.friendsCount} amigo(s) ·
              no Hub desde {new Date(profile.created_at).toLocaleDateString('pt-BR')}</p>
            {profile.bio && <p className="sub">{profile.bio}</p>}
            <div className="link-row">
              <a className="btn small gold" href={`/u/${profile.nickname}`}>Página de @{profile.nickname}</a>
            </div>
            {profile.links?.length > 0 && (
              <div className="link-row">
                {profile.links.map((l) => (
                  <a key={l.key} className="btn small ghost" href={l.url} target="_blank" rel="noreferrer">{l.icon} {l.label}</a>
                ))}
              </div>
            )}
            {profile.id === me?.id && (
              <form onSubmit={(e) => {
                e.preventDefault();
                const fd = new FormData(e.target);
                const bio = fd.get('bio');
                const email = fd.get('email') || '';
                const phone = fd.get('phone') || '';
                const links = Object.fromEntries(LINK_FIELDS_UI.map(([k]) => [k, fd.get(`link_${k}`) || '']));
                const pageTheme = fd.get('pageTheme');
                const orderPresets = {
                  projetos: ['projetos', 'redes', 'links', 'ideias', 'contribuicoes'],
                  redes: ['redes', 'links', 'projetos', 'ideias', 'contribuicoes'],
                  links: ['links', 'redes', 'projetos', 'ideias', 'contribuicoes'],
                  ideias: ['ideias', 'contribuicoes', 'projetos', 'redes', 'links'],
                };
                const sections = {
                  projetos: fd.get('show_projetos') === 'on',
                  redes: fd.get('show_redes') === 'on',
                  links: fd.get('show_links') === 'on',
                  ideias: fd.get('show_ideias') === 'on',
                  contribuicoes: fd.get('show_contribuicoes') === 'on',
                  order: orderPresets[fd.get('orderPreset')] || orderPresets.projetos,
                };
                guard(async () => {
                  const d = await api('/api/profile', { method: 'PATCH', body: JSON.stringify({ bio, email, phone, links, pageTheme, sections }) });
                  onNotice('Perfil salvo.');
                  setProfile({ ...profile, bio, email: d.email, phone: d.phone, links: d.links, linkValues: links, pageTheme: d.pageTheme, sections: d.sections });
                  loadSocial(); reloadHub?.();
                });
              }}>
                <label>Sua bio</label>
                <textarea name="bio" rows="2" maxLength="300" defaultValue={profile.bio || ''} placeholder="Conta um pouquinho de você…" />
                <h3 className="social-h">Recuperação de senha (privado)</h3>
                <p className="sub">E-mail e telefone ficam <b>só para você</b> — nunca aparecem na sua página.
                  O e-mail serve para recuperar a senha se esquecer. O telefone é só contato:
                  <b> não enviamos código por SMS</b>.</p>
                <label>E-mail de recuperação (opcional)</label>
                <input name="email" type="email" defaultValue={profile.email || ''} placeholder="ex.: maria@email.com" autoCapitalize="none" autoComplete="email" />
                <label>Telefone de contato (opcional, sem SMS)</label>
                <input name="phone" type="tel" defaultValue={profile.phone || ''} placeholder="ex.: (94) 99999-9999" autoComplete="tel" />
                <h3 className="social-h">Minhas redes (opcional)</h3>
                <p className="sub">Cola os links das tuas redes. Eles viram botões no teu perfil, pra te acharem fácil.</p>
                {LINK_FIELDS_UI.map(([k, label, ph]) => (
                  <div key={k}><label>{label}</label>
                    <input name={`link_${k}`} defaultValue={profile.linkValues?.[k] || ''} placeholder={ph} /></div>
                ))}
                <label>Tema da minha página de links</label>
                <select name="pageTheme" defaultValue={profile.pageTheme || 'coracao'}>
                  <option value="coracao">Coração</option>
                  <option value="agua">Água</option>
                  <option value="terra">Terra</option>
                  <option value="fogo">Fogo</option>
                </select>
                <h3 className="social-h">Minha área, do meu jeito</h3>
                <p className="sub">Escolha o que aparece na sua página (/u/{profile.nickname}) e o que vem primeiro.</p>
                {[['projetos', 'Meus projetos'], ['redes', 'Minhas redes'], ['links', 'Meus links'], ['ideias', 'Minhas ideias'], ['contribuicoes', 'Minhas contribuições']].map(([k, label]) => (
                  <label className="check" key={k}>
                    <input type="checkbox" name={`show_${k}`} defaultChecked={profile.sections?.[k] !== false} /> Mostrar {label}
                  </label>
                ))}
                <label>O que aparece primeiro</label>
                <select name="orderPreset" defaultValue={profile.sections?.order?.[0] || 'projetos'}>
                  <option value="projetos">Meus projetos primeiro</option>
                  <option value="redes">Minhas redes primeiro</option>
                  <option value="links">Meus links primeiro</option>
                  <option value="ideias">Minhas ideias primeiro</option>
                </select>
                <button className="btn gold" type="submit">Salvar perfil</button>
              </form>
            )}
            {profile.id === me?.id && (
              <>
                <h3 className="social-h">Links da minha página (/u/{profile.nickname})</h3>
                <p className="sub">Botões grandes com o título que você quiser, além das redes acima.</p>
                {(profile.customLinks || []).map((l) => (
                  <div className="item" key={l.id}>
                    <div className="grow"><b>{l.title}</b><small>{l.url}</small></div>
                    <button className="btn small ghost" onClick={() => guard(async () => {
                      await api('/api/links', { method: 'DELETE', body: JSON.stringify({ id: l.id }) });
                      setProfile({ ...profile, customLinks: profile.customLinks.filter((x) => x.id !== l.id) });
                    })}>Apagar</button>
                  </div>
                ))}
                <form onSubmit={(e) => {
                  e.preventDefault();
                  const fd = new FormData(e.target);
                  guard(async () => {
                    const d = await api('/api/links', { method: 'POST', body: JSON.stringify({ title: fd.get('title'), url: fd.get('url') }) });
                    e.target.reset();
                    onNotice('Link colocado na tua página.');
                    setProfile({ ...profile, customLinks: [...(profile.customLinks || []), d.link] });
                  });
                }}>
                  <div className="row">
                    <div><label>Título do botão</label><input name="title" required maxLength="60" placeholder="Ex.: Meu canal" /></div>
                    <div><label>Endereço</label><input name="url" required placeholder="https://..." /></div>
                  </div>
                  <button className="btn gold" type="submit">Adicionar link</button>
                </form>
              </>
            )}
            {profile.id === me?.id && (
              <>
                <h3 className="social-h">Meus projetos</h3>
                <p className="sub">Crie seus projetos: eles aparecem como caixinhas na sua página. Se quiser, peça para aparecer também na <b>home</b> (o dono aprova).</p>
                {(profile.projects || []).map((proj) => (
                  <div className="item" key={proj.id}>
                    <div className="grow"><b>{proj.icon} {proj.title}</b>
                      {proj.home_status === 'aprovado' && <span className="pill aprovada">na página inicial</span>}
                      {proj.home_status === 'pendente' && <span className="pill pendente">aguardando dono p/ home</span>}
                      {proj.home_status === 'rejeitado' && <span className="pill rejeitada">não foi pra home</span>}
                      <small>{proj.description}{proj.url ? ` · ${proj.url}` : ''}</small></div>
                    {proj.home_status !== 'aprovado' && proj.home_status !== 'pendente' && (
                      <button className="btn small gold" onClick={() => guard(async () => {
                        const d = await api('/api/projects', { method: 'PATCH', body: JSON.stringify({ id: proj.id, action: 'request-home' }) });
                        onNotice('Pedido enviado. Se o dono aprovar, aparece na página inicial.');
                        setProfile({ ...profile, projects: profile.projects.map((x) => (x.id === proj.id ? { ...x, home_status: d.project.home_status } : x)) });
                      })}>Pedir pra home</button>
                    )}
                    <button className="btn small ghost" onClick={() => guard(async () => {
                      if (!confirm(`Apagar o projeto “${proj.title}”?`)) return;
                      await api('/api/projects', { method: 'DELETE', body: JSON.stringify({ id: proj.id }) });
                      setProfile({ ...profile, projects: profile.projects.filter((x) => x.id !== proj.id) });
                      reloadHub?.();
                    })}>Apagar</button>
                  </div>
                ))}
                <form onSubmit={(e) => {
                  e.preventDefault();
                  const fd = new FormData(e.target);
                  guard(async () => {
                    const d = await api('/api/projects', { method: 'POST', body: JSON.stringify({ icon: fd.get('icon'), title: fd.get('title'), description: fd.get('description'), url: fd.get('url') }) });
                    e.target.reset();
                    onNotice('Projeto criado na tua página.');
                    setProfile({ ...profile, projects: [d.project, ...(profile.projects || [])] });
                  });
                }}>
                  <div className="row">
                    <div><label>Ícone (emoji)</label><input name="icon" defaultValue="📦" maxLength="8" /></div>
                    <div><label>Título do projeto</label><input name="title" required maxLength="80" placeholder="Ex.: Minha lojinha" /></div>
                  </div>
                  <label>Descrição curta</label>
                  <input name="description" maxLength="300" placeholder="O que ele faz, em uma frase?" />
                  <label>Link (opcional)</label>
                  <input name="url" placeholder="https://..." />
                  <button className="btn gold" type="submit">Criar projeto</button>
                </form>
              </>
            )}
            {profile.id !== me?.id && profile.projects?.length > 0 && (
              <>
                <h3 className="social-h">Projetos de {profile.display_name} ({profile.projects.length})</h3>
                {profile.projects.map((proj) => (
                  <div className="item" key={proj.id}>
                    <div className="grow"><b>{proj.icon} {proj.title}</b>
                      <small>{proj.description}</small></div>
                    {proj.url && <a className="btn small gold" href={proj.url} target="_blank" rel="noreferrer">Abrir →</a>}
                  </div>
                ))}
              </>
            )}
            <h3 className="social-h">Ideias de {profile.display_name} ({profile.ideas.length})</h3>
            {profile.ideas.length ? profile.ideas.map((i) => (
              <div className="item" key={i.id}>
                <div className="grow"><b>{i.title}</b> <span className="pill">{i.votes} voto(s)</span>
                  {i.description && <small>{i.description}</small>}</div>
              </div>
            )) : <p className="sub">Nenhuma ideia ainda.</p>}
            <button className="btn ghost" style={{ marginTop: 14 }} onClick={() => setProfile(null)}>Fechar</button>
          </div>
        </div>
      )}

      {chatWith && (
        <div className="modal-bg" onClick={() => { setChatWith(null); loadSocial(); }}>
          <div className="modal chat" onClick={(e) => e.stopPropagation()}>
            <h2>{chatWith.display_name}</h2>
            <p className="sub">@{chatWith.nickname} · conversa só entre vocês dois</p>
            <div className="chat-box">
              {messages.length === 0 && <p className="sub">Nenhuma mensagem ainda. Manda um oi.</p>}
              {messages.map((m) => (
                <div className={`bubble ${m.mine ? 'mine' : ''}`} key={m.id}>
                  {m.body && <div>{m.body}</div>}
                  {m.fileUrl && m.fileType?.startsWith('image/') && (
                    <a href={m.fileUrl} target="_blank" rel="noreferrer">
                      <img src={m.fileUrl} alt={m.fileName || 'foto'} className="chat-img" />
                    </a>
                  )}
                  {m.fileUrl && m.fileType?.startsWith('audio/') && (
                    <audio controls src={m.fileUrl} className="chat-audio" />
                  )}
                  {m.fileUrl && !m.fileType?.startsWith('image/') && !m.fileType?.startsWith('audio/') && (
                    <a className="chat-file" href={m.fileUrl} target="_blank" rel="noreferrer">
                      📎 {m.fileName} {fmtSize(m.fileSize)}
                    </a>
                  )}
                  <small>{fmtTime(m.createdAt)}</small>
                </div>
              ))}
              <div ref={chatEndRef} />
            </div>
            <form onSubmit={sendMessage}>
              <input
                value={chatText}
                onChange={(e) => setChatText(e.target.value)}
                maxLength="2000"
                placeholder="Escreva sua mensagem…"
              />
              <label>Foto, áudio ou arquivo (até 5 MB; sem Blob, até 2 MB)</label>
              <input name="file" type="file" accept="image/png,image/jpeg,image/gif,image/webp,audio/*,application/pdf,.zip,text/plain" />
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                <button className="btn gold" type="submit" disabled={sending}>{sending ? 'Enviando…' : 'Enviar'}</button>
                <button className="btn ghost" type="button" onClick={() => { setChatWith(null); loadSocial(); }}>Fechar</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
