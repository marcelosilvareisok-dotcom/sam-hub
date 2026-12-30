import { notFound } from 'next/navigation';
import { query } from '@/lib/db';
import { linksFromRow, PAGE_THEMES, cleanPageTheme } from '@/lib/social';
import ShareButton from './share-button';

export const dynamic = 'force-dynamic';

// Página pública de links de cada pessoa: /u/apelido
// (inspiração de função; visual e essência do HUB de sempre).
async function loadPerson(nickname) {
  const nick = decodeURIComponent(String(nickname || '')).trim().toLowerCase();
  if (!/^[a-z0-9_.-]{3,30}$/.test(nick)) return null;
  const { rows } = await query('SELECT * FROM users WHERE lower(nickname) = $1', [nick]);
  const user = rows[0];
  if (!user) return null;
  const custom = await query(
    'SELECT id, title, url FROM user_links WHERE user_id = $1 ORDER BY sort_order ASC, id ASC',
    [user.id],
  );
  return { user, customLinks: custom.rows };
}

export async function generateMetadata({ params }) {
  const { nickname } = await params;
  try {
    const data = await loadPerson(nickname);
    if (!data) return { title: 'HUB' };
    const title = `${data.user.display_name} (@${data.user.nickname}) — HUB`;
    const description = data.user.bio
      || 'Tudo num só lugar, pra todo mundo — 100% grátis.';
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
  const { user, customLinks } = data;
  const theme = PAGE_THEMES.find((t) => t.key === cleanPageTheme(user.page_theme)) || PAGE_THEMES[0];
  const networks = linksFromRow(user);
  const initial = (user.display_name || user.nickname || '?').trim().charAt(0).toUpperCase();

  return (
    <main className="wrap link-page" style={{ '--accent': theme.color }}>
      <div className="link-page-card">
        <div className="link-page-avatar" aria-hidden="true">{initial}</div>
        <h1>{user.display_name}</h1>
        <p className="link-page-nick">@{user.nickname}{user.is_admin ? ' · 👑 dono do HUB' : ''}</p>
        {user.bio && <p className="link-page-bio">{user.bio}</p>}

        <div className="link-page-links">
          {customLinks.map((l) => (
            <a key={l.id} className="link-page-btn" href={l.url} target="_blank" rel="noreferrer">
              {l.title} <span aria-hidden="true">→</span>
            </a>
          ))}
          {networks.map((l) => (
            <a key={l.key} className="link-page-btn" href={l.url} target="_blank" rel="noreferrer">
              {l.icon} {l.label} <span aria-hidden="true">→</span>
            </a>
          ))}
          {customLinks.length === 0 && networks.length === 0 && (
            <p className="sub" style={{ textAlign: 'center' }}>
              Ainda sem links por aqui. Volte em breve! ✨
            </p>
          )}
        </div>

        <ShareButton displayName={user.display_name} nickname={user.nickname} />
        <a className="link-page-home" href="/">← Conhecer o HUB: tudo num só lugar, pra todo mundo</a>
      </div>
    </main>
  );
}
