import { NextResponse } from 'next/server';
import { query } from '@/lib/db';
import { currentUser } from '@/lib/auth';
import { socialUser, cleanHttpUrl, readUploadedFile, rankingPeriod } from '@/lib/social';

export const dynamic = 'force-dynamic';
const fail = (m, s = 400) => NextResponse.json({ error: m }, { status: s });

function shape(c) {
  return {
    id: c.id, title: c.title, description: c.description, url: c.url, status: c.status,
    author_id: c.author_id, author: c.author, author_name: c.author_name,
    votes: c.votes, votes_period: c.votes_period ?? c.votes, rank: c.rank ?? null,
    my_vote: !!c.my_vote, created_at: c.created_at,
    fileName: c.file_name, fileType: c.file_type, fileSize: c.file_size,
    fileUrl: c.file_url || (c.has_file ? `/api/contributions/file?id=${c.id}` : null),
  };
}

// Lista pública das aprovadas (ordenada por votos). Quem enviou também vê as
// próprias (pendente/rejeitada) para acompanhar; o dono vê todas no painel.
export async function GET(request) {
  try {
    const me = await currentUser();
    const { period, cond } = rankingPeriod(new URL(request.url).searchParams.get('period'));
    const { rows } = await query(
      `SELECT c.id, c.title, c.description, c.url, c.status, c.author_id, c.created_at,
              c.file_name, c.file_type, c.file_size, c.file_url,
              (c.file_data IS NOT NULL) AS has_file,
              u.nickname AS author, u.display_name AS author_name,
              COUNT(v.user_id)::int AS votes,
              COUNT(v.user_id) FILTER (WHERE ${cond})::int AS votes_period,
              BOOL_OR(v.user_id = $1) AS my_vote
       FROM contributions c
       JOIN users u ON u.id = c.author_id
       LEFT JOIN contribution_votes v ON v.contribution_id = c.id
       WHERE c.status = 'aprovada' OR c.author_id = $1
       GROUP BY c.id, u.id
       ORDER BY (c.status = 'aprovada') DESC, votes_period DESC, votes DESC, c.created_at ASC`,
      [me?.id || 0],
    );
    let rank = 0;
    const contributions = rows.map((r) => shape({ ...r, rank: r.status === 'aprovada' ? ++rank : null }));
    return NextResponse.json({ period, contributions });
  } catch (e) { return fail('Deu um problema aqui do nosso lado. Tente de novo.', 500); }
}

// Membro logado (permissão social) contribui: título + explicação e,
// opcionalmente, link (vídeo/código) ou arquivo pequeno. Entra pendente.
export async function POST(request) {
  try {
    const s = await socialUser();
    if (s.error) return fail(s.error, s.status);
    const form = await request.formData().catch(() => null);
    if (!form) return fail('Não consegui ler esse envio. Tenta de novo.');
    const title = String(form.get('title') || '').trim().slice(0, 100);
    const description = String(form.get('description') || '').trim().slice(0, 1000);
    if (!title) return fail('Falta um título pra tua contribuição.');
    if (!description) return fail('Conta em texto o que você está compartilhando.');
    const link = cleanHttpUrl(form.get('url'), 'Link');
    if (link.error) return fail(link.error);
    const file = await readUploadedFile(form);
    if (file.error) return fail(file.error);
    const { rows } = await query(
      `INSERT INTO contributions (author_id, title, description, url,
         file_name, file_type, file_size, file_data, file_url)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING id`,
      [s.me.id, title, description, link.url,
        file.fileName, file.fileType, file.fileSize, file.fileData, file.fileUrl],
    );
    return NextResponse.json({ ok: true, id: rows[0].id, status: 'pendente' });
  } catch (e) { return fail('Deu um problema aqui do nosso lado. Tente de novo.', 500); }
}

// PATCH { id, action: 'vote' } — vota / tira o voto (só em aprovada).
// PATCH { id, action: 'approve' | 'reject' } — só o dono, no painel.
export async function PATCH(request) {
  try {
    const s = await socialUser();
    if (s.error) return fail(s.error, s.status);
    const d = await request.json().catch(() => ({}));
    if (!d.id) return fail('Falta dizer qual contribuição.');
    const { rows } = await query('SELECT * FROM contributions WHERE id = $1', [d.id]);
    const c = rows[0];
    if (!c) return fail('Não achei essa contribuição.', 404);

    if (d.action === 'vote') {
      if (c.status !== 'aprovada') return fail('Só dá pra votar depois que a contribuição for aprovada.');
      const del = await query(
        'DELETE FROM contribution_votes WHERE contribution_id = $1 AND user_id = $2 RETURNING contribution_id',
        [c.id, s.me.id],
      );
      if (del.rows.length === 0) {
        await query('INSERT INTO contribution_votes (contribution_id, user_id) VALUES ($1,$2)', [c.id, s.me.id]);
      }
      return NextResponse.json({ ok: true, voted: del.rows.length === 0 });
    }
    if (d.action === 'approve' || d.action === 'reject') {
      if (!s.me.isAdmin) return fail('Só o dono aprova ou rejeita contribuições.', 403);
      const status = d.action === 'approve' ? 'aprovada' : 'rejeitada';
      await query('UPDATE contributions SET status = $1 WHERE id = $2', [status, c.id]);
      return NextResponse.json({ ok: true, status });
    }
    return fail('Não entendi esse pedido.');
  } catch (e) { return fail('Deu um problema aqui do nosso lado. Tente de novo.', 500); }
}

// Apagar: o dono, ou quem contribuiu.
export async function DELETE(request) {
  try {
    const s = await socialUser();
    if (s.error) return fail(s.error, s.status);
    const d = await request.json().catch(() => ({}));
    if (!d.id) return fail('Falta dizer qual contribuição.');
    const { rows } = await query('SELECT * FROM contributions WHERE id = $1', [d.id]);
    const c = rows[0];
    if (!c) return fail('Não achei essa contribuição.', 404);
    if (!s.me.isAdmin && c.author_id !== s.me.id) {
      return fail('Só o dono ou quem contribuiu pode apagar.', 403);
    }
    await query('DELETE FROM contributions WHERE id = $1', [c.id]);
    return NextResponse.json({ ok: true });
  } catch (e) { return fail('Deu um problema aqui do nosso lado. Tente de novo.', 500); }
}
