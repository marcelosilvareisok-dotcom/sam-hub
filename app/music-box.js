'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { BotaoMinimizar, useMinimizado } from './minimizar';

// Caixinha “Minhas Músicas”: espaço do usuário logado. Ele envia as
// músicas do celular (Vercel Blob, armazenamento gratuito do projeto) e
// ouve no reprodutor aqui dentro — play, pausa, próxima e lista.
export default function MusicBox({ me, onNotice, onError }) {
  const [musics, setMusics] = useState([]);
  const [current, setCurrent] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [sending, setSending] = useState(false);
  const [status, setStatus] = useState('');
  const audioRef = useRef(null);
  const [minimizado, alternar] = useMinimizado('secao-musicas');
  const fileRef = useRef(null);

  const load = useCallback(async () => {
    if (!me) { setMusics([]); return; }
    try {
      const res = await fetch('/api/musics');
      const data = await res.json().catch(() => ({}));
      if (res.ok) setMusics(data.musics || []);
    } catch { /* mantém a lista atual */ }
  }, [me]);

  useEffect(() => { load(); }, [load]);

  const track = musics[current] || null;

  function playAt(index) {
    setCurrent(index);
    setTimeout(() => {
      audioRef.current?.play().then(() => setPlaying(true)).catch(() => setPlaying(false));
    }, 60);
  }

  function toggle() {
    const audio = audioRef.current;
    if (!audio || !track) return;
    if (audio.paused) audio.play().then(() => setPlaying(true)).catch(() => {});
    else { audio.pause(); setPlaying(false); }
  }

  function next(step = 1) {
    if (!musics.length) return;
    playAt((current + step + musics.length) % musics.length);
  }

  async function sendFiles(event) {
    const files = [...(event.target.files || [])];
    event.target.value = '';
    if (!files.length) return;
    setSending(true);
    const TYPES = { mp3: 'audio/mpeg', m4a: 'audio/mp4', aac: 'audio/aac', ogg: 'audio/ogg', opus: 'audio/opus', wav: 'audio/wav', flac: 'audio/flac', webm: 'audio/webm', amr: 'audio/amr', '3gp': 'audio/3gpp' };
    try {
      const { upload } = await import('@vercel/blob/client');
      for (const file of files) {
        const ext = (file.name.split('.').pop() || '').toLowerCase();
        // Celular às vezes manda tipo vazio/estranho: vale a extensão.
        const type = TYPES[ext] || (file.type.startsWith('audio/') ? file.type : '');
        if (!type) throw new Error(`“${file.name}” não é música/áudio.`);
        if (file.size > 20 * 1024 * 1024) throw new Error(`“${file.name}” passa de 20 MB.`);
        const safe = file.name.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-zA-Z0-9._-]+/g, '-');
        setStatus(`Enviando “${file.name}”… 0%`);
        const ctrl = new AbortController();
        const timer = setTimeout(() => ctrl.abort(), 120000);
        let blob;
        try {
          blob = await upload(`musicas/${Date.now()}-${safe}`, file, {
            access: 'private', handleUploadUrl: '/api/blob-upload', contentType: type,
            abortSignal: ctrl.signal,
            onUploadProgress: ({ percentage }) => setStatus(`Enviando “${file.name}”… ${Math.round(percentage)}%`),
          });
        } catch (e) {
          throw new Error(ctrl.signal.aborted
            ? 'O envio demorou demais e foi cancelado. Tenta de novo numa internet melhor.'
            : `Não deu pra enviar “${file.name}”: ${e.message || 'erro no armazenamento'}`);
        } finally { clearTimeout(timer); }
        setStatus(`Guardando “${file.name}” na tua lista…`);
        const res = await fetch('/api/musics', {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ title: file.name.replace(/\.[^.]+$/, ''), url: blob.url, fileType: type, fileSize: file.size }),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data.error || 'Não deu pra guardar a música.');
      }
      setStatus('Música guardada nas tuas Minhas Músicas. 🎵');
      onNotice?.('Música guardada nas tuas Minhas Músicas. 🎵');
      await load();
    } catch (err) {
      setStatus(`⚠️ ${err.message || 'Não deu pra enviar a música agora.'}`);
      onError?.(err.message || 'Não deu pra enviar a música agora.');
    } finally { setSending(false); }
  }

  async function remove(music) {
    if (!confirm(`Apagar “${music.title}” das tuas músicas?`)) return;
    try {
      const res = await fetch('/api/musics', {
        method: 'DELETE', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: music.id }),
      });
      if (!res.ok) throw new Error('Não deu pra apagar agora.');
      setCurrent(0); setPlaying(false);
      await load();
    } catch (err) { onError?.(err.message); }
  }

  return (
    <section className="panel" id="musicas" aria-labelledby="musicas-title">
      <div className="section-head">
        <div>
          <h2 id="musicas-title">🎵 Minhas Músicas</h2>
          <p className="sub">Teu espaço de música aqui no HUB: envia as músicas do teu celular e ouve no reprodutor, sem sair daqui.</p>
        </div>
        <div className="section-actions">
          {me && (
            <>
              <input ref={fileRef} type="file" accept="audio/*" multiple hidden onChange={sendFiles} />
              <button className="btn gold section-action" type="button" disabled={sending}
                onClick={() => fileRef.current?.click()}>
                {sending ? 'Enviando…' : '＋ Adicionar música'}
              </button>
            </>
          )}
          <BotaoMinimizar minimizado={minimizado} onClick={alternar} rotulo="seção Minhas Músicas" />
        </div>
      </div>
      <div hidden={minimizado}>

      {status && <p className="sub" role="status">{status}</p>}
      {!me && <p className="sub">Entra na tua conta pra enviar e ouvir tuas músicas aqui.</p>}

      {me && !musics.length && (
        <p className="sub">Ainda não tem música aqui. Toca em <b>Adicionar música</b> e escolhe do teu celular (MP3 e outros áudios, até 20 MB cada).</p>
      )}

      {me && musics.length > 0 && (
        <div className="music-player">
          <p className="music-now">{playing ? '▶️ Tocando' : '⏸️ Pausado'}: <b>{track?.title}</b></p>
          <audio ref={audioRef} src={track?.url} preload="metadata"
            onEnded={() => next(1)} onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)} />
          <div className="music-controls">
            <button className="btn" type="button" onClick={() => next(-1)} aria-label="Música anterior">⏮️ Anterior</button>
            <button className="btn gold" type="button" onClick={toggle}>{playing ? '⏸️ Pausar' : '▶️ Tocar'}</button>
            <button className="btn" type="button" onClick={() => next(1)} aria-label="Próxima música">⏭️ Próxima</button>
          </div>
          <ul className="music-list">
            {musics.map((music, index) => (
              <li key={music.id} className={index === current ? 'active' : ''}>
                <button type="button" className="music-item" onClick={() => playAt(index)}>
                  {index === current && playing ? '▶️' : '🎵'} {music.title}
                </button>
                <button type="button" className="btn small ghost" onClick={() => remove(music)} aria-label={`Apagar ${music.title}`}>Apagar</button>
              </li>
            ))}
          </ul>
        </div>
      )}
      </div>
    </section>
  );
}
