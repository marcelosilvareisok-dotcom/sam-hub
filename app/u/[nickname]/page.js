import { notFound } from 'next/navigation';
import { query } from '@/lib/db';
import { linksFromRow, PAGE_THEMES, cleanPageTheme, sectionsFromRow } from '@/lib/social';
import ShareButton from './share-button';
import ShareCorner from '../../share-corner';
import OwnerContact from '../../owner-contact';

export const dynamic = 'force-dynamic';

// Página pública de cada pessoa: /u/apelido — redes, links, projetos,
// ideias e contribuições, na ordem e do jeito que a pessoa personalizou.
// (Essência e visual elegante do HUB de sempre.)
async function loadPerson(nickname) {
  const nick = decodeURIComponent(String(nickname || '')).trim().toLowerCase();
  if (!/^[a-z0-9_.-]{3,30}$/.test(nick)) return null;
  // Só colunas públicas: e-mail/telefone de recuperação e senha nunca saem daqui.
  const { rows } = await query(
    `SELECT id, nickname, display_name, bio, is_admin, page_theme, page_order,
            link_whatsapp, link_instagram, link_facebook, link_tiktok, link_youtube, link_site,
            show_networks, show_links, show_projects, show_ideas, show_contributions
     FROM users WHERE lower(nickname) = $1`, [nick],
  );
  const user = rows[0];
  if (!user) return null;
  const [custom, projects, ideas, contributions] = await Promise.all([
    query('SELECT id, title, url FROM user_links WHERE user_id = $1 ORDER BY sort_order ASC, id ASC', [user.id]),
    query('SELECT id, icon, title, description, url, home_status FROM user_projects WHERE author_id = $1 ORDER BY created_at DESC', [user.id]),
    query(
      `SELECT i.id, i.title, i.description, COUNT(v.user_id)::int AS votes
       FROM ideas i LEFT JOIN idea_votes v ON v.idea_id = i.id
       WHERE i.author_id = $1 GROUP BY i.id ORDER BY votes DESC, i.created_at ASC LIMIT 10`,
      [user.id],
    ),
    query(
      `SELECT id, title, description, url FROM contributions
       WHERE author_id = $1 AND status = 'aprovada' ORDER BY created_at DESC LIMIT 10`,
      [user.id],
    ),
  ]);
  return {
    user, customLinks: custom.rows, projects: projects.rows,
    ideas: ideas.rows, contributions: contributions.rows,
  };
}

export async function generateMetadata({ params }) {
  const { nickname } = await params;
  try {
    const data = await loadPerson(nickname);
    if (!data) return { title: 'HUB' };
    const title = `${data.user.display_name} (@${data.user.nickname}) — HUB`;
    const description = data.user.bio
      || 'Tudo num só lugar, pra todo mundo.';
    return {
      title, description,
      openGraph: { title, description, siteName: 'HUB', locale: 'pt_BR', type: 'profile' },
      twitter: { card: 'summary_large_image', title, description },
    };
  } catch {
    return { title: 'HUB' };
  }
}

export default async function LinkPage({ params }) {
  const { nickname } = await params;
  const data = await loadPerson(nickname).catch(() => null);
  if (!data) notFound();
  const { user, customLinks, projects, ideas, contributions } = data;
  const theme = PAGE_THEMES.find((t) => t.key === cleanPageTheme(user.page_theme)) || PAGE_THEMES[0];
  const networks = linksFromRow(user);
  const sections = sectionsFromRow(user);
  const initial = (user.display_name || user.nickname || '?').trim().charAt(0).toUpperCase();
  const firstName = (user.display_name || user.nickname).split(' ')[0];

  const blocks = {
    projetos: sections.projetos && projects.length > 0 && (
      <div className="link-page-section" key="projetos">
        <h2>Projetos de {firstName}</h2>
        <div className="link-page-projects">
          {projects.map((proj) => (
            <article className="link-page-project" key={proj.id}>
              <div className="icon">{proj.icon}</div>
              <h3>{proj.title}</h3>
              {proj.description && <p>{proj.description}</p>}
              {proj.home_status === 'aprovado' && <span className="pill aprovada">na página inicial do HUB</span>}
              {proj.url && (
                <a className="btn open" href={proj.url} target="_blank" rel="noreferrer">Abrir projeto →</a>
              )}
            </article>
          ))}
        </div>
      </div>
    ),
    redes: sections.redes && networks.length > 0 && (
      <div className="link-page-section" key="redes">
        <h2>Redes de {firstName}</h2>
        <div className="link-page-links" style={{ marginTop: 12 }}>
          {networks.map((l) => (
            <a key={l.key} className="link-page-btn" href={l.url} target="_blank" rel="noreferrer">
              {l.icon} {l.label} <span aria-hidden="true">→</span>
            </a>
          ))}
        </div>
      </div>
    ),
    links: sections.links && customLinks.length > 0 && (
      <div className="link-page-section" key="links">
        <h2>Links</h2>
        <div className="link-page-links" style={{ marginTop: 12 }}>
          {customLinks.map((l) => (
            <a key={l.id} className="link-page-btn" href={l.url} target="_blank" rel="noreferrer">
              {l.title} <span aria-hidden="true">→</span>
            </a>
          ))}
        </div>
      </div>
    ),
    ideias: sections.ideias && ideas.length > 0 && (
      <div className="link-page-section" key="ideias">
        <h2>Ideias de {firstName}</h2>
        {ideas.map((i) => (
          <div className="item" key={i.id}>
            <div className="grow"><b>{i.title}</b> <span className="pill">{i.votes} voto(s)</span>
              {i.description && <small>{i.description}</small>}</div>
          </div>
        ))}
      </div>
    ),
    contribuicoes: sections.contribuicoes && contributions.length > 0 && (
      <div className="link-page-section" key="contribuicoes">
        <h2>Contribuições de {firstName}</h2>
        {contributions.map((c) => (
          <div className="item" key={c.id}>
            <div className="grow"><b>{c.title}</b>
              {c.description && <small>{c.description}</small>}</div>
            {c.url && <a className="btn small gold" href={c.url} target="_blank" rel="noreferrer">Abrir →</a>}
          </div>
        ))}
      </div>
    ),
  };
  const visible = sections.order.map((k) => blocks[k]).filter(Boolean);

  return (
    <main className="wrap link-page" style={{ '--accent': theme.color }}>
      <div className="link-page-card">
        <div className="link-page-avatar" aria-hidden="true">{initial}</div>
        <h1>{user.display_name}</h1>
        <p className="link-page-nick">@{user.nickname}{user.is_admin ? ' · dono do HUB' : ''}</p>
        {user.bio && <p className="link-page-bio">{user.bio}</p>}

        {user.is_admin && <OwnerContact variant="page" />}

        {visible.length > 0 ? visible : (
          <p className="sub" style={{ textAlign: 'center', marginTop: 22 }}>
            Ainda montando esta área. Volta daqui a uns dias.
          </p>
        )}

        <ShareButton displayName={user.display_name} nickname={user.nickname} />
        <a className="link-page-home" href="/">← Conhecer o HUB: tudo num só lugar, pra todo mundo</a>
      </div>
      <ShareCorner text={`Olha a página de ${user.display_name} (@${user.nickname}) no HUB, tudo num lugar só: `} />
    </main>
  );
}
