import { NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { query } from '@/lib/db';
import { createSession } from '@/lib/auth';
import { findResetToken, consumeResetToken } from '@/lib/recovery';

export const dynamic = 'force-dynamic';
const fail = (m, s = 400) => NextResponse.json({ error: m }, { status: s });

// Define a senha nova com o código/link de recuperação (uso único).
export async function POST(request) {
  try {
    const data = await request.json().catch(() => ({}));
    const password = String(data.password || '');
    const confirm = String(data.confirmPassword ?? data.password ?? '');
    if (password.length < 6) return fail('A senha nova precisa ter pelo menos 6 caracteres.');
    if (password !== confirm) return fail('As duas senhas não batem. Confere com o olhinho e tenta de novo.');

    const reset = await findResetToken(data.token);
    if (!reset) return fail('Esse código não vale mais. Pede um novo em "Esqueci minha senha" ou fala com o dono do HUB.');

    const hash = await bcrypt.hash(password, 10);
    const { rows } = await query(
      'UPDATE users SET password_hash = $1 WHERE id = $2 RETURNING *',
      [hash, reset.user_id],
    );
    await consumeResetToken(reset.id, reset.user_id);
    await query('INSERT INTO access_logs (user_id, event) VALUES ($1, $2)', [reset.user_id, 'senha-recuperada']);
    await createSession(rows[0]); // já entra direto, sem precisar digitar de novo
    return NextResponse.json({ ok: true, nickname: rows[0].nickname });
  } catch (e) { return fail(e.message || 'Deu um problema aqui do nosso lado. Tente de novo.', 500); }
}
