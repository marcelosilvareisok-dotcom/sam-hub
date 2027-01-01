'use client';

import { useMemo, useState } from 'react';

// SAM — Escolha o Elemento, agora morando no HUB (Vercel), sem passar pelo Muse.
// Jogo leve pro celular: escolhe o elemento, treina ou encara o chefão,
// carrega o poder especial e o Sam se transforma com o coração.

const ELEMENTOS = [
  { id: 'terra', nome: 'Terra', simbolo: '🌍', cor: '#7ac74f', golpe: 'Pedrada', forte: 'Terremoto', dano: [10, 16] },
  { id: 'fogo', nome: 'Fogo', simbolo: '☀️', cor: '#ff8a3d', golpe: 'Bola de fogo', forte: 'Chama azul', dano: [12, 18] },
  { id: 'ar', nome: 'Ar', simbolo: '☄️', cor: '#9ad1ff', golpe: 'Rajada de vento', forte: 'Furacão', dano: [9, 15] },
  { id: 'agua', nome: 'Água', simbolo: '🌊', cor: '#4db2ff', golpe: 'Jato de água', forte: 'Onda gigante', dano: [10, 17] },
];

const FASES = [
  { nome: 'Fase 1 — Floresta', chefao: 'Guardião da Floresta', hp: 80, ataque: [6, 11] },
  { nome: 'Fase 2 — Rio e ponte', chefao: 'Serpente do Rio', hp: 120, ataque: [8, 14] },
  { nome: 'Fase 3 — Círculo de pedras', chefao: 'Chefão dos Elementos', hp: 170, ataque: [10, 17] },
];

function sorteia(min, max) {
  return Math.floor(min + Math.random() * (max - min + 1));
}

