import { NextResponse } from 'next/server';
import { query } from '@/lib/db';
import { socialUser } from '@/lib/social';

export const dynamic = 'force-dynamic';
const fail = (m, s = 400) => NextResponse.json({ error: m }, { status: s });

// Perfil simples de um membro: nome, apelido, bio e as ideias dele.
export async function GET(request) {
  try {
    const s = await socialUser();
    if (s.error) return fail(s.error, s.status);
    const id = Number(new URL(request.url).searchParams.get('id')) || s.me.id;
    const { rows } = await query(
      'SELECT id, nickname, display_name, bio, is_admin, created_at FROM users WHERE id = $1',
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
    return NextResponse.json({
      profile: { ...rows[0], ideas: ideas.rows, friendsCount: friends.rows[0].n },
    });
  } catch (e) { return fail(e.message, 500); }
}

// Editar a própria bio.
export async function PATCH(request) {
  try {
    const s = await socialUser();
    if (s.error) return fail(s.error, s.status);
    const d = await request.json().catch(() => ({}));
    const bio = String(d.bio || '').trim().slice(0, 300);
    await query('UPDATE users SET bio = $1 WHERE id = $2', [bio, s.me.id]);
    return NextResponse.json({ ok: true, bio });
  } catch (e) { return fail(e.message, 500); }
}
