import { NextResponse } from 'next/server';
import { query } from '@/lib/db';
import { socialUser } from '@/lib/social';

export const dynamic = 'force-dynamic';
const fail = (m, s = 400) => NextResponse.json({ error: m }, { status: s });

// Comentários curtos de uma ideia (leitura pública).
export async function GET(request) {
  try {
    const ideaId = Number(new URL(request.url).searchParams.get('ideaId'));
    if (!ideaId) return fail('Falta dizer qual ideia.');
    const { rows } = await query(
      `SELECT c.id, c.body, c.created_at, c.author_id,
              u.nickname AS author, u.display_name AS author_name
       FROM idea_comments c JOIN users u ON u.id = c.author_id
       WHERE c.idea_id = $1 ORDER BY c.created_at ASC LIMIT 100`,
      [ideaId],
    );
    return NextResponse.json({ comments: rows });
  } catch (e) { return fail('Deu um problema aqui do nosso lado. Tente de novo.', 500); }
}

// Comentar: membro logado com permissão social. Curto: até 280 caracteres.
export async function POST(request) {
  try {
    const s = await socialUser();
    if (s.error) return fail(s.error, s.status);
    const d = await request.json().catch(() => ({}));
    const ideaId = Number(d.ideaId);
    const body = String(d.body || '').trim().slice(0, 280);
    if (!ideaId) return fail('Falta dizer qual ideia.');
    if (!body) return fail('Escreve o comentário primeiro.');
    const idea = await query('SELECT id FROM ideas WHERE id = $1', [ideaId]);
    if (!idea.rows[0]) return fail('Não achei essa ideia.', 404);
    const { rows } = await query(
      `INSERT INTO idea_comments (idea_id, author_id, body) VALUES ($1,$2,$3)
       RETURNING id, body, created_at, author_id`,
      [ideaId, s.me.id, body],
    );
    return NextResponse.json({
      ok: true,
      comment: { ...rows[0], author: s.row.nickname, author_name: s.row.display_name },
    });
  } catch (e) { return fail('Deu um problema aqui do nosso lado. Tente de novo.', 500); }
}

// Apagar comentário: o dono, ou quem comentou.
export async function DELETE(request) {
  try {
    const s = await socialUser();
    if (s.error) return fail(s.error, s.status);
    const d = await request.json().catch(() => ({}));
    if (!d.id) return fail('Falta dizer qual comentário.');
    const { rows } = await query('SELECT * FROM idea_comments WHERE id = $1', [d.id]);
    const c = rows[0];
    if (!c) return fail('Não achei esse comentário.', 404);
    if (!s.me.isAdmin && c.author_id !== s.me.id) {
      return fail('Só o dono ou quem comentou pode apagar.', 403);
    }
    await query('DELETE FROM idea_comments WHERE id = $1', [c.id]);
    return NextResponse.json({ ok: true });
  } catch (e) { return fail('Deu um problema aqui do nosso lado. Tente de novo.', 500); }
}
