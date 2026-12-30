import { query } from '@/lib/db';
import { currentUser, permissionState } from '@/lib/auth';

// Limites de arquivo nas conversas (iguais na tela, no servidor e no README).
export const MAX_FILE_BLOB = 5 * 1024 * 1024; // com Vercel Blob: até 5 MB
export const MAX_FILE_DB = 2 * 1024 * 1024; // sem Blob (guardado no banco): até 2 MB

export const ALLOWED_FILE_TYPES = [
  'image/png', 'image/jpeg', 'image/gif', 'image/webp',
  'audio/mpeg', 'audio/ogg', 'audio/wav', 'audio/x-wav', 'audio/mp4', 'audio/webm', 'audio/aac',
  'application/pdf', 'application/zip', 'application/x-zip-compressed', 'text/plain',
];

// Usuário logado + permissão "social" conferida no servidor.
// Retorna { me, row, permissions } ou { error, status }.
export async function socialUser() {
  const me = await currentUser();
  if (!me) return { error: 'Faça login para usar a parte social.', status: 401 };
  const { rows } = await query('SELECT * FROM users WHERE id = $1', [me.id]);
  const row = rows[0];
  if (!row) return { error: 'Conta não encontrada. Faça login de novo.', status: 401 };
  const permissions = permissionState(row);
  if (!permissions.canSocial) {
    return {
      error: permissions.reason || 'O dono desativou a parte social (ideias, amigos e conversa) para a sua conta. Fale com o Marcelo.',
      status: 403,
    };
  }
  return { me, row, permissions };
}

export async function areFriends(a, b) {
  const { rows } = await query(
    `SELECT 1 FROM friendships WHERE status = 'aceita'
     AND ((requester_id = $1 AND addressee_id = $2) OR (requester_id = $2 AND addressee_id = $1))`,
    [a, b],
  );
  return rows.length > 0;
}
