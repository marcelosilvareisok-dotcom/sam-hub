import { Pool } from 'pg';

let pool;
let schemaReady;

export function getPool() {
  if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL não configurada. Veja o README.md.');
  if (!pool) {
    pool = new Pool({
      connectionString: process.env.DATABASE_URL,
      ssl: /localhost|127\.0\.0\.1/.test(process.env.DATABASE_URL) ? false : { rejectUnauthorized: false },
      max: 3,
    });
  }
  return pool;
}

const SEED_BOXES = [
  ['💬', 'Comunidade do Grupo', 'O fórum do grupo IA em foco. Prompt, skill e projeto guardados, sem se perder no meio das mensagens.', 'Comunidade', 'https://comunidade-do-grupo.vercel.app', 'gratis', 'agua', 1],
  ['🎬', 'SAM — Sua Área de Mídia', 'Indicação pra assistir do jeito certo, pelo teu clima, sem pagar nada.', 'Mídia', '/sam-midia', 'gratis', 'fogo', 2],
  ['🎮', 'Jogos SAM', 'Escolhe teu elemento, treina e encara o chefão.', 'Jogos', '/jogos-sam', 'gratis', 'terra', 3],
  ['📚', 'Concurso', 'Material da Guarda de Marabá e do ICAP, com mapa e questão por assunto.', 'Estudos', '', 'em-breve', 'ar', 4],
  ['🔥', 'SAM Vídeos & Histórias', 'A série animada do Sam e os quatro elementos.', 'Vídeos', '', 'em-breve', 'fogo', 5],
  ['🎵', 'Negócio próprio (online)', 'Ideias pra ganhar um dinheiro na internet, um passo de cada vez. Começando pelo Tocaí, meu reprodutor de músicas em site próprio: tuas músicas do aparelho, favoritos e toques.', 'Negócio', 'https://tocai-mocha.vercel.app', 'gratis', 'terra', 6],
  ['🧩', 'Quebra-cabeça', 'Pra descansar a cabeça um pouco. Ainda estou montando.', 'Diversão', '', 'em-breve', 'agua', 7],
  ['🎬', 'Diversão — Cinema', 'Filme e canal que a comunidade indica pra assistir do jeito certo.', 'Diversão', '/#cinema', 'gratis', 'fogo', 8],
  ['📚', 'Aprender', 'Curso, aula e dica gratuita pra aprender mais: concurso, trabalho, computador, inglês e programação.', 'Estudos', '/#aprender', 'gratis', 'ar', 9],
];

