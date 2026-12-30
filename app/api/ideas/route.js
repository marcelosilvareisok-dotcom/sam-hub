import { NextResponse } from 'next/server';
import { query } from '@/lib/db';
import { currentUser } from '@/lib/auth';
import { socialUser } from '@/lib/social';

export const dynamic = 'force-dynamic';
const fail = (m, s = 400) => NextResponse.json({ error: m }, { status: s });

// Lista pública, ordenada por votos (a mais votada primeiro, em destaque).
export async function GET() {
  try {
    const me = await currentUser();
    const { rows } = await query(
      `SELECT i.id, i.title, i.description, i.box_id, i.created_at,
              u.id AS author_id, u.nickname AS author, u.display_name AS author_name,
              COUNT(v.user_id)::int AS votes,
              BOOL_OR(v.user_id = $1) AS my_vote
       FROM ideas i
       JOIN users u ON u.id = i.author_id
       LEFT JOIN idea_votes v ON v.idea_id = i.id
       GROUP BY i.id, u.id
       ORDER BY votes DESC, i.created_at ASC`,
      [me?.id || 0],
    );
    return NextResponse.json({
      ideas: rows.map((r) => ({ ...r, my_vote: !!r.my_vote })),
    });
  } catch (e) { return fail(e.message, 500); }
}

// Membro logado (com permissão social) deixa uma ideia.
export async function POST(request) {
  try {
    const s = await socialUser();
    if (s.error) return fail(s.error, s.status);
    const d = await request.json().catch(() => ({}));
    const title = String(d.title || '').trim().slice(0, 100);
    const description = String(d.description || '').trim().slice(0, 500);
    if (!title) return fail('Dê um título para a sua ideia.');
    const { rows } = await query(
      'INSERT INTO ideas (author_id, title, description) VALUES ($1,$2,$3) RETURNING id',
      [s.me.id, title, description],
    );
    return NextResponse.json({ ok: true, id: rows[0].id });
  } catch (e) { return fail(e.message, 500); }
}

// PATCH { id, action: 'vote' } — vota / tira o voto (um voto por pessoa).
// PATCH { id, action: 'box' } — só o dono: transforma a ideia em caixinha.
export async function PATCH(request) {
  try {
    const s = await socialUser();
    if (s.error) return fail(s.error, s.status);
    const d = await request.json().catch(() => ({}));
    if (!d.id) return fail('Informe a ideia.');
    const { rows } = await query('SELECT * FROM ideas WHERE id = $1', [d.id]);
    const idea = rows[0];
    if (!idea) return fail('Ideia não encontrada.', 404);

    if (d.action === 'vote') {
      const del = await query(
        'DELETE FROM idea_votes WHERE idea_id = $1 AND user_id = $2 RETURNING idea_id',
        [idea.id, s.me.id],
      );
      if (del.rows.length === 0) {
        await query('INSERT INTO idea_votes (idea_id, user_id) VALUES ($1,$2)', [idea.id, s.me.id]);
      }
      return NextResponse.json({ ok: true, voted: del.rows.length === 0 });
    }
    if (d.action === 'box') {
      if (!s.me.isAdmin) return fail('Só o dono transforma ideia em caixinha.', 403);
      if (idea.box_id) return fail('Essa ideia já virou caixinha.');
      const box = await query(
        `INSERT INTO boxes (icon, title, description, category, url, badge, element, sort_order)
         VALUES ('💡',$1,$2,'Ideias','','em-breve','coracao',100) RETURNING id`,
        [idea.title, idea.description],
      );
      await query('UPDATE ideas SET box_id = $1 WHERE id = $2', [box.rows[0].id, idea.id]);
      return NextResponse.json({ ok: true, boxId: box.rows[0].id });
    }
    return fail('Ação desconhecida.');
  } catch (e) { return fail(e.message, 500); }
}

// Apagar ideia: o dono, ou quem escreveu a ideia.
export async function DELETE(request) {
  try {
    const s = await socialUser();
    if (s.error) return fail(s.error, s.status);
    const d = await request.json().catch(() => ({}));
    if (!d.id) return fail('Informe a ideia.');
    const { rows } = await query('SELECT * FROM ideas WHERE id = $1', [d.id]);
    const idea = rows[0];
    if (!idea) return fail('Ideia não encontrada.', 404);
    if (!s.me.isAdmin && idea.author_id !== s.me.id) {
      return fail('Só o dono ou quem escreveu pode apagar essa ideia.', 403);
    }
    await query('DELETE FROM ideas WHERE id = $1', [idea.id]);
    return NextResponse.json({ ok: true });
  } catch (e) { return fail(e.message, 500); }
}
