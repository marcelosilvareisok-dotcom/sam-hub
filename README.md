# HUB — criado por Marcelo da Silva Reis

O **site mestre** dos projetos do Marcelo: cada projeto entra como uma
**caixinha** (quadrado) com ícone, título, descrição e selo. Nenhum projeto
fica solto nem se perde — tudo mora aqui dentro, com aparência elegante e as
cores dos quatro elementos do SAM (🌍 terra, ☀️ fogo, ☄️ ar, 🌊 água, ❤️‍🔥 coração).

## Como funciona para quem visita

- **100% gratuito**: o uso pelo usuário final é gratuito em **todas** as
  funcionalidades — sem paywall, sem planos pagos, sem cobrança, sem tela de
  pagamento e sem bloqueio por tempo de teste.
- **Painel de boas-vindas**: na primeira visita (ou ao criar a conta) aparece
  um cartão curto explicando o HUB em **3 passos**, sem bloquear nada.
  Fechou em **Entendi**, some e não volta (fica salvo no aparelho e na
  conta). Dá para reabrir quando quiser no botão **❓ Como funciona** no topo.
- **Entrar grátis para ver**: qualquer pessoa abre o site e vê todas as caixinhas, sem conta.
- **Para usar**: cria **usuário e senha** (sem e-mail) e usa tudo, grátis.
- **O dono** (você) tem um **painel administrativo completo e isolado**
  (botão **👑 Painel do dono** ou endereço `/painel`), com acesso exclusivo
  pelo seu login único (`ADMIN_NICKNAME`).
- **Quem sabe criar** pode **sugerir um projeto**; ele fica *aguardando
  aprovação* e, quando você aprova, vira uma caixinha.
- **Rede social** (tudo grátis, para quem tem conta):
  - 💡 **Ideias com votação**: cada um deixa uma ideia, a comunidade vota
    (um voto por pessoa, pode tirar), a **mais votada** fica em destaque e
    o dono pode transformá-la em caixinha ou apagá-la.
  - 👥 **Amigos**: lista de pessoas, pedido de amizade (aceita/recusa),
    meus amigos e perfil simples de cada um (nome, apelido, bio e ideias).
  - 💬 **Conversa entre amigos**: mensagens 1 a 1 com histórico e contagem
    de não lidas, atualizando sozinha de tempos em tempos.
  - 📎 **Arquivos na conversa**: foto, áudio, PDF, ZIP ou texto de até
    **5 MB** com o Vercel Blob criado no projeto (Etapa 3); sem Blob,
    até **2 MB** guardado no banco. Tipo e tamanho são conferidos no servidor.
  - 🌐 **Redes de cada pessoa**: no perfil, cada membro coloca (se quiser)
    os links das **próprias redes** — WhatsApp, Instagram, Facebook, TikTok,
    YouTube e site/outro. Aparecem como botões no perfil público dela; os
    links do dono aparecem também na área **Redes** da página inicial.
    Só endereços `http://`/`https://` são aceitos (conferido no servidor).
  - 🔗 **Página de links de cada pessoa** (`/u/apelido`): página pública
    própria com inicial do nome, bio, **botões grandes** das redes e de
    **links livres com título** que a pessoa adiciona (até 20), **tema**
    nas cores dos elementos (❤️‍🔥 coração, 🌊 água, 🌍 terra, ☀️ fogo) e
    botão **Compartilhar no WhatsApp** com o endereço da página. O dono
    também tem a dele (botão **🔗 Minha página** no topo). Edita tudo em
    **Meu perfil** (bio, redes, tema e links).
  - 🏆 **Ranking do dia/semana**: ideias e contribuições ordenadas pelos
    votos recebidos **hoje**, **nesta semana** ou no **total**, com selo de
    posição (**1º, 2º, 3º** em destaque) e contador de votos em evidência.
    A mais votada **hoje** vira o **🏆 Lançamento do dia** em destaque na
    página inicial. Ideias têm **comentários curtos** da comunidade
    (até 280 caracteres; apaga quem comentou ou o dono).
  - 🎨 **Cada um personaliza sua área**: em **Meu perfil**, além de bio,
    redes, tema e links, a pessoa escolhe **o que aparece** na página dela
    (projetos, redes, links, ideias, contribuições — mostrar/esconder) e
    **o que vem primeiro**.
  - 📦 **Meus projetos**: cada membro cria os **próprios projetos** (ícone,
    título, descrição, link; até 20), que aparecem como **caixinhas na
    página `/u/apelido`** dele. Com o botão **Pedir pra home**, o projeto
    entra *aguardando aprovação*; aprovado pelo dono no painel, aparece
    também na área **Projetos da comunidade** da página inicial.
  - 🤲 **Contribua**: membro compartilha **código, vídeo ou texto** explicando
    (título + explicação, e opcionalmente link ou arquivo pequeno — mesmos
    limites da conversa). Entra *aguardando aprovação*; aprovada pelo dono,
    fica **pública com votação** e o nome de quem contribuiu.
