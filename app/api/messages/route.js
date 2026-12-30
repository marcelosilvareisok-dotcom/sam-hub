import { NextResponse } from 'next/server';
import { query } from '@/lib/db';
import { socialUser, areFriends, ALLOWED_FILE_TYPES, MAX_FILE_BLOB, MAX_FILE_DB } from '@/lib/social';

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
    if (!otherId) return fail('Informe com quem é a conversa.');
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
  } catch (e) { return fail(e.message, 500); }
}

// POST multipart: receiverId, body (texto), e opcionalmente
// - file: foto/áudio/arquivo até 2 MB (guardado no banco, sem Blob), ou
// - fileUrl/fileName/fileType/fileSize: já enviado ao Vercel Blob (até 5 MB).
export async function POST(request) {
  try {
    const s = await socialUser();
    if (s.error) return fail(s.error, s.status);
    const form = await request.formData().catch(() => null);
    if (!form) return fail('Envio inválido.');
    const receiverId = Number(form.get('receiverId'));
    const body = String(form.get('body') || '').trim().slice(0, 2000);
    if (!receiverId || receiverId === s.me.id) return fail('Informe para quem é a mensagem.');
    if (!(await areFriends(s.me.id, receiverId))) {
      return fail('Vocês precisam ser amigos para conversar. Envie um pedido de amizade primeiro.', 403);
    }

    let fileName = null, fileType = null, fileSize = null, fileData = null, fileUrl = null;
    const blobUrl = String(form.get('fileUrl') || '');
    const file = form.get('file');
    if (blobUrl) {
      let parsed;
      try { parsed = new URL(blobUrl); } catch { return fail('Endereço do arquivo inválido.'); }
      if (!parsed.hostname.endsWith('.blob.vercel-storage.com')) {
        return fail('Endereço do arquivo inválido.');
      }
      fileUrl = blobUrl;
      fileName = String(form.get('fileName') || 'arquivo').slice(0, 200);
      fileType = String(form.get('fileType') || '');
      fileSize = Number(form.get('fileSize')) || null;
      if (!ALLOWED_FILE_TYPES.includes(fileType)) {
        return fail('Tipo de arquivo não permitido. Envie foto, áudio, PDF, ZIP ou texto.');
      }
      if (fileSize && fileSize > MAX_FILE_BLOB) return fail('O arquivo pode ter no máximo 5 MB.');
    } else if (file && typeof file === 'object' && file.size > 0) {
      if (!ALLOWED_FILE_TYPES.includes(file.type)) {
        return fail('Tipo de arquivo não permitido. Envie foto, áudio, PDF, ZIP ou texto.');
      }
      if (file.size > MAX_FILE_DB) {
        return fail('Sem o Vercel Blob, o arquivo pode ter no máximo 2 MB. Com o Blob criado no projeto, vai até 5 MB (veja o README).');
      }
      fileName = String(file.name || 'arquivo').slice(0, 200);
      fileType = file.type;
      fileSize = file.size;
      fileData = Buffer.from(await file.arrayBuffer());
    }
    if (!body && !fileName) return fail('Escreva uma mensagem ou anexe um arquivo.');

    const { rows } = await query(
      `INSERT INTO messages (sender_id, receiver_id, body, file_name, file_type, file_size, file_data, file_url)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8)
       RETURNING id, sender_id, body, file_name, file_type, file_size, file_url,
                 (file_data IS NOT NULL) AS has_file, created_at`,
      [s.me.id, receiverId, body, fileName, fileType, fileSize, fileData, fileUrl],
    );
    return NextResponse.json({ ok: true, message: shape(rows[0], s.me.id) });
  } catch (e) { return fail(e.message, 500); }
}
