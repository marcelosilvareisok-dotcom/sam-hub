export const metadata = {
  title: 'Por dentro do HUB — criado por Marcelo da Silva Reis',
  description: 'Como o HUB foi montado, o que já funciona, como ele funciona por dentro e o que ainda pode melhorar.',
};

// Página pública: qualquer pessoa pode ler, sem criar conta.
export default function PorDentro() {
  return (
    <>
      <div className="topbar"><div className="topbar-in">
        <a className="brand" href="/">
          <div className="mark">❤️‍🔥</div>
          <div><b>HUB</b><small>criado por Marcelo da Silva Reis</small></div>
        </a>
        <a className="btn ghost" href="/">← Voltar ao HUB</a>
      </div></div>

      <main className="wrap">
        <section className="panel terms inside-hub">
          <p className="inside-kicker">Engenharia do projeto, sem complicar</p>
          <h2>Por dentro do HUB</h2>
          <p className="sub">
            Aqui eu deixo aberto como o HUB nasceu, o que já foi feito, como ele
            funciona por dentro e o que ainda pode melhorar. Não precisa ter
            conta para ler. A ideia é simples: quem chega entende a casa, e quem
            sabe mexer pode apontar onde dá para deixar ela melhor.
          </p>

          <div className="inside-shortcuts" aria-label="Atalhos desta página">
            <a href="#ja-foi-feito">O que já foi feito</a>
            <a href="#como-funciona">Como funciona</a>
            <a href="#pode-melhorar">O que pode melhorar</a>
          </div>

          <h3 id="ja-foi-feito">1. O que já foi feito</h3>
          <p>
            O HUB começou como um lugar para não perder projetos. Cada projeto
            ganhou seu canto, e depois a casa foi crescendo conforme aparecia
            uma necessidade de verdade.
          </p>
          <ul>
            <li><b>Caixinhas:</b> cada projeto tem ícone, explicação e link. Quem participa também pode sugerir um projeto novo e mostrar os próprios projetos.</li>
            <li><b>Comunidade:</b> espaço para juntar gente, ideias e projetos num lugar só, sem depender de uma conversa que vai descendo e some.</li>
            <li><b>Ideias com votação:</b> a pessoa conta um problema ou uma ideia, a comunidade vota e comenta. O que mais ajuda pode virar caixinha.</li>
            <li><b>Cinema:</b> indicações de filmes e canais para assistir legalmente. O HUB não guarda filme nenhum; o botão leva para a plataforma do link.</li>
            <li><b>Amigos e conversa:</b> pedido de amizade, página de cada pessoa, redes sociais, links, projetos e conversa particular entre amigos, com envio de arquivos pequenos.</li>
            <li><b>Contribua:</b> quem sabe fazer alguma coisa pode ensinar com texto, link, vídeo, código ou arquivo. Antes de aparecer para todo mundo, passa pela aprovação do dono.</li>
            <li><b>Ajuda automática:</b> o “Pergunte ao HUB” mostra onde fica cada coisa e o botão de melhorar texto ajuda a deixar uma ideia mais clara. A pessoa sempre decide se usa a sugestão.</li>
            <li><b>Celular e offline:</b> dá para instalar o HUB como aplicativo. Depois da primeira visita, a parte já vista pode abrir mesmo sem internet; conta e dados novos precisam de conexão.</li>
            <li><b>Contato e apoio:</b> o “Fala comigo” mostra como falar comigo. O “Apoie o HUB” é só para quem quiser doar; usar o HUB continua grátis e nada fica travado para quem não doa.</li>
            <li><b>Um pouco de festa:</b> o coraçãozinho brilha no topo e, ao tocar, solta cores na tela toda. Terra, fogo, ar e água também têm suas animações. É só diversão, sem atrapalhar o uso.</li>
          </ul>

          <h3 id="como-funciona">2. Como funciona por dentro</h3>
          <p>
            Pensa no HUB como uma casa montada com peças separadas. Cada peça
            cuida de uma parte, para ficar mais fácil consertar e melhorar sem
            derrubar tudo.
          </p>

          <div className="inside-grid">
            <article>
              <h4>O site</h4>
              <p>As telas e as regras do HUB foram feitas com Next.js. É a parte que a pessoa vê e também a parte que confere, no servidor, quem pode fazer cada coisa.</p>
            </article>
            <article>
              <h4>Onde ele fica no ar</h4>
              <p>O site fica hospedado na Vercel. Quando uma versão nova é aprovada e enviada, a Vercel publica essa versão para todo mundo.</p>
            </article>
            <article>
              <h4>O código guardado</h4>
              <p>O código fica guardado no GitHub, com o histórico das mudanças. Se uma atualização der problema, dá para olhar o que mudou e voltar para uma versão anterior.</p>
            </article>
            <article>
              <h4>As informações</h4>
              <p>Contas, caixinhas, ideias, votos, amizades, mensagens e permissões ficam num banco de dados Neon. É como um caderno organizado que o site consulta quando precisa.</p>
            </article>
            <article>
              <h4>Os arquivos</h4>
              <p>Fotos, áudios e outros arquivos pequenos enviados nas conversas e contribuições ficam guardados no Vercel Blob. O site confere o tipo e o tamanho antes de aceitar.</p>
            </article>
            <article>
              <h4>Conta e senha</h4>
              <p>A senha não fica escrita de um jeito que alguém consiga ler. Ela passa por uma proteção chamada hash. O painel do dono é separado e só o login do dono entra nele.</p>
            </article>
            <article>
              <h4>A ajuda automática</h4>
              <p>Quando a pessoa usa a ajuda automática, o pedido vai para um serviço de IA configurado no servidor. Existe um limite de usos por dia para proteger a cota grátis. Se acabar, o resto do HUB continua funcionando.</p>
            </article>
            <article>
              <h4>Segurança no dia a dia</h4>
              <p>Links são conferidos, conteúdo novo da comunidade pode passar por aprovação e as permissões importantes são verificadas no servidor — não só escondidas na tela.</p>
            </article>
          </div>

          <p>
            Resumindo: o <b>GitHub guarda o código</b>, a <b>Vercel coloca o site
            no ar</b>, o <b>Neon guarda as informações</b> e o <b>Blob guarda os
            arquivos</b>. Se uma peça precisar mudar, a gente mexe nela sem
            começar o HUB do zero.
          </p>

          <h3 id="pode-melhorar">3. O que ainda pode melhorar</h3>
          <p>
            Falando a verdade: o HUB está funcionando, mas ainda é um projeto
            em construção. Estas são melhorias que fazem sentido, sem prometer
            data:
          </p>
          <ul>
            <li><b>Recuperar senha por e-mail para todo mundo:</b> a tela e o código já existem, mas o envio automático ainda precisa ser ligado e testado para qualquer pessoa, não só para o dono.</li>
            <li><b>Entrar com Google:</b> o caminho já está pronto no código — falta só ligar a chave gratuita do Google para o botão aparecer, ligando a conta do Google ao apelido que a pessoa já tem aqui.</li>
            <li><b>Endereço próprio:</b> um domínio mais fácil de lembrar e compartilhar, mantendo o endereço atual funcionando durante a troca.</li>
            <li><b>Avisos melhores:</b> avisar quando chegar mensagem, amizade ou aprovação, sem encher o celular de notificação.</li>
            <li><b>Busca mais forte:</b> encontrar projeto, ideia, pessoa e contribuição com mais facilidade conforme a casa crescer.</li>
            <li><b>Mais cuidado com acessibilidade:</b> testar com letras maiores, leitor de tela, pouco movimento e celulares mais fracos.</li>
            <li><b>Cópias de segurança e testes:</b> deixar ainda mais claro como recuperar o projeto se algo sair do ar e testar cada parte antes de publicar.</li>
            <li><b>Organização conforme o uso:</b> se uma parte ficar cheia ou confusa, separar melhor as seções sem perder a ideia principal: tudo num só lugar, para todo mundo.</li>
          </ul>

          <div className="inside-invite">
            <h3>Quer ajudar a melhorar?</h3>
            <p>
              Se você viu um problema, teve uma ideia ou sabe fazer alguma coisa
              que pode ajudar, deixa aqui. Pode ser uma sugestão simples, um
              texto explicando, um vídeo ou até código. O que resolve problema
              de verdade tem prioridade.
            </p>
            <div className="link-row">
              <a className="btn gold" href="/#ideias">Deixar uma ideia</a>
              <a className="btn ghost" href="/#contribua">Contribuir</a>
              <a className="btn ghost" href="/">Voltar ao HUB</a>
            </div>
          </div>
        </section>

        <footer>
          <div className="sig">HUB</div>
          criado por Marcelo da Silva Reis · Terra · Fogo · Ar · Água · Coração
          <div><a className="footer-link" href="/termos">Termos de Uso e Privacidade</a></div>
        </footer>
      </main>
    </>
  );
}
