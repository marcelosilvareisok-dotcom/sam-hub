import { NextResponse } from 'next/server';
import { query } from '@/lib/db';
import { socialUser, cleanHttpUrl } from '@/lib/social';

export const dynamic = 'force-dynamic';
const fail = (m, s = 400) => NextResponse.json({ error: m }, { status: s });
const MAX_PROJECTS = 20;

function cleanProject(d) {
  const title = String(d.title || '').trim().slice(0, 80);
  if (!title) return { error: 'Falta o título do projeto.' };
  const link = cleanHttpUrl(d.url, 'Link do projeto');
  if (link.error) return link;
  return {
    icon: String(d.icon || '📦').trim().slice(0, 8) || '📦',
    title,
    description: String(d.description || '').trim().slice(0, 300),
    url: link.url,
  };
}
const pub = (r) => ({
  id: r.id, icon: r.icon, title: r.title, description: r.description, url: r.url,
  home_status: r.home_status, author_id: r.author_id, author: r.author || null,
  created_at: r.created_at,
});

// Projetos de um membro (públicos na página dele) ou os meus.
export async function GET(request) {
  try {
    const params = new URL(request.url).searchParams;
    let authorId = Number(params.get('userId')) || null;
    if (!authorId) {
      const s = await socialUser();
      if (s.error) return fail(s.error, s.status);
      authorId = s.me.id;
    }
    const { rows } = await query(
      `SELECT p.*, u.nickname AS author FROM user_projects p JOIN users u ON u.id = p.author_id
       WHERE p.author_id = $1 ORDER BY p.created_at DESC`, [authorId],
    );
    return NextResponse.json({ projects: rows.map(pub) });
  } catch (e) { return fail('Deu um problema aqui do nosso lado. Tente de novo.', 500); }
}

export async function POST(request) {
  try {
    const s = await socialUser();
    if (s.error) return fail(s.error, s.status);
    const p = cleanProject(await request.json().catch(() => ({})));
    if (p.error) return fail(p.error);
    const count = await query('SELECT COUNT(*)::int AS n FROM user_projects WHERE author_id = $1', [s.me.id]);
    if (count.rows[0].n >= MAX_PROJECTS) return fail(`Você já tem ${MAX_PROJECTS} projetos. Apague um para adicionar outro.`);
    const { rows } = await query(
      `INSERT INTO user_projects (author_id, icon, title, description, url)
       VALUES ($1,$2,$3,$4,$5) RETURNING *`,
      [s.me.id, p.icon, p.title, p.description, p.url],
    );
    return NextResponse.json({ project: pub({ ...rows[0], author: s.me.nickname }) });
  } catch (e) { return fail('Deu um problema aqui do nosso lado. Tente de novo.', 500); }
}

// Editar o próprio / pedir para aparecer na home / dono aprova ou rejeita a home.
export async function PATCH(request) {
  try {
    const s = await socialUser();
    if (s.error) return fail(s.error, s.status);
    const d = await request.json().catch(() => ({}));
    const { rows } = await query('SELECT * FROM user_projects WHERE id = $1', [Number(d.id) || 0]);
    const project = rows[0];
    if (!project) return fail('Não achei esse projeto.', 404);
    const mine = project.author_id === s.me.id;

    if (d.action === 'request-home') {
      if (!mine) return fail('Só o autor pode pedir para aparecer na home.', 403);
      const upd = await query(
        `UPDATE user_projects SET home_status = 'pendente' WHERE id = $1 RETURNING *`, [project.id],
      );
      return NextResponse.json({ project: pub(upd.rows[0]) });
    }
    if (d.action === 'approve-home' || d.action === 'reject-home') {
      if (!s.me.isAdmin) return fail('Só o dono aprova projeto na home.', 403);
      const upd = await query(
        'UPDATE user_projects SET home_status = $1 WHERE id = $2 RETURNING *',
        [d.action === 'approve-home' ? 'aprovado' : 'rejeitado', project.id],
      );
      return NextResponse.json({ project: pub(upd.rows[0]) });
    }
    if (!mine) return fail('Só o autor pode editar este projeto.', 403);
    const p = cleanProject(d);
    if (p.error) return fail(p.error);
    const upd = await query(
      `UPDATE user_projects SET icon=$1, title=$2, description=$3, url=$4,
       home_status = CASE WHEN home_status = 'rejeitado' THEN 'nenhum' ELSE home_status END
       WHERE id=$5 RETURNING *`,
      [p.icon, p.title, p.description, p.url, project.id],
    );
    return NextResponse.json({ project: pub(upd.rows[0]) });
  } catch (e) { return fail('Deu um problema aqui do nosso lado. Tente de novo.', 500); }
}

export async function DELETE(request) {
  try {
    const s = await socialUser();
    if (s.error) return fail(s.error, s.status);
    const d = await request.json().catch(() => ({}));
    const { rows } = await query('SELECT * FROM user_projects WHERE id = $1', [Number(d.id) || 0]);
    if (!rows[0]) return fail('Não achei esse projeto.', 404);
    if (rows[0].author_id !== s.me.id && !s.me.isAdmin) return fail('Só o autor ou o dono apaga este projeto.', 403);
    await query('DELETE FROM user_projects WHERE id = $1', [rows[0].id]);
    return NextResponse.json({ ok: true });
  } catch (e) { return fail('Deu um problema aqui do nosso lado. Tente de novo.', 500); }
}