export default function JogosSam() {
  const [elemento, setElemento] = useState(ELEMENTOS[0]);
  const [faseIdx, setFaseIdx] = useState(0);
  const [treino, setTreino] = useState(false);
  const [samHp, setSamHp] = useState(100);
  const [chefaoHp, setChefaoHp] = useState(FASES[0].hp);
  const [energia, setEnergia] = useState(0);
  const [transformado, setTransformado] = useState(false);
  const [mensagem, setMensagem] = useState('Escolhe teu elemento e toca em atacar. O coração é o mistério… ❤️‍🔥');
  const [fim, setFim] = useState('');

  const fase = FASES[faseIdx];
  const samPct = useMemo(() => Math.max(0, samHp), [samHp]);
  const chefaoPct = useMemo(() => Math.max(0, Math.round((chefaoHp / fase.hp) * 100)), [chefaoHp, fase.hp]);

  function reinicia(novaFase = faseIdx, novoTreino = treino) {
    setSamHp(100);
    setChefaoHp(FASES[novaFase].hp);
    setEnergia(0);
    setTransformado(false);
    setFim('');
    setMensagem(novoTreino ? 'Modo treino: testa os poderes sem perder.' : 'Escolhe teu elemento e toca em atacar. O coração é o mistério… ❤️‍🔥');
  }

  function trocaFase(i) {
    setFaseIdx(i);
    reinicia(i, treino);
  }

  function trocaTreino() {
    const novo = !treino;
    setTreino(novo);
    reinicia(faseIdx, novo);
  }

  function atacar(forte = false) {
    if (fim) return;
    if (forte && energia < 100) {
      setMensagem('O poder especial ainda está carregando. Luta mais um pouco!');
      return;
    }
    const base = forte ? sorteia(28, 40) : sorteia(elemento.dano[0], elemento.dano[1]);
    const dano = transformado ? Math.round(base * 1.5) : base;
    const novoChefao = Math.max(0, chefaoHp - dano);
    setChefaoHp(novoChefao);
    if (forte) setEnergia(0);
    else setEnergia((e) => Math.min(100, e + 25));

    if (novoChefao <= 0) {
      setFim('vitoria');
      setMensagem(
        faseIdx < FASES.length - 1
          ? `Tu venceu o ${fase.chefao}! Toca na próxima fase pra continuar.`
          : 'Tu venceu o Chefão dos Elementos! O coração continua sendo o mistério… ❤️‍🔥'
      );
      return;
    }

    const contra = treino ? 0 : sorteia(fase.ataque[0], fase.ataque[1]);
    const novoSam = Math.max(0, samHp - contra);
    setSamHp(novoSam);
    if (novoSam <= 0) {
      setFim('derrota');
      setMensagem('O Sam caiu dessa vez. Respira, troca o elemento e tenta de novo — tu consegue.');
      return;
    }
    setMensagem(
      forte
        ? `${elemento.forte}! ${dano} de dano no ${fase.chefao}.`
        : `${elemento.golpe} de ${elemento.nome}! ${dano} de dano.${treino ? '' : ` O chefão revidou com ${contra}.`}`
    );
  }

  function transformar() {
    if (energia < 100 || transformado || fim) return;
    setTransformado(true);
    setEnergia(0);
    setSamHp((h) => Math.min(100, h + 30));
    setMensagem('O coração despertou! Sam se transformou ❤️‍🔥 Dano maior e fôlego de volta.');
  }

  return (
    <>
      <div className="topbar"><div className="topbar-in">
        <a className="brand" href="/">
          <div className="mark">❤️‍🔥</div>
          <div><b>HUB</b><small>criado por Marcelo da Silva Reis</small></div>
        </a>
        <a className="btn ghost" href="/#caixinhas">← Voltar ao HUB</a>
      </div></div>

      <main className="wrap">
        <section className="panel sam-game">
          <p className="inside-kicker">Jogo do Marcelo, grátis e direto no celular</p>
          <h2>SAM — Escolha o Elemento</h2>
          <p className="sub">SAM<br /><small>criado por Marcelo da Silva Reis</small></p>
          <p className="sub">
            Escolhe teu elemento, treina e encara o chefão. Lutando, o poder
            especial carrega — e o Sam se transforma. 🌍 Terra · ☀️ Fogo · ☄️ Ar · 🌊 Água · ❤️‍🔥 Coração
          </p>

          <div className="sam-game-escolhas" role="group" aria-label="Escolher elemento">
            {ELEMENTOS.map((e) => (
              <button
                key={e.id}
                type="button"
                className={elemento.id === e.id ? 'sam-game-el ativo' : 'sam-game-el'}
                style={{ borderColor: e.cor }}
                onClick={() => setElemento(e)}
              >
                <span aria-hidden="true">{e.simbolo}</span> {e.nome}
              </button>
            ))}
          </div>

          <div className="sam-game-escolhas" role="group" aria-label="Escolher fase">
            {FASES.map((f, i) => (
              <button key={f.nome} type="button" className={faseIdx === i ? 'btn' : 'btn ghost'} onClick={() => trocaFase(i)}>
                {f.nome}
              </button>
            ))}
            <button type="button" className={treino ? 'btn' : 'btn ghost'} onClick={trocaTreino}>
              {treino ? 'Sair do treino' : 'Modo treino'}
            </button>
          </div>

          <div className="sam-game-arena" aria-live="polite">
            <div className="sam-game-lutador">
              <div className="sam-game-sprite" aria-hidden="true">{transformado ? '❤️‍🔥' : elemento.simbolo}</div>
              <b>Sam{transformado ? ' transformado' : ''}</b>
              <div className="sam-game-barra"><span style={{ width: `${samPct}%`, background: elemento.cor }} /></div>
              <small>{samHp}/100 de vida</small>
            </div>
            <div className="sam-game-vs" aria-hidden="true">×</div>
            <div className="sam-game-lutador">
              <div className="sam-game-sprite" aria-hidden="true">👹</div>
              <b>{fase.chefao}</b>
              <div className="sam-game-barra"><span style={{ width: `${chefaoPct}%`, background: '#ff5d5d' }} /></div>
              <small>{chefaoHp}/{fase.hp} de vida</small>
            </div>
          </div>

          <div className="sam-game-energia">
            <span>Poder especial</span>
            <div className="sam-game-barra"><span style={{ width: `${energia}%`, background: '#ffd166' }} /></div>
            <small>{energia}%</small>
          </div>

          <p className="sam-game-msg" aria-live="polite">{mensagem}</p>

          <div className="sam-game-acoes">
            <button type="button" className="btn" onClick={() => atacar(false)} disabled={!!fim}>
              {elemento.simbolo} {elemento.golpe}
            </button>
            <button type="button" className="btn ghost" onClick={() => atacar(true)} disabled={!!fim || energia < 100}>
              Poder forte: {elemento.forte}
            </button>
            <button type="button" className="btn ghost" onClick={transformar} disabled={!!fim || energia < 100 || transformado}>
              ❤️‍🔥 Transformar
            </button>
            <button type="button" className="btn ghost" onClick={() => reinicia()}>
              Jogar de novo
            </button>
          </div>

          <p className="sub">
            Gostou? Compartilha o HUB com quem tu conhece — tudo num só lugar, pra todo mundo.
          </p>
        </section>
      </main>
    </>
  );
}
