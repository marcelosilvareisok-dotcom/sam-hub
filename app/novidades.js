'use client';
import { useEffect, useState } from 'react';

// Pop-up de novidades e propostas do HUB.
// O HUB aprende consigo: cada melhoria que entra vira uma novidade aqui,
// e as próximas melhorias candidatas ficam como propostas dele.
// Pra atualizar nas próximas melhorias, é só mexer nas duas listas abaixo:
// novidade nova entra no topo de NOVIDADES com um id novo (data + nome),
// e a proposta que foi feita sai de PROPOSTAS e vira novidade.
// O pop-up aparece uma vez por novidade em cada aparelho (guardado no
// próprio aparelho) e não volta a incomodar depois que a pessoa fecha.

export const NOVIDADES = [
  {
    id: '2027-01-02-auditoria-adiantada',
    titulo: 'Cantinhos arrumados 🧹',
    texto: 'O reloginho saiu de trás da barra de compartilhar, o microfone não encosta mais nas configurações e agora aparece um aviso por vez, sem empilhar.',
  },
  {
    id: '2027-01-02-painel-engrenagem-legivel',
    titulo: 'Configurações mais fáceis de ler ⚙️',
    texto: 'Na auditoria de hoje o painel da engrenagem estava transparente demais e passava da tela. Agora ele fica bem legível, cabe na tela e nada fica por cima dele.',
    link: '/',
    linkTexto: 'Ver o HUB',
  },
  {
    id: '2027-01-01-marcelo-design-profissional',
    titulo: 'Marcelo Design Profissional 🎨',
    texto: 'Quer uma arte ou um trabalho web profissional? Meu contato de design entrou no Fala comigo: toca lá e pede direto no meu WhatsApp.',
    link: '/#redes',
    linkTexto: 'Ver no Fala comigo',
  },
  {
    id: '2027-01-01-tocai-no-ar-separado',
    titulo: 'Tocaí no ar, separado 🎵',
    texto: 'Meu reprodutor de músicas nasceu em site próprio, sem atrapalhar o HUB: escolhe a biblioteca do celular uma vez, favoritos, toques e contrato, tudo grátis. Tá na caixinha Negócio próprio.',
    link: 'https://tocai-mocha.vercel.app',
    linkTexto: 'Abrir o Tocaí',
  },
  {
    id: '2027-01-01-tocai-separado-hub-normal',
    titulo: 'O HUB voltou ao normal ❤️‍🔥',
    texto: 'O Tocaí, meu reprodutor de músicas, saiu de cima do HUB e vai nascer separado, em site próprio, pra os dois viverem sem um atrapalhar o outro. Se o aplicativo instalado abrir na música em vez do HUB, remove esse ícone da tela inicial, abre o link do HUB no Chrome e instala de novo.',
    link: '/',
    linkTexto: 'Abrir o HUB',
  },
  {
    id: '2027-01-01-vidro-fosco-opcional',
    titulo: 'Vidro fosco no HUB, se tu quiser',
    texto: 'O topo e os painéis ganharam aparência de vidro fosco, leve e com a cara do HUB. É opcional: pra desligar ou ligar de novo, toca na engrenagem ⚙️ no topo e mexe em Vidro fosco.',
  },
  {
    id: '2027-01-01-arte-hub-link-entrada',
    titulo: 'Arte nova do HUB no link e na entrada',
    texto: 'A arte do coração com coroinha e os quatro elementos sincronizados agora aparece quando o link do HUB é compartilhado e na tela de entrada do aplicativo. Quem já instalou pode precisar remover e instalar de novo pra ver a entrada nova.',
  },
  {
    id: '2027-01-01-engenharia-qualidade',
    titulo: 'Conta mais protegida',
    texto: 'Revisão de qualidade do HUB: agora tentativa repetida de senha no login trava por uns minutos, pra proteger tua conta. E o Google consegue achar melhor as páginas do HUB.',
  },
  {
    id: '2027-01-01-atalhos-que-levam',
    titulo: 'Atalhos agora levam de verdade',
    texto: 'Os atalhos embaixo do título — Caixinhas e projetos, Aprender, Cinema, Músicas e Ideias e comunidade — agora são clicáveis e rolam até a seção certa, abrindo ela se estiver minimizada. O menu do topo também.',
    link: '/#caixinhas',
    linkTexto: 'Testar os atalhos',
  },
  {
    id: '2027-01-01-entrada-hub-coroinha',
    titulo: 'Entrada nova do HUB',
    texto: 'A tela de entrada do aplicativo trocou o S antigo pelo coraçãozão com coroinha e os quatro elementos sincronizados. Pra ver no celular, remove o HUB instalado e instala de novo pelo site.',
  },
  {
    id: '2027-01-01-icone-hub-coroinha',
    titulo: 'Ícone novo do HUB',
    texto: 'O ícone de entrada trocou o S pelo coraçãozão com coroinha e os quatro elementos sincronizados: um pouco de fogo, de folha, de vento e de água. Quem já instalou o HUB no celular pode precisar remover e instalar de novo pra ver o ícone novo.',
  },
  {
    id: '2027-01-01-grupo-no-fala-comigo',
    titulo: 'Grupo do HUB no Fala comigo',
    texto: 'O grupo da comunidade no WhatsApp ficou fácil de achar: agora ele também está bem ali no Fala comigo, com botão verde grande pra entrar.',
    link: '/#redes',
    linkTexto: 'Entrar no grupo',
  },
  {
    id: '2027-01-01-sam-midia-no-hub',
    titulo: 'SAM — Sua Área de Mídia agora mora no HUB',
    texto: 'A última caixinha que morava no Muse veio pra cá: toca nela e escolhe teu clima, que o HUB te indica onde assistir do jeito certo, grátis.',
    link: '/sam-midia',
    linkTexto: 'Ver as indicações',
  },
  {
    id: '2027-01-01-jogos-sam-no-hub',
    titulo: 'Jogos SAM agora mora no HUB',
    texto: 'O jogo do Sam e os quatro elementos saiu do Muse e veio morar aqui: toca na caixinha Jogos SAM e joga direto, sem passar por outro lugar.',
    link: '/jogos-sam',
    linkTexto: 'Jogar agora',
  },
  {
    id: '2027-01-01-sugerir-projeto',
    titulo: 'Sugerir um projeto agora abre',
    texto: 'Tocou em Sugerir um projeto e nada acontecia? Agora abre o formulário na hora: descreve tua ideia, cola link ou código se tiver, ou segue o passo a passo pra criar no Muse. Sem IA também dá.',
    link: '/#caixinhas',
    linkTexto: 'Sugerir um projeto',
  },
  {
    id: '2027-01-01-significado-hub',
    titulo: 'O que quer dizer HUB',
    texto: 'Agora tem uma parte de significados e filosofia no HUB: o que quer dizer HUB e o que quer dizer "tudo num só lugar, pra todo mundo".',
    link: '/#significado',
    linkTexto: 'Ver o significado',
  },
  {
    id: '2027-01-01-fonte-madura',
    titulo: 'Fonte mais madura',
    texto: 'A letra do HUB ficou mais limpa e madura, pra ler melhor no celular e no computador. Não mudou mais nada: é o mesmo HUB, do mesmo jeito.',
  },
  {
    id: '2027-01-01-engrenagem-girando',
    titulo: 'Engrenagem girando',
    texto: 'Lá em cima ficou só o símbolo da engrenagem: toca nela, ela gira e abre as configurações do HUB pra ajustar do teu jeito.',
  },
  {
    id: '2027-01-01-engrenagem-topo',
    titulo: 'Engrenagem lá em cima',
    texto: 'A engrenagem subiu pra parte superior, no começo do menu: toca em "Brincar nas configurações" pra ajustar relógio, guia, fundo e atalhos do teu jeito. Não é coisa séria.',
  },
  {
    id: '2027-01-01-como-funciona-whatsapp-topo',
    titulo: 'Como funciona e compartilhar no topo',
    texto: 'O "?" lá em cima agora leva direto pra explicação de como funciona, e o botão verde do topo ganhou o símbolo do WhatsApp pra compartilhar o HUB.',
  },
  {
    id: '2027-01-01-grupo-comunidade',
    titulo: 'Grupo da comunidade no WhatsApp',
    texto: 'Criei o grupo do HUB no WhatsApp: entra pra tirar dúvida, deixar ideia e participar junto. O botão fica na parte de Redes sociais, aqui no HUB.',
    link: '/#redes',
    linkTexto: 'Entrar no grupo',
  },
  {
    id: '2027-01-01-chegada-limpa',
    titulo: 'Chegada mais limpa',
    texto: 'Quem chega agora vê um aviso só, o compartilhar fica sempre tocável e o fundo vem limpo pra ler melhor. O valor do HUB é o conjunto: caixinhas, aprender, cinema, músicas, ideias e comunidade.',
    link: '/#caixinhas',
    linkTexto: 'Ver o que tem aqui',
  },
  {
    id: '2027-01-01-nome-completo',
    titulo: 'HUB Criado por Marcelo da Silva Reis',
    texto: 'O HUB ganhou o nome completo na janela principal: HUB em destaque, com o nome de quem criou junto. É o mesmo HUB de sempre, só com mais presença.',
  },
  {
    id: '2027-01-01-janelas-claras',
    titulo: 'Janelas mais claras',
    texto: 'Ajustei as janelas pra tu ver melhor o que clica e o que cada uma faz: botão maior no celular, com cara de botão, e ele mostra quando tu toca ou passa por cima.',
    link: '/#caixinhas',
    linkTexto: 'Ver as caixinhas',
  },
  {
    id: '2027-01-01-popup-novidades',
    titulo: 'Agora o HUB avisa as novidades',
    texto: 'Este aviso aqui: quando entrar melhoria nova, eu te conto por aqui, uma vez só. E embaixo ficam as propostas do próprio HUB, do que ele quer melhorar depois.',
  },
  {
    id: '2027-01-01-seguranca',
    titulo: 'Segurança reforçada',
    texto: 'O HUB ganhou proteções novas por trás: outro site não consegue embutir o HUB escondido pra enganar clique, e câmera, localização e pagamento ficam desligados.',
  },
  {
    id: '2027-01-01-aprender',
    titulo: 'Caixinha Aprender',
    texto: 'Um canto pra aprender de graça: curso, aula e dica de lugar conhecido, com filtro por assunto. O HUB só indica; o curso abre na plataforma de quem fez.',
    link: '/#aprender',
    linkTexto: 'Ver o Aprender',
  },
  {
    id: '2027-01-01-minimizar',
    titulo: 'Minimizar e maximizar',
    texto: 'Caixinha que ainda não abriu já começa minimizada, pra não ocupar espaço. Tu maximiza quando quiser, e a escolha fica guardada no teu aparelho.',
    link: '/#caixinhas',
    linkTexto: 'Ver as caixinhas',
  },
];