- **Redes sociais bem visíveis + compartilhar orgânico**: área **🌐 Redes
  sociais** em destaque na home (redes do dono + botões de compartilhar) e
  um **cantinho discreto de compartilhar** fixo no canto da tela (WhatsApp,
  Facebook, X e copiar link), na home e na página de cada pessoa — sem
  poluir a tela, para a rede crescer de forma orgânica no início.
- Botão **Compartilhar no WhatsApp** com mensagem pronta + link do site, e
  **prévia amigável** (título, descrição e imagem) ao colar o link no
  WhatsApp ou em redes sociais.
- **Instalar no celular (PWA)**: botão **📲 Instalar no celular** — o Hub vira
  aplicativo na tela inicial (ícone próprio, tela cheia, sem barra do
  navegador). Se o navegador não oferecer a instalação, o botão mostra a
  instrução curta: iPhone = Compartilhar → “Adicionar à Tela de Início”;
  Android = menu ⋮ → “Instalar aplicativo”.
- **Funciona sem internet no que já foi visto**: depois da primeira visita,
  a casca do site e as caixinhas ficam **salvas no celular** e abrem mesmo
  offline, com aviso simples na tela. **Entrar na conta e dados novos
  precisam de internet** — login, painel e sugestões nunca ficam guardados
  no aparelho. Página nunca visitada sem internet mostra o aviso offline.

## Painel do dono (administrativo)

Só você entra, com seu login único. Num lugar só você:

- **Vê quem entrou**: últimos acessos (cadastro/login com data e hora),
  último acesso e número de entradas de cada membro, e quem **nunca entrou**.
- **Controla permissões por usuário**: ativar/desativar **acessar caixinhas**,
  **sugerir projeto** e **social** (ideias, amigos, conversa, redes do perfil e Contribua; vem ligado), e definir **janelas de acesso** — a partir de/até
  uma data e hora, e/ou horário liberado do dia (ex.: das 8h às 22h,
  horário de Belém). Campo vazio = sem limite.
- **Gerencia tudo**: membros (remover), caixinhas (adicionar/editar/remover
  e ordem), sugestões (aprovar/rejeitar; aprovada vira caixinha) e
  **contribuições** da comunidade (aprovar/rejeitar/apagar) e **projetos
  dos membros na home** (aprovar/não aprovar/tirar da home).

## Caixinhas que já nascem dentro

Comunidade do Grupo (link no ar), SAM — Sua Área de Mídia, Jogos SAM,
Concurso (em breve), SAM Vídeos & Histórias (em breve), Negócio próprio
(online) (em breve) e Quebra-cabeça (em breve). Projeto sem link confirmado
aparece como **em breve**, sem link inventado. Você edita tudo na Área do dono.

## Como funciona por dentro (resumo)

| Peça | O que é | Custo |
|---|---|---|
| **Next.js** | O site em si (telas + servidor) | Grátis |
| **Vercel** | Onde o site fica hospedado | Grátis (plano Hobby) |
| **Neon (Postgres)** | Banco: usuários, caixinhas, sugestões, ideias/votos, amigos, mensagens, logs e permissões | Grátis |
| **Vercel Blob** (opcional) | Arquivos de até 5 MB nas conversas e contribuições; sem ele, até 2 MB no banco | Grátis |

Senha nunca em texto puro (hash bcrypt), sessão protegida de 30 dias, e as
regras (só dono entra no painel, permissões de cada membro) são conferidas no servidor.
As tabelas e as caixinhas iniciais são criadas **sozinhas** na primeira visita.

---

# Passo a passo para colocar no ar

Mesmo procedimento do fórum Comunidade do Grupo. Reserve uns 15 minutos.

## Etapa 1 — Subir o código no GitHub

