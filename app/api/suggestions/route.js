import { NextResponse } from 'next/server';
import { query } from '@/lib/db';
import { currentUser, permissionState } from '@/lib/auth';

export const dynamic = 'force-dynamic';
const fail = (m, s = 400) => NextResponse.json({ error: m }, { status: s });

export async function GET() {
  try {
    const me = await currentUser();
    if (!me) return fail('Entra na tua conta primeiro.', 401);
    const sql = me.isAdmin
      ? `SELECT s.*, u.nickname AS author FROM suggestions s JOIN users u ON u.id = s.author_id ORDER BY s.created_at DESC`
      : `SELECT s.*, u.nickname AS author FROM suggestions s JOIN users u ON u.id = s.author_id WHERE s.author_id = $1 ORDER BY s.created_at DESC`;
    const { rows } = await query(sql, me.isAdmin ? [] : [me.id]);
    return NextResponse.json({ suggestions: rows });
  } catch (e) { return fail('Deu um problema aqui do nosso lado. Tente de novo.', 500); }
}

export async function POST(request) {
  try {
    const me = await currentUser();
    if (!me) return fail('Cria tua conta pra sugerir um projeto. Não custa nada.', 401);
    const { rows: urows } = await query('SELECT * FROM users WHERE id = $1', [me.id]);
    // 100% gratuito: só as permissões definidas pelo dono podem limitar.
    const perm = permissionState(urows[0]);
    if (!perm.canSuggest) return fail(perm.reason || 'O dono desativou as sugestões para a sua conta.', 403);
    const d = await request.json().catch(() => ({}));
    const title = String(d.title || '').trim().slice(0, 80);
    if (!title) return fail('Falta o nome do projeto.');
    let url = String(d.url || '').trim().slice(0, 500);
    if (url && !/^https?:\/\//i.test(url)) url = 'https://' + url;
    const { rows } = await query(
      'INSERT INTO suggestions (author_id,title,description,url,category) VALUES ($1,$2,$3,$4,$5) RETURNING *',
      [me.id, title, String(d.description || '').trim().slice(0, 300), url, String(d.category || 'Geral').trim().slice(0, 40) || 'Geral'],
    );
    return NextResponse.json({ suggestion: rows[0] });
  } catch (e) { return fail('Deu um problema aqui do nosso lado. Tente de novo.', 500); }
}

export async function PATCH(request) {
  try {
    const me = await currentUser();
    if (!me?.isAdmin) return fail('Só o dono pode aprovar sugestão.', 403);
    const d = await request.json().catch(() => ({}));
    if (!d.id || !['aprovada', 'rejeitada'].includes(d.status)) return fail('Falta dizer qual sugestão e a decisão.');
    const { rows } = await query('UPDATE suggestions SET status = $1 WHERE id = $2 RETURNING *', [d.status, d.id]);
    const s = rows[0];
    if (!s) return fail('Não achei essa sugestão.', 404);
    if (d.status === 'aprovada') {
      await query(
        'INSERT INTO boxes (icon,title,description,category,url,badge,element,sort_order) VALUES ($1,$2,$3,$4,$5,$6,$7,$8)',
        ['📦', s.title, s.description, s.category, s.url, s.url ? 'gratis' : 'em-breve', 'coracao', 100],
      );
    }
    return NextResponse.json({ suggestion: s });
  } catch (e) { return fail('Deu um problema aqui do nosso lado. Tente de novo.', 500); }
}
