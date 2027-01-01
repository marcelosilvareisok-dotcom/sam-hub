'use client';

import { useMemo, useState } from 'react';

// SAM — Sua Área de Mídia, agora morando no HUB (Vercel), sem passar pelo Muse.
// Só a parte pública: indicações pra assistir do jeito certo, por clima.
// O HUB não guarda filme nenhum — o link leva pra plataforma legal.
// Os links pessoais do Marcelo ("Meus Links") não moram aqui: são só dele.

const CLIMAS = [
  { id: 'tudo', nome: 'Tudo' },
  { id: 'animado', nome: '🔥 Pra animar' },
  { id: 'rir', nome: '😂 Pra rir' },
  { id: 'familia', nome: '👨‍👩‍👧 Com a família' },
  { id: 'relaxar', nome: '🌙 Pra relaxar' },
  { id: 'pensar', nome: '💭 Pra pensar' },
];

const INDICACOES = [
  {
    poster: '🎬', titulo: 'FilmPlus Action',
    sinopse: 'Filmes completos de ação, grátis no YouTube, pra quem quer adrenalina sem procurar muito.',
    onde: 'YouTube', url: 'https://youtube.com/@filmplusaction', climas: ['animado'],
  },
  {
    poster: '📺', titulo: 'Pluto TV',
    sinopse: 'Canais ao vivo e filmes sob demanda, grátis com anúncios: ação, comédia, séries e desenho.',
    onde: 'Pluto TV', url: 'https://pluto.tv', climas: ['animado', 'rir', 'familia', 'relaxar'],
  },
  {
    poster: '🍿', titulo: 'Tubi',
    sinopse: 'Catálogo grande de filmes e séries grátis com anúncios, do clássico ao terror.',
    onde: 'Tubi', url: 'https://tubitv.com', climas: ['animado', 'relaxar', 'pensar'],
  },
  {
    poster: '🛒', titulo: 'Mercado Play',
    sinopse: 'Filmes e séries grátis dentro do Mercado Livre, direto no celular ou na TV.',
    onde: 'Mercado Play', url: 'https://www.mercadolivre.com.br/mercadoplay', climas: ['rir', 'familia', 'relaxar'],
  },
  {
    poster: '🎓', titulo: 'TED',
    sinopse: 'Palestras curtas que fazem pensar: ciência, vida, ideias que levantam a cabeça.',
    onde: 'TED', url: 'https://www.ted.com', climas: ['pensar'],
  },
  {
    poster: '🎮', titulo: 'Jogos SAM',
    sinopse: 'Pausa no filme? Joga o Sam e os quatro elementos aqui mesmo no HUB, grátis.',
    onde: 'Aqui no HUB', url: '/jogos-sam', climas: ['animado', 'familia'],
  },
];

export default function SamMidia() {
  const [clima, setClima] = useState('tudo');
  const lista = useMemo(
    () => (clima === 'tudo' ? INDICACOES : INDICACOES.filter((i) => i.climas.includes(clima))),
    [clima],
  );

  return (
    <>
      <div className="topbar"><div className="topbar-in">
        <a className="brand" href="/">
          <div className="mark">❤️‍🔥</div>
          <div><strong>HUB</strong><small>Criado por Marcelo da Silva Reis</small></div>
        </a>
        <a className="btn ghost" href="/#caixinhas">← Voltar ao HUB</a>
      </div></div>
      <main className="wrap">
        <section className="panel sam-midia">
          <p className="inside-kicker">Indicação pra assistir do jeito certo, grátis</p>
          <h1>SAM — Sua Área de Mídia</h1>
          <p className="sub">SAM<br /><small>criado por Marcelo da Silva Reis</small></p>
          <p className="sub">
            Escolhe teu clima que eu te indico onde assistir. O HUB não guarda
            filme nenhum — o botão te leva direto pra plataforma certa, sem dor
            de cabeça e sem pagar nada pra usar aqui.
          </p>

          <div className="sam-midia-climas" role="group" aria-label="Escolher clima">
            {CLIMAS.map((c) => (
              <button
                key={c.id}
                type="button"
                className={clima === c.id ? 'btn' : 'btn ghost'}
                aria-pressed={clima === c.id}
                onClick={() => setClima(c.id)}
              >
                {c.nome}
              </button>
            ))}
          </div>

          <div className="sam-midia-grade">
            {lista.map((i) => (
              <article key={i.titulo} className="sam-midia-card">
                <div className="sam-midia-poster" aria-hidden="true">{i.poster}</div>
                <h2>{i.titulo}</h2>
                <p>{i.sinopse}</p>
                <p className="sam-midia-onde">Onde assistir: <strong>{i.onde}</strong> · Grátis</p>
                <a
                  className="btn"
                  href={i.url}
                  {...(i.url.startsWith('http') ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
                >
                  Assistir →
                </a>
              </article>
            ))}
          </div>

          <p className="sub sam-midia-nota">
            Tem uma indicação boa pra entrar aqui? Deixa na parte de Cinema do
            HUB ou no grupo da comunidade — indicação legal, que eu aprovo e entra.
          </p>
          <p><a className="btn ghost" href="/#cinema">Indicar no Cinema do HUB</a></p>
        </section>
      </main>
    </>
  );
}
