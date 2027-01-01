'use client';
import { useState } from 'react';
import { BotaoMinimizar, useMinimizado } from './minimizar';

// 📚 Aprender — lugar pra pessoa aprender mais aqui dentro do HUB.
// Só indicação de lugar gratuito e oficial: o HUB não hospeda curso
// nenhum, o botão leva pra plataforma de quem fez o curso.
const CURSOS = [
  {
    icon: '📚', cat: 'Concurso e estudos', element: 'var(--ar)',
    title: 'Khan Academy',
    desc: 'Matemática, português, ciências e mais, do básico ao avançado, com exercício pra treinar. Bom pra concurso e pra escola.',
    url: 'https://pt.khanacademy.org',
  },
  {
    icon: '🏛️', cat: 'Concurso e estudos', element: 'var(--agua)',
    title: 'Escola Virtual do Governo',
    desc: 'Cursos gratuitos do governo federal, com certificado. Tem curso de atendimento, gestão, informática e muito mais.',
    url: 'https://www.escolavirtual.gov.br',
  },
  {
    icon: '💼', cat: 'Trabalho e negócio', element: 'var(--terra)',
    title: 'Sebrae — cursos online',
    desc: 'Pra quem quer abrir o próprio negócio ou vender melhor: marketing, finanças e gestão, de graça e com certificado.',
    url: 'https://sebrae.com.br/sites/PortalSebrae/cursosonline',
  },
  {
    icon: '💻', cat: 'Computador e celular', element: 'var(--agua)',
    title: 'Fundação Bradesco — Escola Virtual',
    desc: 'Informática, Excel, Word, programação e outros cursos gratuitos com certificado, pra fazer no teu ritmo.',
    url: 'https://www.ev.org.br',
  },
  {
    icon: '🖥️', cat: 'Programação e IA', element: 'var(--fogo)',
    title: 'Curso em Vídeo',
    desc: 'Programação do zero com o professor Guanabara: lógica, Python, HTML e mais, em vídeo e de graça.',
    url: 'https://www.cursoemvideo.com',
  },
  {
    icon: '🤖', cat: 'Programação e IA', element: 'var(--coracao)',
    title: 'Microsoft Learn',
    desc: 'Trilhas gratuitas de tecnologia e inteligência artificial, direto da Microsoft, em português.',
    url: 'https://learn.microsoft.com/pt-br/training/',
  },
  {
    icon: '🌎', cat: 'Inglês e línguas', element: 'var(--ar)',
    title: 'Duolingo',
    desc: 'Inglês e outras línguas em lições curtinhas no celular, um pouquinho por dia.',
    url: 'https://www.duolingo.com',
  },
  {
    icon: '🎤', cat: 'Ideias e motivação', element: 'var(--fogo)',
    title: 'TED — palestras',
    desc: 'Palestras curtas de gente do mundo todo sobre ideia, trabalho, fé na vida e superação, com legenda em português.',
    url: 'https://www.ted.com',
  },
];

const CATEGORIAS = ['Tudo', ...new Set(CURSOS.map((c) => c.cat))];

export default function Aprender() {
  const [cat, setCat] = useState('Tudo');
  const [minimizado, alternar] = useMinimizado('secao-aprender');
  const lista = cat === 'Tudo' ? CURSOS : CURSOS.filter((c) => c.cat === cat);

  return (
    <section className="panel" id="aprender" aria-labelledby="aprender-title">
      <div className="section-head">
        <div>
          <h2 id="aprender-title">📚 Aprender</h2>
          <p className="sub">
            Um canto pra aprender mais sem gastar nada: curso, aula e dica de
            lugar conhecido e gratuito. Escolhe um assunto e toca pra começar —
            o curso abre na plataforma de quem fez, aqui fica só a indicação.
          </p>
        </div>
        <BotaoMinimizar minimizado={minimizado} onClick={alternar} rotulo="seção Aprender" />
      </div>

      <div hidden={minimizado}>
      <div className="link-row" role="group" aria-label="Filtrar por assunto">
        {CATEGORIAS.map((c) => (
          <button
            key={c}
            type="button"
            className={c === cat ? 'btn gold' : 'btn ghost'}
            aria-pressed={c === cat}
            onClick={() => setCat(c)}
          >
            {c}
          </button>
        ))}
      </div>

      <div className="grid" style={{ marginTop: 22 }}>
        {lista.map((curso) => (
          <article className="box" key={curso.title} style={{ '--accent': curso.element }}>
            <div className="icon" aria-hidden="true">{curso.icon}</div>
            <h3>{curso.title}</h3>
            <p>{curso.desc}</p>
            <div className="foot">
              <span className="cat">{curso.cat}</span>
              <span className="badge gratis">Grátis</span>
            </div>
            <a
              className="btn gold open"
              href={curso.url}
              target="_blank"
              rel="noreferrer"
              style={{ display: 'flex', textDecoration: 'none' }}
            >
              Começar a aprender
            </a>
          </article>
        ))}
      </div>

      <p className="sub" style={{ marginTop: 20 }}>
        Conhece um curso gratuito bom que falta aqui? Deixa a dica em{' '}
        <a href="#ideias">Ideias</a> que a gente avalia e coloca na lista.
      </p>
      </div>
    </section>
  );
}
