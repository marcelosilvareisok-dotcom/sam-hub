import { NextResponse } from 'next/server';
import { query } from '@/lib/db';
import { socialUser, LINK_FIELDS, cleanHttpUrl, linksFromRow, cleanPageTheme } from '@/lib/social';

export const dynamic = 'force-dynamic';
const fail = (m, s = 400) => NextResponse.json({ error: m }, { status: s });

// Perfil simples de um membro: nome, apelido, bio e as ideias dele.
export async function GET(request) {
  try {
    const s = await socialUser();
    if (s.error) return fail(s.error, s.status);
    const id = Number(new URL(request.url).searchParams.get('id')) || s.me.id;
    const { rows } = await query(
      'SELECT * FROM users WHERE id = $1',
      [id],
    );
    if (!rows[0]) return fail('Pessoa não encontrada.', 404);
    const ideas = await query(
      `SELECT i.id, i.title, i.description, i.box_id, i.created_at,
              COUNT(v.user_id)::int AS votes
       FROM ideas i LEFT JOIN idea_votes v ON v.idea_id = i.id
       WHERE i.author_id = $1 GROUP BY i.id ORDER BY votes DESC, i.created_at ASC`,
      [id],
    );
    const friends = await query(
      `SELECT COUNT(*)::int AS n FROM friendships
       WHERE status = 'aceita' AND (requester_id = $1 OR addressee_id = $1)`,
      [id],
    );
    const custom = await query(
      'SELECT id, title, url FROM user_links WHERE user_id = $1 ORDER BY sort_order ASC, id ASC',
      [id],
    );
    const u = rows[0];
    return NextResponse.json({
      profile: {
        id: u.id, nickname: u.nickname, display_name: u.display_name, bio: u.bio,
        is_admin: u.is_admin, created_at: u.created_at,
        pageTheme: cleanPageTheme(u.page_theme),
        customLinks: custom.rows,
        links: linksFromRow(u),
        linkValues: Object.fromEntries(LINK_FIELDS.map((f) => [f.key, u[f.column] || ''])),
        ideas: ideas.rows, friendsCount: friends.rows[0].n,
      },
    });
  } catch (e) { return fail(e.message, 500); }
}

// Editar a própria bio e as próprias redes (links opcionais, só http/https).
export async function PATCH(request) {
  try {
    const s = await socialUser();
    if (s.error) return fail(s.error, s.status);
    const d = await request.json().catch(() => ({}));
    const bio = String(d.bio || '').trim().slice(0, 300);
    const sets = ['bio = $1'];
    const params = [bio];
    if ('pageTheme' in d) {
      params.push(cleanPageTheme(d.pageTheme));
      sets.push(`page_theme = $${params.length}`);
    }
    if (d.links && typeof d.links === 'object') {
      for (const f of LINK_FIELDS) {
        if (!(f.key in d.links)) continue;
        const clean = cleanHttpUrl(d.links[f.key], `Link do ${f.label}`);
        if (clean.error) return fail(clean.error);
        params.push(clean.url);
        sets.push(`${f.column} = $${params.length}`);
      }
    }
    params.push(s.me.id);
    const { rows } = await query(
      `UPDATE users SET ${sets.join(', ')} WHERE id = $${params.length} RETURNING *`, params,
    );
    return NextResponse.json({ ok: true, bio, links: linksFromRow(rows[0]), pageTheme: cleanPageTheme(rows[0].page_theme) });
  } catch (e) { return fail(e.message, 500); }
}
