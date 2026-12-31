import { TERMS_UPDATED_LABEL } from '@/lib/terms';

export const metadata = {
  title: 'Termos de Uso e Privacidade — HUB',
  description: 'As regras simples do HUB: 100% grátis, respeito na comunidade e como seus dados são guardados.',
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
          <h2>📜 Termos de Uso e Privacidade</h2>
          <p className="sub">
            Atualizado em {TERMS_UPDATED_LABEL}. Texto curto e simples, sem juridiquês:
            é o combinado de convivência e de cuidado com os dados de quem usa o HUB.
          </p>

          <h3>1. O que é o HUB</h3>
          <p>
            O HUB é um lugar só para projetos, comunidade, ideias, amigos e links de cada pessoa —
            tudo num só lugar, pra todo mundo. Ele é um projeto em evolução, criado por
            Marcelo da Silva Reis, e vai sendo lapidado com o tempo e com a ajuda da comunidade.
          </p>

          <h3>2. É 100% grátis</h3>
          <p>
            Usar o HUB é <b>100% gratuito</b> em todas as funcionalidades: sem planos pagos,
            sem cobrança e sem tela de pagamento. Se um dia isso mudar, será avisado aqui antes.
          </p>

          <h3>3. Sua conta, sua responsabilidade</h3>
          <p>
            Para participar (deixar ideias, votar, fazer amigos, conversar, contribuir e montar
            sua página), você cria uma conta com apelido e senha. O e-mail é
            <b> opcional</b> e serve só para recuperar a senha se você esquecer.
            Guarde sua senha só para você: <b>você é responsável pelo que for publicado
            usando a sua conta</b> (ideias, comentários, projetos, links, mensagens e arquivos).
          </p>

          <h3>4. Respeito e ética na comunidade</h3>
          <p>Aqui a regra é simples: tratar todo mundo bem. Não é permitido:</p>
          <ul>
            <li>spam ou propaganda repetida sem sentido;</li>
            <li>ofensas, xingamentos, ameaças ou humilhação de qualquer pessoa;</li>
            <li>conteúdo ilegal, golpe, fraude ou qualquer coisa que prejudique os outros;</li>
            <li>publicar dados pessoais de outra pessoa sem permissão dela;</li>
            <li>tentar invadir, quebrar ou atrapalhar o funcionamento do HUB.</li>
          </ul>
          <p>
            Compartilhe só o que é seu ou o que você tem permissão para compartilhar.
            Ideia boa é a que resolve problema real de gente de verdade. 🙏
          </p>

          <h3>5. O dono pode cuidar da casa</h3>
          <p>
            Para manter o ambiente saudável, o dono do HUB pode <b>remover conteúdo ou
            conta que quebrar estas regras</b>, aprovar ou não sugestões, contribuições e
            projetos na página inicial, e limitar recursos de uma conta quando for preciso.
            Isso é para proteger a comunidade, não para punir por punir.
          </p>

          <h3>6. Quais dados ficam guardados — e para quê</h3>
          <p>O HUB guarda só o necessário para funcionar:</p>
          <ul>
            <li><b>Apelido e nome</b> — para identificar você na comunidade e na sua página;</li>
            <li><b>E-mail de recuperação (opcional) e telefone de contato (opcional)</b> —
              ficam privados, nunca aparecem na sua página. O e-mail serve só para
              recuperar a senha; o telefone é só contato, <b>não enviamos código por SMS</b>;</li>
            <li><b>Bio, redes, links e projetos</b> que você coloca — para montar sua página do seu jeito;</li>
            <li><b>Ideias, votos, comentários e contribuições</b> — para a comunidade ver, votar e crescer junto;</li>
            <li><b>Amizades e mensagens</b> — para você conversar com seus amigos aqui dentro;</li>
            <li><b>Registro de entradas</b> (data e hora do cadastro/login) — para o dono cuidar da segurança e do funcionamento;</li>
            <li><b>Contagem de usos da IA</b> — para respeitar o limite grátis por dia. Para visitante sem conta no assistente, guardamos só uma contagem ligada a um código criptografado da rede/IP, não o IP em texto puro;</li>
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

          <h3>8. Ajuda da IA, com limite grátis</h3>
          <p>
            Alguns botões usam inteligência artificial para ajudar a melhorar o texto da sua
            ideia ou contribuição. O assistente <b>“Pergunte ao HUB”</b> também pode usar IA
            para indicar a seção ou caixinha certa e ajudar em problema de uso; ele só conhece
            o mapa do HUB e não deve inventar função que não existe. Para responder, o texto
            que você escreve nesses campos pode ser enviado ao provedor de IA configurado pelo
            dono — por isso, <b>nunca envie senha, código de recuperação ou dado pessoal</b>
            nesses campos.
          </p>
          <p>
            Esse uso é <b>grátis, com um limite de usos por pessoa por dia</b> — é só uma
            ajudinha. Visitante sem conta também pode perguntar ao assistente, com o mesmo
            limite diário por rede. Se o limite acabar ou a IA não estiver ligada, o assistente
            responde pelo guia simples do HUB e o resto continua funcionando normalmente.
            A IA sugere; quem decide é sempre você.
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
            E sendo bem honesto: este é um <b>documento simples, de um projeto em
            evolução</b> — ele organiza a convivência e explica o cuidado com os dados,
            mas <b>não substitui a orientação de um advogado</b>. Se algo aqui te deixar
            em dúvida, fale com o Marcelo antes de criar sua conta.
          </p>

          <div className="link-row">
            <a className="btn gold" href="/">Entendi, voltar ao HUB</a>
          </div>
        </section>

        <footer>
          <div className="sig">HUB ❤️‍🔥</div>
          criado por Marcelo da Silva Reis · 🌍 Terra · ☀️ Fogo · ☄️ Ar · 🌊 Água
        </footer>
      </main>
    </>
  );
}
