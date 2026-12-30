'use client';
import { useCallback, useEffect, useRef, useState } from 'react';

// Rede social do SAM Hub: ideias com votação, amigos, perfil e conversa 1 a 1
// com foto/áudio/arquivo. 100% grátis; o dono pode desligar por usuário.

async function api(path, options = {}) {
  let res;
  try {
    res = await fetch(path, options.body instanceof FormData
      ? options
      : { headers: { 'Content-Type': 'application/json' }, ...options });
  } catch {
    throw new Error('Sem internet agora. A parte social precisa de internet.');
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'Algo deu errado. Tente de novo.');
  return data;
}

function fmtTime(v) {
  return new Date(v).toLocaleString('pt-BR', { timeZone: 'America/Belem', dateStyle: 'short', timeStyle: 'short' });
}
function fmtSize(n) {
  if (!n) return '';
  return n >= 1024 * 1024 ? `${(n / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`;
}

export default function Social({ me, permissions, onNotice, onError, onOpenRegister, reloadHub }) {
  const [ideas, setIdeas] = useState([]);
  const [social, setSocial] = useState(null); // { members, friends, pendingReceived, pendingSent, unreadTotal }
  const [profile, setProfile] = useState(null);
  const [chatWith, setChatWith] = useState(null);
  const [messages, setMessages] = useState([]);
  const [chatText, setChatText] = useState('');
  const [sending, setSending] = useState(false);
  const chatEndRef = useRef(null);
  const canSocial = !!me && permissions?.canSocial !== false;

  const loadIdeas = useCallback(async () => {
    const d = await api('/api/ideas').catch(() => ({ ideas: [] }));
    setIdeas(d.ideas);
  }, []);
  const loadSocial = useCallback(async () => {
    if (!canSocial) { setSocial(null); return; }
    const d = await api('/api/friends').catch(() => null);
    if (d) setSocial(d);
  }, [canSocial]);

  useEffect(() => { loadIdeas(); }, [loadIdeas, me?.id]);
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
    const f = new FormData(e.target);
    await guard(async () => {
      await api('/api/ideas', { method: 'POST', body: JSON.stringify({ title: f.get('title'), description: f.get('description') }) });
      e.target.reset();
      onNotice('Ideia publicada! A comunidade já pode votar. 💡');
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
      if (file) {
        if (file.size > 5 * 1024 * 1024) throw new Error('O arquivo pode ter no máximo 5 MB.');
        // Tenta direto ao Vercel Blob (até 5 MB); sem Blob, pelo servidor (até 2 MB).
        let sentToBlob = false;
        try {
          const { upload } = await import('@vercel/blob/client');
          const blob = await upload(file.name, file, {
            access: 'public',
            handleUploadUrl: '/api/blob-upload',
            contentType: file.type,
          });
          form.set('fileUrl', blob.url);
          form.set('fileName', file.name);
          form.set('fileType', file.type);
          form.set('fileSize', String(file.size));
          sentToBlob = true;
        } catch { sentToBlob = false; }
        if (!sentToBlob) {
          if (file.size > 2 * 1024 * 1024) {
            throw new Error('Arquivo acima de 2 MB precisa do Vercel Blob criado no projeto (veja o README).');
          }
          form.set('file', file);
        }
      }
      const d = await api('/api/messages', { method: 'POST', body: form });
      setMessages((m) => [...m, d.message]);
      setChatText('');
      if (fileInput) fileInput.value = '';
      loadSocial();
    } catch (err) { onError(err.message); }
    setSending(false);
  }

  const topVotes = ideas[0]?.votes || 0;

  return (
    <>
      <section className="panel" id="ideias">
        <h2>💡 Ideias da comunidade</h2>
        <p className="sub">Cada um deixa uma ideia e a comunidade vota. A <b>mais votada</b> fica em destaque — e pode virar a próxima caixinha do Hub.</p>
        {me && !canSocial ? (
          <div className="status" style={{ margin: 0 }}>{permissions?.reason || 'O dono desativou a parte social para a sua conta. Fale com o Marcelo.'}</div>
        ) : me ? (
          <form onSubmit={ideaSubmit}>
            <div className="row">
              <div><label>Título da ideia</label><input name="title" required maxLength="100" placeholder="Ex.: Caixinha de receitas da família" /></div>
              <div><label>Descrição (opcional)</label><input name="description" maxLength="500" placeholder="Conta em uma frase como seria" /></div>
            </div>
            <button className="btn gold" type="submit">Publicar ideia</button>
          </form>
        ) : (
          <button className="btn gold" onClick={onOpenRegister}>Criar conta grátis para deixar sua ideia</button>
        )}
        <div style={{ marginTop: 10 }}>
          {ideas.length === 0 && <p className="sub">Nenhuma ideia ainda. Seja o primeiro! ✨</p>}
          {ideas.map((idea, i) => (
            <div className={`item idea ${i === 0 && topVotes > 0 ? 'top' : ''}`} key={idea.id}>
              <button
                className={`btn vote ${idea.my_vote ? 'gold' : 'ghost'}`}
                disabled={!canSocial}
                title={canSocial ? (idea.my_vote ? 'Tirar meu voto' : 'Votar nessa ideia') : 'Entre para votar'}
                onClick={() => guard(async () => {
                  await api('/api/ideas', { method: 'PATCH', body: JSON.stringify({ id: idea.id, action: 'vote' }) });
                  await loadIdeas();
                })}
              >
                ❤️ {idea.votes}
              </button>
              <div className="grow">
                <b>{idea.title}</b>
                {i === 0 && topVotes > 0 && <span className="pill pendente">🏆 mais votada</span>}
                {idea.box_id && <span className="pill aprovada">virou caixinha 📦</span>}
                <small>{idea.description}{idea.description ? ' · ' : ''}por @{idea.author}</small>
              </div>
              {me?.isAdmin && !idea.box_id && (
                <button className="btn small gold" onClick={() => guard(async () => {
                  await api('/api/ideas', { method: 'PATCH', body: JSON.stringify({ id: idea.id, action: 'box' }) });
                  onNotice('Ideia transformada em caixinha! 📦 Edite o link no Painel do dono.');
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
            </div>
          ))}
        </div>
      </section>

      {me && canSocial && (
        <section className="panel" id="amigos">
          <h2>👥 Amigos {social?.unreadTotal > 0 && <span className="pill rejeitada">{social.unreadTotal} mensagem(ns) nova(s)</span>}</h2>
          <p className="sub">Adicione as pessoas, aceite pedidos e converse aqui dentro — com foto, áudio e arquivo. Tudo grátis.</p>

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
              <button className="btn small gold" onClick={() => setChatWith(m)}>💬 Conversar</button>
              <button className="btn small ghost" onClick={() => openProfile(m.id)}>Perfil</button>
              <button className="btn small ghost" onClick={() => friendAction('remove', m.id)}>Desfazer</button>
            </div>
          )) : <p className="sub">Nenhum amigo ainda. Adicione alguém da lista abaixo. 👇</p>}

          <h3 className="social-h">Pessoas no SAM Hub</h3>
          {social?.members?.length ? social.members.map((m) => (
            <div className="item" key={m.id}>
              <div className="grow"><b>{m.display_name}</b> <span className="pill">@{m.nickname}</span>
                {m.is_admin && <span className="pill pendente">👑 dono</span>}
                {m.bio && <small>{m.bio}</small>}</div>
              <button className="btn small ghost" onClick={() => openProfile(m.id)}>Perfil</button>
              {m.relation === 'nenhuma' && (
                <button className="btn small gold" onClick={() => friendAction('request', m.id)}>➕ Adicionar</button>
              )}
              {m.relation === 'pedido-enviado' && <span className="pill pendente">pedido enviado…</span>}
              {m.relation === 'pedido-recebido' && (
                <button className="btn small gold" onClick={() => friendAction('accept', m.id)}>Aceitar pedido</button>
              )}
              {m.relation === 'amigos' && <span className="pill aprovada">amigos ✓</span>}
            </div>
          )) : <p className="sub">Só você por enquanto. Compartilhe o Hub no WhatsApp para a rede crescer! 📲</p>}

          <h3 className="social-h">Meu perfil</h3>
          <button className="btn small ghost" onClick={() => openProfile(me.id)}>Ver / editar meu perfil</button>
        </section>
      )}

      {profile && (
        <div className="modal-bg" onClick={() => setProfile(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h2>{profile.display_name}</h2>
            <p className="sub">@{profile.nickname}{profile.is_admin ? ' · 👑 dono' : ''} · {profile.friendsCount} amigo(s) ·
              no Hub desde {new Date(profile.created_at).toLocaleDateString('pt-BR')}</p>
            {profile.bio && <p className="sub">{profile.bio}</p>}
            {profile.id === me?.id && (
              <form onSubmit={(e) => {
                e.preventDefault();
                const bio = new FormData(e.target).get('bio');
                guard(async () => {
                  await api('/api/profile', { method: 'PATCH', body: JSON.stringify({ bio }) });
                  onNotice('Bio salva! ✅');
                  setProfile({ ...profile, bio });
                  loadSocial();
                });
              }}>
                <label>Sua bio</label>
                <textarea name="bio" rows="2" maxLength="300" defaultValue={profile.bio || ''} placeholder="Conta um pouquinho de você…" />
                <button className="btn gold" type="submit">Salvar bio</button>
              </form>
            )}
            <h3 className="social-h">Ideias de {profile.display_name} ({profile.ideas.length})</h3>
            {profile.ideas.length ? profile.ideas.map((i) => (
              <div className="item" key={i.id}>
                <div className="grow"><b>{i.title}</b> <span className="pill">❤️ {i.votes}</span>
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
            <h2>💬 {chatWith.display_name}</h2>
            <p className="sub">@{chatWith.nickname} · conversa só entre vocês dois</p>
            <div className="chat-box">
              {messages.length === 0 && <p className="sub">Nenhuma mensagem ainda. Manda um oi! 👋</p>}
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