export async function ensureSchema() {
  if (!schemaReady) {
    schemaReady = (async () => {
      const db = getPool();
      await db.query(`
        CREATE TABLE IF NOT EXISTS users (
          id SERIAL PRIMARY KEY,
          nickname TEXT NOT NULL UNIQUE,
          display_name TEXT NOT NULL,
          password_hash TEXT NOT NULL,
          bio TEXT NOT NULL DEFAULT '',
          is_admin BOOLEAN NOT NULL DEFAULT FALSE,
          created_at TIMESTAMPTZ NOT NULL DEFAULT now()
        );
        CREATE TABLE IF NOT EXISTS boxes (
          id SERIAL PRIMARY KEY,
          icon TEXT NOT NULL DEFAULT '📦',
          title TEXT NOT NULL,
          description TEXT NOT NULL DEFAULT '',
          category TEXT NOT NULL DEFAULT 'Geral',
          url TEXT NOT NULL DEFAULT '',
          badge TEXT NOT NULL DEFAULT 'gratis',
          element TEXT NOT NULL DEFAULT 'coracao',
          sort_order INTEGER NOT NULL DEFAULT 100,
          created_at TIMESTAMPTZ NOT NULL DEFAULT now()
        );
        CREATE TABLE IF NOT EXISTS access_logs (
          id SERIAL PRIMARY KEY,
          user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
          event TEXT NOT NULL,
          created_at TIMESTAMPTZ NOT NULL DEFAULT now()
        );
        CREATE TABLE IF NOT EXISTS suggestions (
          id SERIAL PRIMARY KEY,
          author_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
          title TEXT NOT NULL,
          description TEXT NOT NULL DEFAULT '',
          url TEXT NOT NULL DEFAULT '',
          category TEXT NOT NULL DEFAULT 'Geral',
          status TEXT NOT NULL DEFAULT 'pendente',
          created_at TIMESTAMPTZ NOT NULL DEFAULT now()
        );
      `);
      // Migrações simples (bancos já criados): logs/permissões do painel do dono.
      await db.query(`
        ALTER TABLE users ADD COLUMN IF NOT EXISTS last_login_at TIMESTAMPTZ;
        ALTER TABLE users ADD COLUMN IF NOT EXISTS login_count INTEGER NOT NULL DEFAULT 0;
        ALTER TABLE users ADD COLUMN IF NOT EXISTS can_suggest BOOLEAN NOT NULL DEFAULT TRUE;
        ALTER TABLE users ADD COLUMN IF NOT EXISTS can_access_boxes BOOLEAN NOT NULL DEFAULT TRUE;
        ALTER TABLE users ADD COLUMN IF NOT EXISTS access_start TIMESTAMPTZ;
        ALTER TABLE users ADD COLUMN IF NOT EXISTS access_end TIMESTAMPTZ;
        ALTER TABLE users ADD COLUMN IF NOT EXISTS allowed_hours_start INTEGER;
        ALTER TABLE users ADD COLUMN IF NOT EXISTS allowed_hours_end INTEGER;
        CREATE INDEX IF NOT EXISTS access_logs_user_idx ON access_logs (user_id, created_at DESC);
        UPDATE boxes SET badge = 'gratis' WHERE badge = 'teste';
      `);
      // Rede social: ideias com votação, amigos e conversa 1 a 1 com arquivos.
      await db.query(`
        ALTER TABLE users ADD COLUMN IF NOT EXISTS can_social BOOLEAN NOT NULL DEFAULT TRUE;
        CREATE TABLE IF NOT EXISTS ideas (
          id SERIAL PRIMARY KEY,
          author_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
          title TEXT NOT NULL,
          description TEXT NOT NULL DEFAULT '',
          box_id INTEGER REFERENCES boxes(id) ON DELETE SET NULL,
          created_at TIMESTAMPTZ NOT NULL DEFAULT now()
        );
        CREATE TABLE IF NOT EXISTS idea_votes (
          idea_id INTEGER NOT NULL REFERENCES ideas(id) ON DELETE CASCADE,
          user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
          created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
          PRIMARY KEY (idea_id, user_id)
        );
        CREATE TABLE IF NOT EXISTS friendships (
          id SERIAL PRIMARY KEY,
          requester_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
          addressee_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
          status TEXT NOT NULL DEFAULT 'pendente',
          created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
          UNIQUE (requester_id, addressee_id),
          CHECK (requester_id <> addressee_id)
        );
        CREATE TABLE IF NOT EXISTS messages (
          id SERIAL PRIMARY KEY,
          sender_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
          receiver_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
          body TEXT NOT NULL DEFAULT '',
          file_name TEXT,
          file_type TEXT,
          file_size INTEGER,
          file_data BYTEA,
          file_url TEXT,
          read_at TIMESTAMPTZ,
          created_at TIMESTAMPTZ NOT NULL DEFAULT now()
        );
        CREATE INDEX IF NOT EXISTS messages_pair_idx ON messages (sender_id, receiver_id, created_at);
        CREATE INDEX IF NOT EXISTS messages_unread_idx ON messages (receiver_id, read_at);
      `);
      // Redes de cada pessoa + área Contribua (código/vídeo/texto da comunidade).
      await db.query(`
        ALTER TABLE users ADD COLUMN IF NOT EXISTS link_whatsapp TEXT NOT NULL DEFAULT '';
        ALTER TABLE users ADD COLUMN IF NOT EXISTS link_instagram TEXT NOT NULL DEFAULT '';
        ALTER TABLE users ADD COLUMN IF NOT EXISTS link_facebook TEXT NOT NULL DEFAULT '';
        ALTER TABLE users ADD COLUMN IF NOT EXISTS link_tiktok TEXT NOT NULL DEFAULT '';
        ALTER TABLE users ADD COLUMN IF NOT EXISTS link_youtube TEXT NOT NULL DEFAULT '';
        ALTER TABLE users ADD COLUMN IF NOT EXISTS link_site TEXT NOT NULL DEFAULT '';
        CREATE TABLE IF NOT EXISTS contributions (
          id SERIAL PRIMARY KEY,
          author_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
          title TEXT NOT NULL,
          description TEXT NOT NULL DEFAULT '',
          url TEXT NOT NULL DEFAULT '',
          status TEXT NOT NULL DEFAULT 'pendente',
          file_name TEXT,
          file_type TEXT,
          file_size INTEGER,
          file_data BYTEA,
          file_url TEXT,
          created_at TIMESTAMPTZ NOT NULL DEFAULT now()
        );
        CREATE TABLE IF NOT EXISTS contribution_votes (
          contribution_id INTEGER NOT NULL REFERENCES contributions(id) ON DELETE CASCADE,
          user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
          created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
          PRIMARY KEY (contribution_id, user_id)
        );
        CREATE INDEX IF NOT EXISTS contributions_status_idx ON contributions (status, created_at DESC);
      `);
      // Página de links de cada pessoa + comentários nas ideias.
      // (Inspiração de função; a essência e o visual do HUB continuam os mesmos.)
      await db.query(`
        ALTER TABLE users ADD COLUMN IF NOT EXISTS page_theme TEXT NOT NULL DEFAULT 'coracao';
        CREATE TABLE IF NOT EXISTS user_links (
          id SERIAL PRIMARY KEY,
          user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
          title TEXT NOT NULL,
          url TEXT NOT NULL,
          sort_order INTEGER NOT NULL DEFAULT 100,
          created_at TIMESTAMPTZ NOT NULL DEFAULT now()
        );
        CREATE INDEX IF NOT EXISTS user_links_user_idx ON user_links (user_id, sort_order, id);
        CREATE TABLE IF NOT EXISTS idea_comments (
          id SERIAL PRIMARY KEY,
          idea_id INTEGER NOT NULL REFERENCES ideas(id) ON DELETE CASCADE,
          author_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
          body TEXT NOT NULL,
          created_at TIMESTAMPTZ NOT NULL DEFAULT now()
        );
        CREATE INDEX IF NOT EXISTS idea_comments_idea_idx ON idea_comments (idea_id, created_at);
        CREATE INDEX IF NOT EXISTS idea_votes_time_idx ON idea_votes (created_at);
        CREATE INDEX IF NOT EXISTS contribution_votes_time_idx ON contribution_votes (created_at);
      `);
      // Boas-vindas, personalização da página e projetos de cada membro.
      await db.query(`
        ALTER TABLE users ADD COLUMN IF NOT EXISTS welcome_seen BOOLEAN NOT NULL DEFAULT FALSE;
        ALTER TABLE users ADD COLUMN IF NOT EXISTS show_networks BOOLEAN NOT NULL DEFAULT TRUE;
        ALTER TABLE users ADD COLUMN IF NOT EXISTS show_links BOOLEAN NOT NULL DEFAULT TRUE;
        ALTER TABLE users ADD COLUMN IF NOT EXISTS show_projects BOOLEAN NOT NULL DEFAULT TRUE;
        ALTER TABLE users ADD COLUMN IF NOT EXISTS show_ideas BOOLEAN NOT NULL DEFAULT TRUE;
        ALTER TABLE users ADD COLUMN IF NOT EXISTS show_contributions BOOLEAN NOT NULL DEFAULT TRUE;
        ALTER TABLE users ADD COLUMN IF NOT EXISTS page_order TEXT NOT NULL DEFAULT 'projetos,redes,links,ideias,contribuicoes';
        CREATE TABLE IF NOT EXISTS user_projects (
          id SERIAL PRIMARY KEY,
          author_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
          icon TEXT NOT NULL DEFAULT '📦',
          title TEXT NOT NULL,
          description TEXT NOT NULL DEFAULT '',
          url TEXT NOT NULL DEFAULT '',
          home_status TEXT NOT NULL DEFAULT 'nenhum',
          created_at TIMESTAMPTZ NOT NULL DEFAULT now()
        );
        CREATE INDEX IF NOT EXISTS user_projects_author_idx ON user_projects (author_id, created_at DESC);
        CREATE INDEX IF NOT EXISTS user_projects_home_idx ON user_projects (home_status, created_at DESC);
      `);
      // Termos de Uso e Privacidade: aceite registrado na conta (data + versão).
      await db.query(`
        ALTER TABLE users ADD COLUMN IF NOT EXISTS terms_accepted_at TIMESTAMPTZ;
        ALTER TABLE users ADD COLUMN IF NOT EXISTS terms_version TEXT NOT NULL DEFAULT '';
      `);
      // E-mail opcional (só para recuperar a senha; nunca público) +
      // códigos de recuperação de uso único, guardados só com hash.
      await db.query(`
        ALTER TABLE users ADD COLUMN IF NOT EXISTS email TEXT;
        ALTER TABLE users ADD COLUMN IF NOT EXISTS phone TEXT NOT NULL DEFAULT '';
        CREATE UNIQUE INDEX IF NOT EXISTS users_email_unique_idx
          ON users (lower(email)) WHERE email IS NOT NULL AND email <> '';
        CREATE TABLE IF NOT EXISTS password_resets (
          id SERIAL PRIMARY KEY,
          user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
          token_hash TEXT NOT NULL UNIQUE,
          expires_at TIMESTAMPTZ NOT NULL,
          used_at TIMESTAMPTZ,
          created_at TIMESTAMPTZ NOT NULL DEFAULT now()
        );
        CREATE INDEX IF NOT EXISTS password_resets_user_idx
          ON password_resets (user_id, created_at DESC);
      `);
      // "Entrar com Google": identificador da conta Google ligada à conta
      // do HUB (único). Quem entra pelo Google não precisa de senha.
      await db.query(`
        ALTER TABLE users ADD COLUMN IF NOT EXISTS google_sub TEXT;
        CREATE UNIQUE INDEX IF NOT EXISTS users_google_sub_unique_idx
          ON users (google_sub) WHERE google_sub IS NOT NULL;
      `);
      // Comemoração de boas-vindas de conta nova: contas que já existiam
      // nascem marcadas (TRUE, sem comemoração atrasada); conta nova entra
      // com FALSE no cadastro e vira TRUE quando a comemoração aparece.
      await db.query(`
        ALTER TABLE users ADD COLUMN IF NOT EXISTS celebration_seen BOOLEAN NOT NULL DEFAULT TRUE;
      `);
      // IA gratuita: usos por pessoa por dia (limite configurável).
      // Visitante sem login também pode perguntar ao assistente: o limite dele
      // é por rede/IP guardado só como hash (nunca o IP em texto puro).
      await db.query(`
        CREATE TABLE IF NOT EXISTS ai_usage (
          user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
          day DATE NOT NULL,
          uses INTEGER NOT NULL DEFAULT 0,
          PRIMARY KEY (user_id, day)
        );
        CREATE TABLE IF NOT EXISTS ai_guest_usage (
          visitor_hash TEXT NOT NULL,
          day DATE NOT NULL,
          uses INTEGER NOT NULL DEFAULT 0,
          updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
          PRIMARY KEY (visitor_hash, day)
        );
        CREATE INDEX IF NOT EXISTS ai_guest_usage_day_idx ON ai_guest_usage (day);
      `);
      // Diversão — Cinema: indicações legais da comunidade (o HUB não hospeda filmes).
      await db.query(`
        CREATE TABLE IF NOT EXISTS musics (
          id SERIAL PRIMARY KEY,
          owner_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
          title TEXT NOT NULL,
          url TEXT NOT NULL,
          file_type TEXT NOT NULL DEFAULT '',
          file_size INTEGER NOT NULL DEFAULT 0,
          created_at TIMESTAMPTZ NOT NULL DEFAULT now()
        );
        CREATE TABLE IF NOT EXISTS cinema_picks (
          id SERIAL PRIMARY KEY,
          author_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
          title TEXT NOT NULL,
          description TEXT NOT NULL DEFAULT '',
          url TEXT NOT NULL,
          status TEXT NOT NULL DEFAULT 'pendente',
          created_at TIMESTAMPTZ NOT NULL DEFAULT now()
        );
        CREATE TABLE IF NOT EXISTS cinema_votes (
          cinema_id INTEGER NOT NULL REFERENCES cinema_picks(id) ON DELETE CASCADE,
          user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
          created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
          PRIMARY KEY (cinema_id, user_id)
        );
        CREATE INDEX IF NOT EXISTS cinema_picks_status_idx ON cinema_picks (status, created_at DESC);
      `);
      // Primeira indicação, do dono: canal de filmes completos grátis no YouTube.
      // author_id vazio = indicação do dono (a conta dele pode nem existir ainda).
      await db.query(
        `INSERT INTO cinema_picks (author_id, title, description, url, status)
         SELECT NULL, 'FilmPlus Action', 'filmes completos grátis no YouTube',
                'https://youtube.com/@filmplusaction', 'aprovada'
         WHERE NOT EXISTS (SELECT 1 FROM cinema_picks WHERE url = 'https://youtube.com/@filmplusaction')`,
      );
      // Caixinha do cinema também em bancos já criados (uma vez só).
      await db.query(
        `INSERT INTO boxes (icon,title,description,category,url,badge,element,sort_order)
         SELECT '🎬','Diversão — Cinema',
                'Filme e canal que a comunidade indica pra assistir do jeito certo.',
                'Diversão','/#cinema','gratis','fogo',8
         WHERE NOT EXISTS (SELECT 1 FROM boxes WHERE title = 'Diversão — Cinema')`,
      );
      // Caixinha Aprender também em bancos já criados (uma vez só).
      await db.query(
        `INSERT INTO boxes (icon,title,description,category,url,badge,element,sort_order)
         SELECT '📚','Aprender',
                'Curso, aula e dica gratuita pra aprender mais: concurso, trabalho, computador, inglês e programação.',
                'Estudos','/#aprender','gratis','ar',9
         WHERE NOT EXISTS (SELECT 1 FROM boxes WHERE title = 'Aprender')`,
      );
      // Jogos SAM agora mora no HUB (Vercel): caixinha aponta pra página
      // própria /jogos-sam, sem passar pelo Muse.
      await db.query(
        `UPDATE boxes SET url = '/jogos-sam'
          WHERE title = 'Jogos SAM' AND url LIKE 'https://muse.ai/%'`,
      );
      // SAM — Sua Área de Mídia agora mora no HUB (Vercel): caixinha
      // aponta pra página própria /sam-midia, sem passar pelo Muse.
      // Só a parte pública; os links pessoais do dono nunca vão pra lá.
      await db.query(
        `UPDATE boxes SET url = '/sam-midia'
          WHERE title = 'SAM — Sua Área de Mídia' AND url LIKE 'https://muse.ai/%'`,
      );
      // Tocaí no ar separado (2027-01-01): site próprio na Vercel,
      // nunca em cima do HUB. A caixinha Negócio próprio só aponta
      // o link pra lá.
      await db.query(
        `UPDATE boxes SET url = 'https://tocai-mocha.vercel.app', badge = 'gratis',
                icon = '🎵',
                description = 'Ideias pra ganhar um dinheiro na internet, um passo de cada vez. Começando pelo Tocaí, meu reprodutor de músicas em site próprio: tuas músicas do aparelho, favoritos e toques.'
          WHERE title = 'Negócio próprio (online)'
            AND (url = '' OR url = '/tocai' OR url = 'https://tocai-mocha.vercel.app')`,
      );
      // Textos das caixinhas na voz do dono: atualiza só onde a descrição
      // ainda é a original do seed (edição feita no painel não é tocada).
      for (const [, title, description] of SEED_BOXES) {
        await db.query(
          `UPDATE boxes SET description = $1 WHERE title = $2 AND description IN (
             'O fórum do IA em foco: prompts, skills em ZIP, ideias e projetos, sem nada se perder nas mensagens.',
             'Sua locadora pessoal: filmes e séries salvos, recomendação pelo humor e seus vídeos.',
             'Filme e série que você salvou, com dica pelo teu humor e teus vídeos.',
             'Sam e os Quatro Elementos: escolha seu elemento, treine e enfrente o chefão.',
             'Guarda Municipal de Marabá e ICAP: material, mapas visuais e questões por assunto.',
             'A série animada do Sam, os quatro elementos e as batalhas épicas.',
             'Projetos para gerar renda na internet, um passo de cada vez.',
             'Um cantinho para relaxar a mente. Em construção.',
             'Indicações da comunidade de onde assistir filmes e canais de forma legal e grátis.'
           )`,
          [description, title],
        );
      }
      const { rows } = await db.query('SELECT COUNT(*)::int AS n FROM boxes');
      if (rows[0].n === 0) {
        for (const b of SEED_BOXES) {
          await db.query(
            'INSERT INTO boxes (icon,title,description,category,url,badge,element,sort_order) VALUES ($1,$2,$3,$4,$5,$6,$7,$8)',
            b,
          );
        }
      }
    })();
  }
  return schemaReady;
}

export async function query(text, params) {
  await ensureSchema();
  return getPool().query(text, params);
}
