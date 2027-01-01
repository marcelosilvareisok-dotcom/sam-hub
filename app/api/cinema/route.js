import { NextResponse } from 'next/server';
import { query } from '@/lib/db';
import { currentUser } from '@/lib/auth';
import { socialUser, cleanCinemaUrl } from '@/lib/social';

export const dynamic = 'force-dynamic';
const fail = (m, s = 400) => NextResponse.json({ error: m }, { status: s });

function shape(c) {
  return {
    id: c.id, title: c.title, description: c.description, url: c.url, status: c.status,
    author_id: c.author_id, author: c.author, author_name: c.author_name,
    votes: c.votes, my_vote: !!c.my_vote, created_at: c.created_at,
  };
}

// Lista pública das aprovadas (mais votadas primeiro). Quem indicou também vê
// as próprias (pendente/rejeitada); o dono vê todas no painel.
// author_id vazio = indicação do dono (ex.: FilmPlus Action).
export async function GET() {
  try {
    const me = await currentUser();
    const { rows } = await query(
      `SELECT c.id, c.title, c.description, c.url, c.status, c.author_id, c.created_at,
              u.nickname AS author, u.display_name AS author_name,
              COUNT(v.user_id)::int AS votes,
              BOOL_OR(v.user_id = $1) AS my_vote
       FROM cinema_picks c
       LEFT JOIN users u ON u.id = c.author_id
       LEFT JOIN cinema_votes v ON v.cinema_id = c.id
       WHERE c.status = 'aprovada' OR c.author_id = $1
       GROUP BY c.id, u.id
       ORDER BY (c.status = 'aprovada') DESC, votes DESC, c.created_at ASC`,
      [me?.id || 0],
    );
    return NextResponse.json({ picks: rows.map(shape) });
  } catch (e) { return fail('Deu um problema aqui do nosso lado. Tente de novo.', 500); }
}

// Membro logado (permissão social) indica filme/canal legal: título, descrição
// curta e link só de plataforma conhecida. Entra aguardando aprovação do dono
// (indicação do próprio dono já entra aprovada).
export async function POST(request) {
  try {
    const s = await socialUser();
    if (s.error) return fail(s.error, s.status);
    const d = await request.json().catch(() => ({}));
    const title = String(d.title || '').trim().slice(0, 100);
    const description = String(d.description || '').trim().slice(0, 300);
    if (!title) return fail('Falta o nome do filme ou do canal.');
    const link = cleanCinemaUrl(d.url);
    if (link.error) return fail(link.error);
    const status = s.me.isAdmin ? 'aprovada' : 'pendente';
    const { rows } = await query(
      `INSERT INTO cinema_picks (author_id, title, description, url, status)
       VALUES ($1,$2,$3,$4,$5) RETURNING id`,
      [s.me.id, title, description, link.url, status],
    );
    return NextResponse.json({ ok: true, id: rows[0].id, status });
  } catch (e) { return fail('Deu um problema aqui do nosso lado. Tente de novo.', 500); }
}

// PATCH { id, action: 'vote' } — vota / tira o voto (só em aprovada).
// PATCH { id, action: 'approve' | 'reject' } — só o dono, no painel.
export async function PATCH(request) {
  try {
    const s = await socialUser();
    if (s.error) return fail(s.error, s.status);
    const d = await request.json().catch(() => ({}));
    if (!d.id) return fail('Falta dizer qual indicação.');
    const { rows } = await query('SELECT * FROM cinema_picks WHERE id = $1', [d.id]);
    const c = rows[0];
    if (!c) return fail('Não achei essa indicação.', 404);

    if (d.action === 'vote') {
      if (c.status !== 'aprovada') return fail('Só dá pra votar depois que a indicação for aprovada.');
      const del = await query(
        'DELETE FROM cinema_votes WHERE cinema_id = $1 AND user_id = $2 RETURNING cinema_id',
        [c.id, s.me.id],
      );
      if (del.rows.length === 0) {
        await query('INSERT INTO cinema_votes (cinema_id, user_id) VALUES ($1,$2)', [c.id, s.me.id]);
      }
      return NextResponse.json({ ok: true, voted: del.rows.length === 0 });
    }
    if (d.action === 'approve' || d.action === 'reject') {
      if (!s.me.isAdmin) return fail('Só o dono aprova ou rejeita indicações de cinema.', 403);
      const status = d.action === 'approve' ? 'aprovada' : 'rejeitada';
      await query('UPDATE cinema_picks SET status = $1 WHERE id = $2', [status, c.id]);
      return NextResponse.json({ ok: true, status });
    }
    return fail('Não entendi esse pedido.');
  } catch (e) { return fail('Deu um problema aqui do nosso lado. Tente de novo.', 500); }
}

// Apagar: o dono, ou quem indicou.
export async function DELETE(request) {
  try {
    const s = await socialUser();
    if (s.error) return fail(s.error, s.status);
    const d = await request.json().catch(() => ({}));
    if (!d.id) return fail('Falta dizer qual indicação.');
    const { rows } = await query('SELECT * FROM cinema_picks WHERE id = $1', [d.id]);
    const c = rows[0];
    if (!c) return fail('Não achei essa indicação.', 404);
    if (!s.me.isAdmin && c.author_id !== s.me.id) {
      return fail('Só o dono ou quem indicou pode apagar.', 403);
    }
    await query('DELETE FROM cinema_picks WHERE id = $1', [c.id]);
    return NextResponse.json({ ok: true });
  } catch (e) { return fail('Deu um problema aqui do nosso lado. Tente de novo.', 500); }
}