1. Entre em [github.com](https://github.com) → **+** → **New repository**.
2. Nome: `sam-hub`. **Public** ou **Private**, tanto faz. **Create repository**.
3. Na página do repositório vazio, **uploading an existing file**.
4. Arraste todos os arquivos e pastas de `sam-hub-vercel` — **menos**
   `node_modules` e `.next`, se existirem.
5. **Commit changes** e espere terminar.

## Etapa 2 — Importar na Vercel

1. Entre em [vercel.com](https://vercel.com) (login com GitHub).
2. **Add New...** → **Project** → encontre `sam-hub` → **Import**.
3. Não toque nas configurações de build: a Vercel reconhece o Next.js sozinha.
4. Antes do Deploy, faça as Etapas 3 e 4 (se já publicou, depois é só **Redeploy**).

## Etapa 3 — Criar o banco de dados (Neon Postgres)

Dentro do projeto, aba **Storage** → **Create Database** → **Neon** →
**Continue** → nome ex.: `sam-hub-db`, plano **Free**, **conecte ao projeto**.
A variável `DATABASE_URL` entra sozinha.

**Opcional — arquivos maiores na conversa:** ainda em **Storage**, crie um
**Blob** (plano gratuito) e conecte ao projeto: a variável
`BLOB_READ_WRITE_TOKEN` entra sozinha e foto/áudio/arquivo na conversa vai
até **5 MB**. Sem o Blob, funciona igual, mas o limite é **2 MB** (guardado
no banco).

## Etapa 4 — Variáveis de ambiente

**Settings** → **Environment Variables**:

| Nome | O que colocar | Exemplo |
|---|---|---|
| `AUTH_SECRET` | Frase secreta longa inventada (mín. 32 caracteres). Não compartilhe. | `sam-hub-segredo-do-marcelo-2026` |
| `ADMIN_NICKNAME` | Seu apelido de dono, minúsculas, sem espaços. | `marcelo` |
| `NEXT_PUBLIC_SITE_URL` | (Opcional) Endereço público do site, para a prévia ao compartilhar. | `https://sam-hub.vercel.app` |

> Não há variável de pagamento: o Hub é 100% gratuito. Se `TRIAL_DAYS` ou
> `NEXT_PUBLIC_MERCADO_PAGO_URL` já existirem na Vercel de uma versão
> anterior, pode apagar — elas não têm mais efeito nenhum.

## Etapa 5 — Publicar

**Deploy** (ou **Deployments** → ⋯ → **Redeploy**). Em 1–2 minutos sai o
endereço, algo como `sam-hub.vercel.app`. Esse é o link para compartilhar! 🎉

## Etapa 6 — Virar o dono

1. Abra o site → **Criar conta grátis** com o apelido exato do `ADMIN_NICKNAME`
   (ex.: `marcelo`) e uma senha nova só do Hub.
2. Você entra como **dono** 👑: aparece o botão **Painel do dono** (ou abra
   `/painel`) para ver acessos, controlar permissões, gerenciar membros,
   caixinhas e sugestões.
3. Compartilhe pelo botão do WhatsApp e cole no grupo.

## Perguntas rápidas

**Quanto custa?** Nada no plano gratuito (Vercel Hobby + Neon Free).
**Esqueci a senha?** Não há recuperação automática (sem e-mail). Membro que
esquecer: o dono remove o perfil no Painel do dono e ele se cadastra de novo.
Guarde sua senha de dono no cofre seguro.
**Como adiciono um projeto novo?** Painel do dono → Caixinhas → preencher. Ou
aprove uma sugestão de membro, que vira caixa sozinha.
**Mudei o código no GitHub, e agora?** A Vercel publica a nova versão sozinha.

## Para quem for mexer no código

```bash
npm install
cp .env.example .env.local   # DATABASE_URL, AUTH_SECRET, ADMIN_NICKNAME
npm run dev                  # http://localhost:3000
```

Estrutura: `app/page.js` (telas + painel + lançamento do dia), `app/u/[nickname]/` (página pública de links), `app/social.js` (ideias, ranking, comentários, amigos,
perfil personalizável, meus projetos e conversa), `app/share-corner.js`
(cantinho de compartilhar), `app/painel/` (rota isolada do dono),
`app/api/` (auth, boxes, suggestions, members, admin, ideas, idea-comments,
contributions, ranking, links, projects, friends, profile, messages, messages/file, blob-upload), `lib/social.js` (permissão
social + limites de arquivo),
`app/opengraph-image.js` (imagem da prévia de compartilhamento),
`lib/db.js` (banco + caixinhas iniciais), `lib/auth.js` (sessão e permissões).
PWA/offline: `public/manifest.webmanifest` + `public/icons/` (ícones),
`public/sw.js` (service worker: casca + caixinhas já vistas; nunca guarda
login/painel), `public/offline.html` (aviso sem internet) e `app/pwa.js`
(botão instalar + aviso offline). Ao mudar o offline, suba a `VERSION` no
`sw.js` para os celulares pegarem a versão nova.
