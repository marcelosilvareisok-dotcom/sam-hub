# SAM Hub — criado por Marcelo da Silva Reis

O **site mestre** dos projetos do Marcelo: cada projeto entra como uma
**caixinha** (quadrado) com ícone, título, descrição e selo. Nenhum projeto
fica solto nem se perde — tudo mora aqui dentro, com aparência elegante e as
cores dos quatro elementos do SAM (🌍 terra, ☀️ fogo, ☄️ ar, 🌊 água, ❤️‍🔥 coração).

## Como funciona para quem visita

- **Entrar grátis para ver**: qualquer pessoa abre o site e vê todas as caixinhas, sem conta.
- **Para usar**: cria **usuário e senha** (sem e-mail) e ganha um **período de
  teste grátis generoso** (padrão: **30 dias**, configurável).
- **Depois do teste**: a parte de pagamento é só **alicerce** por enquanto.
  Enquanto o Marcelo não mandar o link do Mercado Pago e decidir monetizar,
  **o usuário não vê tela de pagamento nenhuma** — nada de cobrar nem mostrar preço.
- **O dono** (você) usa livre para sempre.
- **Quem sabe criar** pode **sugerir um projeto**; ele fica *aguardando
  aprovação* e, quando você aprova, vira uma caixinha.
- Botão **Compartilhar no WhatsApp** com mensagem pronta + link do site.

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
| **Neon (Postgres)** | Banco: usuários, caixinhas e sugestões | Grátis |

Senha nunca em texto puro (hash bcrypt), sessão protegida de 30 dias, e as
regras (só dono edita caixa, só membro sugere) são conferidas no servidor.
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
A variável `DATABASE_URL` entra sozinha. (Aqui não precisa de Blob: não há
upload de arquivo no Hub.)

## Etapa 4 — Variáveis de ambiente

**Settings** → **Environment Variables**:

| Nome | O que colocar | Exemplo |
|---|---|---|
| `AUTH_SECRET` | Frase secreta longa inventada (mín. 32 caracteres). Não compartilhe. | `sam-hub-segredo-do-marcelo-2026` |
| `ADMIN_NICKNAME` | Seu apelido de dono, minúsculas, sem espaços. | `marcelo` |
| `TRIAL_DAYS` | Dias de teste grátis para membros novos. | `30` |
| `NEXT_PUBLIC_MERCADO_PAGO_URL` | Link de assinatura do Mercado Pago, **só quando você decidir monetizar**. Não crie por enquanto: sem essa variável, ninguém vê tela de pagamento. | `https://mpago.li/...` |

## Etapa 5 — Publicar

**Deploy** (ou **Deployments** → ⋯ → **Redeploy**). Em 1–2 minutos sai o
endereço, algo como `sam-hub.vercel.app`. Esse é o link para compartilhar! 🎉

## Etapa 6 — Virar o dono

1. Abra o site → **Criar conta grátis** com o apelido exato do `ADMIN_NICKNAME`
   (ex.: `marcelo`) e uma senha nova só do Hub.
2. Você entra como **dono** 👑: aparece a **Área do dono** para adicionar,
   editar e remover caixinhas (ordem pelo número), aprovar sugestões e ver membros.
3. Compartilhe pelo botão do WhatsApp e cole no grupo.

## Como ligar a monetização depois (estratégico)

1. Quando o Hub tiver gente dentro e você decidir cobrar, crie um **link de
   assinatura/pagamento no Mercado Pago**.
2. Na Vercel, adicione `NEXT_PUBLIC_MERCADO_PAGO_URL` com esse link e faça **Redeploy**.
3. Pronto: quem acabar o teste grátis vê o botão de assinar. Quem ainda está
   no teste continua grátis até o fim do período. Você, dono, nunca paga.
4. Quer teste mais curto/longo? Mude `TRIAL_DAYS` e faça Redeploy.

> Observação honesta: nesta primeira versão, a assinatura é pelo link do
> Mercado Pago e a liberação após o pagamento é manual (você confere e, se
> precisar, a gente liga a confirmação automática depois). Os links dos
> projetos também podem ser abertos por quem já os conhece — o Hub organiza
> e apresenta; o controle fino de acesso de cada projeto fica para a próxima fase.

## Perguntas rápidas

**Quanto custa?** Nada no plano gratuito (Vercel Hobby + Neon Free).
**Esqueci a senha?** Não há recuperação automática (sem e-mail). Membro que
esquecer: o dono remove o perfil na Área do dono e ele se cadastra de novo.
Guarde sua senha de dono no cofre seguro.
**Como adiciono um projeto novo?** Área do dono → preencher a caixinha. Ou
aprove uma sugestão de membro, que vira caixa sozinha.
**Mudei o código no GitHub, e agora?** A Vercel publica a nova versão sozinha.

## Para quem for mexer no código

```bash
npm install
cp .env.example .env.local   # DATABASE_URL, AUTH_SECRET, ADMIN_NICKNAME, TRIAL_DAYS
npm run dev                  # http://localhost:3000
```

Estrutura: `app/page.js` (telas), `app/api/` (auth, boxes, suggestions,
members), `lib/db.js` (banco + caixinhas iniciais), `lib/auth.js` (sessão,
teste grátis e dono).
