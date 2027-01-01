import { NextResponse } from 'next/server';
import { query } from '@/lib/db';
import { currentUser } from '@/lib/auth';

export const dynamic = 'force-dynamic';
const fail = (m, s = 400) => NextResponse.json({ error: m }, { status: s });

// “Minhas Músicas”: cada usuário logado vê e ouve só as músicas que ele
// mesmo enviou. O arquivo fica no Vercel Blob (gratuito do projeto) e
// aqui guardamos título + endereço, ligados ao dono da lista.
export async function GET() {
  try {
    const me = await currentUser();
    if (!me) return fail('Entra na tua conta pra ver tuas músicas.', 401);
    const { rows } = await query(
      'SELECT id, title, url, file_type, file_size, created_at FROM musics WHERE owner_id = $1 ORDER BY id ASC',
      [me.id],
    );
    return NextResponse.json({ musics: rows.map((m) => ({ ...m, url: `/api/musics/audio?id=${m.id}` })) });
  } catch (e) { return fail('Deu um problema aqui do nosso lado. Tente de novo.', 500); }
}

export async function POST(request) {
  try {
    const me = await currentUser();
    if (!me) return fail('Entra na tua conta pra enviar música.', 401);
    const d = await request.json().catch(() => ({}));
    const title = String(d.title || '').trim().slice(0, 160) || 'Música sem nome';
    const url = String(d.url || '').trim();
    let parsed;
    try { parsed = new URL(url); } catch { return fail('Endereço da música inválido.'); }
    if (!parsed.hostname.endsWith('.blob.vercel-storage.com')) return fail('Endereço da música inválido.');
    const fileType = String(d.fileType || '');
    if (!fileType.startsWith('audio/')) return fail('Isso não é um arquivo de música/áudio.');
    const fileSize = Number(d.fileSize) || 0;
    if (fileSize > 20 * 1024 * 1024) return fail('A música pode ter no máximo 20 MB.');
    const { rows } = await query(
      'INSERT INTO musics (owner_id, title, url, file_type, file_size) VALUES ($1,$2,$3,$4,$5) RETURNING id, title, url, file_type, file_size, created_at',
      [me.id, title, url, fileType, fileSize],
    );
    return NextResponse.json({ music: { ...rows[0], url: `/api/musics/audio?id=${rows[0].id}` } });
  } catch (e) { return fail('Deu um problema aqui do nosso lado. Tente de novo.', 500); }
}

export async function DELETE(request) {
  try {
    const me = await currentUser();
    if (!me) return fail('Entra na tua conta.', 401);
    const d = await request.json().catch(() => ({}));
    if (!d.id) return fail('Falta dizer qual música.');
    await query('DELETE FROM musics WHERE id = $1 AND owner_id = $2', [d.id, me.id]);
    return NextResponse.json({ ok: true });
  } catch (e) { return fail('Deu um problema aqui do nosso lado. Tente de novo.', 500); }
}
