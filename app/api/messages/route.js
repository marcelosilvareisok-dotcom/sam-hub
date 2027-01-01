import { NextResponse } from 'next/server';
import { query } from '@/lib/db';
import { socialUser, areFriends, readUploadedFile } from '@/lib/social';

export const dynamic = 'force-dynamic';
const fail = (m, s = 400) => NextResponse.json({ error: m }, { status: s });

function shape(m, meId) {
  return {
    id: m.id,
    mine: m.sender_id === meId,
    body: m.body,
    fileName: m.file_name,
    fileType: m.file_type,
    fileSize: m.file_size,
    // Arquivo no Blob: link direto. Arquivo no banco: rota protegida (só os dois da conversa).
    fileUrl: m.file_url || (m.has_file ? `/api/messages/file?id=${m.id}` : null),
    createdAt: m.created_at,
  };
}

// GET ?with=ID — histórico com um amigo (marca as dele como lidas).
export async function GET(request) {
  try {
    const s = await socialUser();
    if (s.error) return fail(s.error, s.status);
    const otherId = Number(new URL(request.url).searchParams.get('with'));
    if (!otherId) return fail('Falta dizer com quem é a conversa.');
    if (!(await areFriends(s.me.id, otherId))) {
      return fail('Vocês precisam ser amigos para conversar. Envie um pedido de amizade primeiro.', 403);
    }
    const { rows } = await query(
      `SELECT id, sender_id, receiver_id, body, file_name, file_type, file_size,
              file_url, (file_data IS NOT NULL) AS has_file, created_at
       FROM (
         SELECT * FROM messages
         WHERE (sender_id = $1 AND receiver_id = $2)
            OR (sender_id = $2 AND receiver_id = $1)
         ORDER BY created_at DESC, id DESC LIMIT 100
       ) recentes ORDER BY created_at ASC, id ASC`,
      [s.me.id, otherId],
    );
    await query(
      'UPDATE messages SET read_at = now() WHERE receiver_id = $1 AND sender_id = $2 AND read_at IS NULL',
      [s.me.id, otherId],
    );
    return NextResponse.json({ messages: rows.map((m) => shape(m, s.me.id)) });
  } catch (e) { return fail('Deu um problema aqui do nosso lado. Tente de novo.', 500); }
}

// POST multipart: receiverId, body (texto), e opcionalmente
// - file: foto/áudio/arquivo até 2 MB (guardado no banco, sem Blob), ou
// - fileUrl/fileName/fileType/fileSize: já enviado ao Vercel Blob (até 5 MB).
export async function POST(request) {
  try {
    const s = await socialUser();
    if (s.error) return fail(s.error, s.status);
    const form = await request.formData().catch(() => null);
    if (!form) return fail('Não consegui ler esse envio. Tenta de novo.');
    const receiverId = Number(form.get('receiverId'));
    const body = String(form.get('body') || '').trim().slice(0, 2000);
    if (!receiverId || receiverId === s.me.id) return fail('Falta dizer pra quem é a mensagem.');
    if (!(await areFriends(s.me.id, receiverId))) {
      return fail('Vocês precisam ser amigos para conversar. Envie um pedido de amizade primeiro.', 403);
    }

    const uploaded = await readUploadedFile(form);
    if (uploaded.error) return fail(uploaded.error);
    const { fileName, fileType, fileSize, fileData, fileUrl } = uploaded;
    if (!body && !fileName) return fail('Escreva uma mensagem ou anexe um arquivo.');

    const { rows } = await query(
      `INSERT INTO messages (sender_id, receiver_id, body, file_name, file_type, file_size, file_data, file_url)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8)
       RETURNING id, sender_id, body, file_name, file_type, file_size, file_url,
                 (file_data IS NOT NULL) AS has_file, created_at`,
      [s.me.id, receiverId, body, fileName, fileType, fileSize, fileData, fileUrl],
    );
    return NextResponse.json({ ok: true, message: shape(rows[0], s.me.id) });
  } catch (e) { return fail('Deu um problema aqui do nosso lado. Tente de novo.', 500); }
}