export const PROPOSTAS = [
  'Entrar com Google, assim que a chave estiver liberada.',
  'Recuperação de senha por e-mail funcionando pra todo mundo.',
];

const CHAVE = 'hub-novidades-vistas';

export default function HubNovidades() {
  const [aberto, setAberto] = useState(false);
  const [novas, setNovas] = useState([]);

  useEffect(() => {
    try {
      // Visitante novo vê só as boas-vindas; novidade é pra quem já veio.
      if (localStorage.getItem('hub-boas-vindas') !== 'visto') return;
      const vistas = JSON.parse(localStorage.getItem(CHAVE) || '[]');
      const naoVistas = NOVIDADES.filter((n) => !vistas.includes(n.id)).slice(0, 2);
      if (naoVistas.length > 0) {
        setNovas(naoVistas);
        // Espera um pouquinho pra não pular na cara de quem acabou de chegar.
        const t = setTimeout(() => setAberto(true), 2500);
        return () => clearTimeout(t);
      }
    } catch { /* sem problema: sem aviso desta vez */ }
  }, []);

  function fechar() {
    try {
      const vistas = JSON.parse(localStorage.getItem(CHAVE) || '[]');
      const todas = [...new Set([...vistas, ...NOVIDADES.map((n) => n.id)])];
      localStorage.setItem(CHAVE, JSON.stringify(todas));
    } catch { /* sem problema */ }
    setAberto(false);
  }

  if (!aberto || novas.length === 0) return null;

  return (
    <div className="hub-novidades" role="dialog" aria-label="Novidades e propostas do HUB">
      <button type="button" className="hub-novidades-x" aria-label="Fechar aviso" onClick={fechar}>×</button>
      <p className="hub-novidades-titulo">Novidades do HUB</p>
      <ul className="hub-novidades-lista">
        {novas.map((n) => (
          <li key={n.id}>
            <strong>{n.titulo}</strong>
            <span>{n.texto}</span>
            {n.link ? <a href={n.link} onClick={fechar}>{n.linkTexto}</a> : null}
          </li>
        ))}
      </ul>
      <p className="hub-novidades-titulo">Propostas do HUB</p>
      <p className="hub-novidades-nota">O que o HUB quer melhorar depois, aprendendo com o uso:</p>
      <ul className="hub-novidades-propostas">
        {PROPOSTAS.map((p) => <li key={p}>{p}</li>)}
      </ul>
      <button type="button" className="btn small hub-novidades-ok" onClick={fechar}>Entendi</button>
    </div>
  );
}
