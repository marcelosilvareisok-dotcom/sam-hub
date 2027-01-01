import { NextResponse } from 'next/server';
import { query } from '@/lib/db';
import { socialUser } from '@/lib/social';

export const dynamic = 'force-dynamic';

// Baixa o arquivo guardado no banco — só quem participa da conversa.
export async function GET(request) {
  try {
    const s = await socialUser();
    if (s.error) return NextResponse.json({ error: s.error }, { status: s.status });
    const id = Number(new URL(request.url).searchParams.get('id'));
    if (!id) return NextResponse.json({ error: 'Informe o arquivo.' }, { status: 400 });
    const { rows } = await query(
      `SELECT file_name, file_type, file_data FROM messages
       WHERE id = $1 AND file_data IS NOT NULL
         AND (sender_id = $2 OR receiver_id = $2)`,
      [id, s.me.id],
    );
    if (!rows[0]) return NextResponse.json({ error: 'Arquivo não encontrado.' }, { status: 404 });
    const { file_name, file_type, file_data } = rows[0];
    return new NextResponse(file_data, {
      headers: {
        'Content-Type': file_type || 'application/octet-stream',
        'Content-Disposition': `inline; filename="${encodeURIComponent(file_name || 'arquivo')}"`,
        'Cache-Control': 'private, no-store',
      },
    });
  } catch (e) { return NextResponse.json({ error: 'Deu um problema aqui do nosso lado. Tente de novo.' }, { status: 500 }); }
}
