import { NextResponse } from 'next/server';
import { query } from '@/lib/db';
import { currentUser } from '@/lib/auth';

export const dynamic = 'force-dynamic';

// Baixa o arquivo guardado no banco: público se a contribuição está aprovada;
// pendente/rejeitada, só quem contribuiu ou o dono.
export async function GET(request) {
  try {
    const me = await currentUser();
    const id = Number(new URL(request.url).searchParams.get('id'));
    if (!id) return NextResponse.json({ error: 'Informe o arquivo.' }, { status: 400 });
    const { rows } = await query(
      `SELECT file_name, file_type, file_data FROM contributions
       WHERE id = $1 AND file_data IS NOT NULL
         AND (status = 'aprovada' OR author_id = $2 OR $3)`,
      [id, me?.id || 0, !!me?.isAdmin],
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
