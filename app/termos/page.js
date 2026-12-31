import { TERMS_UPDATED_LABEL } from '@/lib/terms';

export const metadata = {
  title: 'Termos de Uso e Privacidade — HUB',
  description: 'As regras do HUB, escritas de um jeito simples: uso grátis, respeito na comunidade e como seus dados são guardados.',
};

// Página pública e estática: qualquer pessoa lê antes de criar conta.
export default function Termos() {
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
        <section className="panel terms">
          <h2>Termos de Uso e Privacidade</h2>
          <p className="sub">
            Atualizado em {TERMS_UPDATED_LABEL}. Escrito de um jeito simples, pra todo mundo entender:
            é o combinado de convivência e de cuidado com os dados de quem usa o HUB.
          </p>

          <h3>1. O que é o HUB</h3>
          <p>
            O HUB junta projetos, comunidade, ideias, amigos e os links de cada pessoa num
            lugar só, pra todo mundo. É um projeto do Marcelo da Silva Reis, ainda em
            construção, que vai melhorando com o tempo e com a ajuda de quem participa.
          </p>

          <h3>2. Não custa nada</h3>
          <p>
            Usar o HUB é <b>grátis em tudo</b>: não tem plano pago nem cobrança para
            entrar ou usar qualquer parte. Perto das redes sociais existe um cantinho
            chamado <b>“Apoie o HUB”</b>, para quem quiser fazer uma <b>doação
            voluntária</b> pelo Mercado Pago ou Pix. Doar é só uma escolha de apoio:
            <b> não é obrigatório, não libera conteúdo e não dá vantagem sobre quem
            não doa</b>. Se um dia o uso deixar de ser grátis, o aviso aparece aqui antes.
          </p>

          <h3>3. Sua conta, sua responsabilidade</h3>
          <p>
            Para participar (deixar ideias, votar, fazer amigos, conversar, contribuir e montar
            sua página), você cria uma conta com apelido e senha — ou entra
            com a sua conta do Google, sem criar outra senha (nesse caso, o
            HUB recebe do Google só seu nome e seu e-mail confirmado, e entrar
            pelo Google vale como aceite destes termos). O e-mail é
            <b> opcional</b> e serve só para recuperar a senha se você esquecer.
            Guarde sua senha só para você: <b>você é responsável pelo que for publicado
            usando a sua conta</b> (ideias, comentários, projetos, links, mensagens e arquivos).
          </p>

          <h3>4. Respeito e ética na comunidade</h3>
          <p>A regra aqui é tratar todo mundo bem. Não pode:</p>
          <ul>
            <li>spam ou propaganda repetida sem sentido;</li>
            <li>ofensas, xingamentos, ameaças ou humilhação de qualquer pessoa;</li>
            <li>conteúdo ilegal, golpe, fraude ou qualquer coisa que prejudique os outros;</li>
            <li>publicar dados pessoais de outra pessoa sem permissão dela;</li>
            <li>tentar invadir, quebrar ou atrapalhar o funcionamento do HUB.</li>
          </ul>
          <p>
            Compartilhe só o que é seu ou o que você tem permissão para compartilhar.
            Ideia boa é a que ajuda gente de verdade, num problema de verdade.
          </p>

          <h3>5. O dono pode cuidar da casa</h3>
          <p>
            Pra manter a casa em ordem, o dono do HUB pode <b>remover conteúdo ou
            conta que quebrar estas regras</b>, aprovar ou não sugestões, contribuições e
            projetos na página inicial, e limitar recursos de uma conta quando for preciso.
            Isso é pra proteger a comunidade, não pra punir por punir.
          </p>

          <h3>6. Quais dados ficam guardados — e para quê</h3>
          <p>O HUB guarda só o necessário para funcionar:</p>
          <ul>
            <li><b>Apelido e nome</b> — para identificar você na comunidade e na sua página;</li>
            <li><b>Conta do Google (se você entrar por ela)</b> — guardamos um código
              de identificação do Google ligado à sua conta, para reconhecer você
              na próxima entrada. Sua senha do Google nunca passa pelo HUB;</li>
            <li><b>E-mail de recuperação (opcional) e telefone de contato (opcional)</b> —
              ficam privados, nunca aparecem na sua página. O e-mail serve só para
              recuperar a senha; o telefone é só contato, <b>não enviamos código por SMS</b>;</li>
            <li><b>Bio, redes, links e projetos</b> que você coloca — para montar sua página do seu jeito;</li>
            <li><b>Ideias, votos, comentários e contribuições</b> — para a comunidade ver, votar e crescer junto;</li>
            <li><b>Amizades e mensagens</b> — para você conversar com seus amigos aqui dentro;</li>
            <li><b>Registro de entradas</b> (data e hora do cadastro/login) — para o dono cuidar da segurança e do funcionamento;</li>
            <li><b>Contagem de usos da ajuda automática</b> (a que melhora texto e responde no “Pergunte ao HUB”) — para respeitar o limite grátis por dia. Para visitante sem conta no assistente, guardamos só uma contagem ligada a um código criptografado da rede/IP, não o IP em texto puro;</li>
            <li><b>Aceite destes termos</b> (data e versão) — para registrar que você leu e concordou.</li>
          </ul>
          <p>
            Esses dados servem para o HUB funcionar e melhorar. O HUB <b>não vende seus dados</b>.
            Lembre que o que você publica na sua página, nas ideias e nas contribuições fica
            <b> visível para quem visita</b> — então só coloque ali o que pode ser público.
          </p>

          <h3>7. Sua senha</h3>
          <p>
            Sua senha <b>nunca fica guardada em texto puro</b>: ela é guardada com
            criptografia (hash), de um jeito que nem o dono consegue ler. Mesmo assim,
            use uma senha só sua e não compartilhe com ninguém.
          </p>
          <p>
            Esqueceu a senha? Em <b>Entrar → Esqueci minha senha</b>, informe seu apelido
            ou e-mail: se a conta tiver e-mail cadastrado, enviamos um link/código de
            recuperação de <b>uso único, válido por pouco tempo</b> (guardado só com
            criptografia, igual à senha). Sem e-mail cadastrado, fale com o dono do HUB,
            que pode gerar um código de recuperação para você. Nunca passe sua senha
            nem seu código para outra pessoa.
          </p>

          <h3>8. Ajuda para escrever e encontrar as coisas</h3>
          <p>
            Alguns botões têm uma ajuda automática (inteligência artificial) para melhorar o
            texto da sua ideia ou contribuição. O <b>“Pergunte ao HUB”</b> usa a mesma ajuda
            para mostrar onde fica cada coisa e resolver problema de uso; ele só conhece o
            mapa do HUB e não deve inventar função que não existe. Para responder, o texto
            que você escreve nesses campos pode ser enviado ao provedor configurado pelo
            dono — por isso, <b>nunca envie senha, código de recuperação ou dado pessoal</b>
            nesses campos.
          </p>
          <p>
            Essa ajuda é <b>grátis, com um limite de usos por pessoa por dia</b> — é só uma
            mãozinha, não é o HUB inteiro. Visitante sem conta também pode perguntar, com o
            mesmo limite diário por rede. Se o limite acabar ou a ajuda não estiver ligada,
            o “Pergunte ao HUB” responde pelo guia simples do site e o resto continua
            funcionando normalmente. A sugestão é só sugestão: quem decide é você.
          </p>

          <h3>9. Compartilhar é escolha sua</h3>
          <p>
            Os botões de compartilhar (WhatsApp, Facebook, X, copiar link) só funcionam
            quando <b>você</b> toca neles. Nada é postado nas suas redes sem a sua ação.
            Da mesma forma, suas redes e links só aparecem na sua página se você colocar.
          </p>

          <h3>10. Mudanças e um aviso honesto</h3>
          <p>
            Como o HUB está em evolução, estes termos podem ser atualizados. Mudança
            importante será mostrada aqui, com a nova data no topo.
          </p>
          <p>
            E falando a verdade: este é um <b>documento simples, de um projeto em
            evolução</b> — ele organiza a convivência e explica o cuidado com os dados,
            mas <b>não substitui a orientação de um advogado</b>. Se algo aqui te deixar
            em dúvida, fale com o Marcelo antes de criar sua conta.
          </p>

          <div className="link-row">
            <a className="btn gold" href="/">Entendi, voltar ao HUB</a>
          </div>
        </section>

        <footer>
          <div className="sig">HUB</div>
          criado por Marcelo da Silva Reis · Terra · Fogo · Ar · Água · Coração
        </footer>
      </main>
    </>
  );
}
