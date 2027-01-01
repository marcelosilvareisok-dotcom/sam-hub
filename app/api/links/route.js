import { NextResponse } from 'next/server';
import { query } from '@/lib/db';
import { socialUser, cleanHttpUrl } from '@/lib/social';

export const dynamic = 'force-dynamic';
const fail = (m, s = 400) => NextResponse.json({ error: m }, { status: s });
const MAX_LINKS = 20;

// Links livres da própria página pública (/u/apelido): título + endereço.
// Cada pessoa mexe só nos seus; o dono também tem os dele.
export async function POST(request) {
  try {
    const s = await socialUser();
    if (s.error) return fail(s.error, s.status);
    const d = await request.json().catch(() => ({}));
    const title = String(d.title || '').trim().slice(0, 60);
    if (!title) return fail('Falta um título pro link (ex.: Meu canal).');
    const clean = cleanHttpUrl(d.url, 'Link');
    if (clean.error) return fail(clean.error);
    if (!clean.url) return fail('Cola o endereço do link.');
    const count = await query('SELECT COUNT(*)::int AS n FROM user_links WHERE user_id = $1', [s.me.id]);
    if (count.rows[0].n >= MAX_LINKS) return fail(`Máximo de ${MAX_LINKS} links na sua página.`);
    const { rows } = await query(
      `INSERT INTO user_links (user_id, title, url, sort_order)
       VALUES ($1,$2,$3,(SELECT COALESCE(MAX(sort_order),0)+10 FROM user_links WHERE user_id = $1))
       RETURNING id, title, url, sort_order`,
      [s.me.id, title, clean.url],
    );
    return NextResponse.json({ ok: true, link: rows[0] });
  } catch (e) { return fail('Deu um problema aqui do nosso lado. Tente de novo.', 500); }
}

export async function DELETE(request) {
  try {
    const s = await socialUser();
    if (s.error) return fail(s.error, s.status);
    const d = await request.json().catch(() => ({}));
    if (!d.id) return fail('Falta dizer qual link.');
    const del = await query(
      'DELETE FROM user_links WHERE id = $1 AND user_id = $2 RETURNING id',
      [d.id, s.me.id],
    );
    if (!del.rows[0]) return fail('Não achei esse link na tua página.', 404);
    return NextResponse.json({ ok: true });
  } catch (e) { return fail('Deu um problema aqui do nosso lado. Tente de novo.', 500); }
}
