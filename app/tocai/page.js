'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

// Tocaí — reprodutor de músicas do Marcelo, v1 morando no HUB (/tocai),
// preparado pra virar site separado depois. Inspirado nos grandes
// reprodutores, mas com cara própria. As músicas são do aparelho da
// pessoa: ficam guardadas no navegador dela (IndexedDB), sem subir pra
// servidor nenhum. Sem conta, 100% grátis.

const DB_NAME = 'tocai';
const STORE = 'musicas';

function abrirBanco() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      req.result.createObjectStore(STORE, { keyPath: 'id' });
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function lerMusicas() {
  const db = await abrirBanco();
  return new Promise((resolve, reject) => {
    const req = db.transaction(STORE).objectStore(STORE).getAll();
    req.onsuccess = () => resolve(req.result || []);
    req.onerror = () => reject(req.error);
  });
}

async function guardarMusica(item) {
  const db = await abrirBanco();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, 'readwrite');
    tx.objectStore(STORE).put(item);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

async function apagarMusica(id) {
  const db = await abrirBanco();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, 'readwrite');
    tx.objectStore(STORE).delete(id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

function nomeBonito(nomeArquivo) {
  return nomeArquivo.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').trim() || 'Música';
}

function tempo(seg) {
  if (!Number.isFinite(seg) || seg < 0) return '0:00';
  const m = Math.floor(seg / 60);
  const s = Math.floor(seg % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}

const CAPAS = ['🎵', '🎶', '🎧', '🎤', '🎸', '🥁', '🎹', '❤️‍🔥'];

export default function Tocai() {
  const [musicas, setMusicas] = useState([]);
  const [atualId, setAtualId] = useState(null);
  const [tocando, setTocando] = useState(false);
  const [posicao, setPosicao] = useState(0);
  const [duracao, setDuracao] = useState(0);
  const [busca, setBusca] = useState('');
  const [soFavoritas, setSoFavoritas] = useState(false);
  const [aleatorio, setAleatorio] = useState(false);
  const [repetir, setRepetir] = useState(false);
  const [aviso, setAviso] = useState('');
  const [instalar, setInstalar] = useState(null);
  const audioRef = useRef(null);
  const urlRef = useRef(null);
  const arquivoRef = useRef(null);

  useEffect(() => {
    lerMusicas()
      .then((lista) => setMusicas(lista.sort((a, b) => a.adicionadaEm - b.adicionadaEm)))
      .catch(() => setAviso('Não consegui abrir a biblioteca neste aparelho.'));
    const aoInstalar = (e) => { e.preventDefault(); setInstalar(e); };
    window.addEventListener('beforeinstallprompt', aoInstalar);
    return () => window.removeEventListener('beforeinstallprompt', aoInstalar);
  }, []);

  const visiveis = useMemo(() => {
    const termo = busca.trim().toLowerCase();
    return musicas.filter((m) =>
      (!soFavoritas || m.favorita) &&
      (!termo || m.titulo.toLowerCase().includes(termo)));
  }, [musicas, busca, soFavoritas]);

  const atual = musicas.find((m) => m.id === atualId) || null;

  const tocar = useCallback((musica) => {
    if (!musica) return;
    const audio = audioRef.current;
    if (urlRef.current) URL.revokeObjectURL(urlRef.current);
    urlRef.current = URL.createObjectURL(musica.arquivo);
    audio.src = urlRef.current;
    setAtualId(musica.id);
    setPosicao(0);
    audio.play().then(() => setTocando(true)).catch(() => setTocando(false));
    if ('mediaSession' in navigator) {
      navigator.mediaSession.metadata = new MediaMetadata({
        title: musica.titulo,
        artist: 'Tocaí',
        album: 'Tocaí — criado por Marcelo da Silva Reis',
      });
    }
  }, []);

  const vizinha = useCallback((passo) => {
    if (!visiveis.length) return;
    if (aleatorio && visiveis.length > 1) {
      let sorteada = visiveis[Math.floor(Math.random() * visiveis.length)];
      if (sorteada.id === atualId) {
        sorteada = visiveis[(visiveis.indexOf(sorteada) + 1) % visiveis.length];
      }
      tocar(sorteada);
      return;
    }
    const indice = visiveis.findIndex((m) => m.id === atualId);
    const proxima = visiveis[(indice + passo + visiveis.length) % visiveis.length];
    tocar(proxima);
  }, [visiveis, aleatorio, atualId, tocar]);

  async function adicionar(arquivos) {
    const lista = [...arquivos].filter((f) => f.type.startsWith('audio/') || /\.(mp3|m4a|ogg|wav|flac|aac)$/i.test(f.name));
    if (!lista.length) {
      setAviso('Escolhe arquivos de música do aparelho (mp3, m4a, ogg…).');
      return;
    }
    const novas = [];
    for (const arquivo of lista) {
      const item = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`,
        titulo: nomeBonito(arquivo.name),
        arquivo,
        favorita: false,
        adicionadaEm: Date.now(),
      };
      await guardarMusica(item);
      novas.push(item);
    }
    setMusicas((antes) => [...antes, ...novas]);
    setAviso(novas.length === 1 ? 'Música adicionada. Toca nela pra ouvir.' : `${novas.length} músicas adicionadas.`);
  }

  async function alternarFavorita(musica) {
    const mudada = { ...musica, favorita: !musica.favorita };
    await guardarMusica(mudada);
    setMusicas((antes) => antes.map((m) => (m.id === musica.id ? mudada : m)));
  }

  async function remover(musica) {
    await apagarMusica(musica.id);
    setMusicas((antes) => antes.filter((m) => m.id !== musica.id));
    if (atualId === musica.id) {
      audioRef.current.pause();
      setAtualId(null);
      setTocando(false);
    }
  }

  function pausarOuTocar() {
    const audio = audioRef.current;
    if (!atual) {
      if (visiveis.length) tocar(visiveis[0]);
      return;
    }
    if (audio.paused) audio.play().then(() => setTocando(true)).catch(() => {});
    else { audio.pause(); setTocando(false); }
  }

  return (
    <main className="tocai">
      <header className="tocai-topo">
        <p className="tocai-logo">🎵 Tocaí</p>
        <p className="tocai-sub">Tuas músicas, do teu aparelho, onde tu quiser.</p>
        <p className="tocai-criador">criado por Marcelo da Silva Reis</p>
      </header>

      <div className="tocai-acoes">
        <button type="button" className="btn tocai-adicionar" onClick={() => arquivoRef.current.click()}>
          ➕ Adicionar músicas do aparelho
        </button>
        <input
          ref={arquivoRef}
          type="file"
          accept="audio/*"
          multiple
          hidden
          onChange={(e) => { adicionar(e.target.files); e.target.value = ''; }}
        />
        {instalar && (
          <button
            type="button"
            className="btn tocai-instalar"
            onClick={async () => { instalar.prompt(); await instalar.userChoice; setInstalar(null); }}
          >
            📲 Instalar o Tocaí no celular
          </button>
        )}
      </div>
      {!instalar && (
        <p className="tocai-dica">
          Pra instalar como aplicativo: menu ⋮ do navegador → <strong>Instalar aplicativo</strong> (ou Adicionar à tela inicial).
        </p>
      )}
      {aviso && <p className="tocai-aviso" role="status">{aviso}</p>}

      <div className="tocai-filtros">
        <input
          type="search"
          value={busca}
          onChange={(e) => setBusca(e.target.value)}
          placeholder="Buscar na tua biblioteca…"
          aria-label="Buscar música"
        />
        <button
          type="button"
          className={soFavoritas ? 'tocai-chip ativo' : 'tocai-chip'}
          onClick={() => setSoFavoritas((v) => !v)}
          aria-pressed={soFavoritas}
        >
          ❤️ Favoritas
        </button>
      </div>

      {musicas.length === 0 ? (
        <section className="tocai-vazio">
          <p className="tocai-vazio-icone">🎧</p>
          <h1>Tua biblioteca tá vazia</h1>
          <p>Toca em <strong>Adicionar músicas do aparelho</strong> e escolhe as músicas que já estão no teu celular. Elas ficam guardadas aqui no aparelho, sem subir pra lugar nenhum — e sem conta, grátis.</p>
        </section>
      ) : visiveis.length === 0 ? (
        <p className="tocai-vazio-texto">Nada encontrado com esse nome{soFavoritas ? ' nas favoritas' : ''}.</p>
      ) : (
        <ul className="tocai-lista">
          {visiveis.map((musica, i) => (
            <li key={musica.id} className={musica.id === atualId ? 'tocai-item tocando' : 'tocai-item'}>
              <button type="button" className="tocai-item-tocar" onClick={() => tocar(musica)}>
                <span className="tocai-capa" aria-hidden="true">{CAPAS[i % CAPAS.length]}</span>
                <span className="tocai-item-titulo">
                  {musica.titulo}
                  {musica.id === atualId && <small>{tocando ? 'Tocando agora' : 'Pausada'}</small>}
                </span>
              </button>
              <button
                type="button"
                className="tocai-icone-btn"
                onClick={() => alternarFavorita(musica)}
                aria-label={musica.favorita ? 'Tirar das favoritas' : 'Marcar como favorita'}
                aria-pressed={musica.favorita}
              >
                {musica.favorita ? '❤️' : '🤍'}
              </button>
              <button
                type="button"
                className="tocai-icone-btn"
                onClick={() => remover(musica)}
                aria-label={`Remover ${musica.titulo} da biblioteca`}
              >
                🗑️
              </button>
            </li>
          ))}
        </ul>
      )}

      <section className="tocai-player" aria-label="Reprodutor">
        <p className="tocai-agora">{atual ? atual.titulo : 'Nenhuma música tocando'}</p>
        <div className="tocai-progresso">
          <span>{tempo(posicao)}</span>
          <input
            type="range"
            min="0"
            max={duracao || 0}
            step="0.1"
            value={Math.min(posicao, duracao || 0)}
            disabled={!atual}
            aria-label="Progresso da música"
            onChange={(e) => {
              const valor = Number(e.target.value);
              audioRef.current.currentTime = valor;
              setPosicao(valor);
            }}
          />
          <span>{tempo(duracao)}</span>
        </div>
        <div className="tocai-controles">
          <button type="button" className={aleatorio ? 'tocai-chip ativo' : 'tocai-chip'} onClick={() => setAleatorio((v) => !v)} aria-pressed={aleatorio} aria-label="Aleatório">🔀</button>
          <button type="button" className="tocai-controle" onClick={() => vizinha(-1)} aria-label="Música anterior">⏮️</button>
          <button type="button" className="tocai-play" onClick={pausarOuTocar} aria-label={tocando ? 'Pausar' : 'Tocar'}>
            {tocando ? '⏸️' : '▶️'}
          </button>
          <button type="button" className="tocai-controle" onClick={() => vizinha(1)} aria-label="Próxima música">⏭️</button>
          <button type="button" className={repetir ? 'tocai-chip ativo' : 'tocai-chip'} onClick={() => setRepetir((v) => !v)} aria-pressed={repetir} aria-label="Repetir esta música">🔁</button>
        </div>
      </section>

      <p className="tocai-rodape">
        <a href="/">← Voltar pro HUB</a> · Tocaí, criado por Marcelo da Silva Reis · 100% grátis, sem conta.
      </p>

      <audio
        ref={audioRef}
        onTimeUpdate={(e) => setPosicao(e.target.currentTime)}
        onLoadedMetadata={(e) => setDuracao(e.target.duration || 0)}
        onPlay={() => setTocando(true)}
        onPause={() => setTocando(false)}
        onEnded={() => { if (repetir) { audioRef.current.currentTime = 0; audioRef.current.play(); } else vizinha(1); }}
      />
    </main>
  );
}
