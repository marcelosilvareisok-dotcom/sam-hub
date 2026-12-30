import { handleUpload } from '@vercel/blob/client';
import { NextResponse } from 'next/server';
import { socialUser, ALLOWED_FILE_TYPES, MAX_FILE_BLOB } from '@/lib/social';

export const dynamic = 'force-dynamic';

// Permite o navegador enviar foto/áudio/arquivo direto ao Vercel Blob
// (até 5 MB), sem passar pelo limite das funções da Vercel.
// Só funciona se o Blob estiver criado no projeto (BLOB_READ_WRITE_TOKEN);
// sem ele, a conversa usa o envio pelo servidor (até 2 MB no banco).
export async function POST(request) {
  const body = await request.json().catch(() => ({}));
  try {
    const jsonResponse = await handleUpload({
      body,
      request,
      onBeforeGenerateToken: async () => {
        const s = await socialUser();
        if (s.error) throw new Error(s.error);
        return {
          allowedContentTypes: ALLOWED_FILE_TYPES,
          maximumSizeInBytes: MAX_FILE_BLOB,
          addRandomSuffix: true,
        };
      },
      onUploadCompleted: async () => {},
    });
    return NextResponse.json(jsonResponse);
  } catch (e) {
    return NextResponse.json({ error: e.message }, { status: 400 });
  }
}
