import { get } from '@vercel/blob';
import { query } from '@/lib/db';
import { currentUser } from '@/lib/auth';

export const dynamic = 'force-dynamic';

// Toca a música do Blob privado só pra conta dona da lista.
export async function GET(request) {
  const me = await currentUser();
  if (!me) return new Response('Entra na tua conta.', { status: 401 });
  const id = Number(new URL(request.url).searchParams.get('id'));
  if (!id) return new Response('Falta a música.', { status: 400 });
  const { rows } = await query(
    'SELECT url, file_type FROM musics WHERE id = $1 AND owner_id = $2', [id, me.id],
  );
  if (!rows[0]) return new Response('Música não encontrada.', { status: 404 });
  const result = await get(rows[0].url, { access: 'private' });
  if (!result || result.statusCode !== 200) return new Response('Música não encontrada.', { status: 404 });
  return new Response(result.stream, {
    headers: {
      'Content-Type': rows[0].file_type || result.blob.contentType || 'audio/mpeg',
      'Cache-Control': 'private, max-age=3600',
      ...(result.blob.size ? { 'Content-Length': String(result.blob.size) } : {}),
    },
  });
}
