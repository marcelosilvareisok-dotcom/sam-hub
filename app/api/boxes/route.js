import { NextResponse } from 'next/server';
import { query } from '@/lib/db';
import { currentUser, permissionState } from '@/lib/auth';
import { linksFromRow } from '@/lib/social';

export const dynamic = 'force-dynamic';
const fail = (m, s = 400) => NextResponse.json({ error: m }, { status: s });
const BADGES = ['gratis', 'em-breve']; // 100% gratuito: sem selo de teste/pago
const ELEMENTS = ['terra', 'fogo', 'ar', 'agua', 'coracao'];

function cleanBox(d) {
  const title = String(d.title || '').trim().slice(0, 80);
  if (!title) return null;
  let url = String(d.url || '').trim().slice(0, 500);
  if (url && !/^https?:\/\//i.test(url)) url = 'https://' + url;
  return {
    icon: String(d.icon || '📦').trim().slice(0, 8) || '📦',
    title,
    description: String(d.description || '').trim().slice(0, 300),
    category: String(d.category || 'Geral').trim().slice(0, 40) || 'Geral',
    url,
    badge: BADGES.includes(d.badge) ? d.badge : (url ? 'gratis' : 'em-breve'),
    element: ELEMENTS.includes(d.element) ? d.element : 'coracao',
    sortOrder: Number.isFinite(+d.sortOrder) ? Math.trunc(+d.sortOrder) : 100,
  };
}

export async function GET() {
  try {
    const { rows } = await query('SELECT * FROM boxes ORDER BY sort_order ASC, id ASC');
    // Redes do dono para a área "Redes" da home (só as preenchidas).
    const owner = await query('SELECT * FROM users WHERE is_admin = TRUE ORDER BY id ASC LIMIT 1');
    const ownerLinks = linksFromRow(owner.rows[0]);
    // Projetos de membros aprovados pelo dono para aparecer na home.
    const member = await query(
      `SELECT p.id, p.icon, p.title, p.description, p.url, p.created_at,
              u.nickname AS author, u.display_name AS author_name
       FROM user_projects p JOIN users u ON u.id = p.author_id
       WHERE p.home_status = 'aprovado' ORDER BY p.created_at DESC LIMIT 24`,
    );
    const memberProjects = member.rows;
    const ownerName = owner.rows[0]?.display_name || '';
    // Membro com caixas desativadas/fora da janela pelo dono não recebe os links.
    const me = await currentUser();
    if (me && !me.isAdmin) {
      const { rows: urows } = await query('SELECT * FROM users WHERE id = $1', [me.id]);
      if (urows[0] && !permissionState(urows[0]).canAccessBoxes) {
        return NextResponse.json({ boxes: rows.map((b) => ({ ...b, url: '' })), ownerLinks, ownerName, memberProjects });
      }
    }
    return NextResponse.json({ boxes: rows, ownerLinks, ownerName, memberProjects });
  } catch (e) { return fail('Deu um problema aqui do nosso lado. Tente de novo.', 500); }
}

export async function POST(request) {
  try {
    const me = await currentUser();
    if (!me?.isAdmin) return fail('Só o dono pode adicionar caixas.', 403);
    const b = cleanBox(await request.json().catch(() => ({})));
    if (!b) return fail('Falta o título da caixa.');
    const { rows } = await query(
      'INSERT INTO boxes (icon,title,description,category,url,badge,element,sort_order) VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING *',
      [b.icon, b.title, b.description, b.category, b.url, b.badge, b.element, b.sortOrder],
    );
    return NextResponse.json({ box: rows[0] });
  } catch (e) { return fail('Deu um problema aqui do nosso lado. Tente de novo.', 500); }
}

export async function PATCH(request) {
  try {
    const me = await currentUser();
    if (!me?.isAdmin) return fail('Só o dono pode editar caixas.', 403);
    const d = await request.json().catch(() => ({}));
    const b = cleanBox(d);
    if (!d.id || !b) return fail('Falta dizer qual caixa e o título.');
    const { rows } = await query(
      'UPDATE boxes SET icon=$1,title=$2,description=$3,category=$4,url=$5,badge=$6,element=$7,sort_order=$8 WHERE id=$9 RETURNING *',
      [b.icon, b.title, b.description, b.category, b.url, b.badge, b.element, b.sortOrder, d.id],
    );
    if (!rows[0]) return fail('Não achei essa caixa.', 404);
    return NextResponse.json({ box: rows[0] });
  } catch (e) { return fail('Deu um problema aqui do nosso lado. Tente de novo.', 500); }
}

export async function DELETE(request) {
  try {
    const me = await currentUser();
    if (!me?.isAdmin) return fail('Só o dono pode remover caixas.', 403);
    const d = await request.json().catch(() => ({}));
    if (!d.id) return fail('Falta dizer qual caixa.');
    await query('DELETE FROM boxes WHERE id = $1', [d.id]);
    return NextResponse.json({ ok: true });
  } catch (e) { return fail('Deu um problema aqui do nosso lado. Tente de novo.', 500); }
}
