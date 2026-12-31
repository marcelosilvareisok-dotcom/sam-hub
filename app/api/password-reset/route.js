import { NextResponse } from 'next/server';
import { query } from '@/lib/db';
import { cleanEmail, createResetToken, emailProvider, sendResetEmail, RESET_TTL_MINUTES } from '@/lib/recovery';

export const dynamic = 'force-dynamic';

// "Esqueci minha senha": a pessoa informa apelido OU e-mail.
// A resposta é sempre genérica — nunca revela se a conta ou o e-mail existe.
// Só envia se a conta tiver e-mail cadastrado e o provedor estiver ligado.
const GENERIC = 'Se essa conta tiver um e-mail cadastrado, enviamos um link de recuperação para ele. Confira sua caixa de entrada (e o spam) — o link vale por '
  + RESET_TTL_MINUTES + ' minutos. Se você não cadastrou e-mail, fale com o dono do HUB, que ele te ajuda a recuperar. 🙏';

export async function POST(request) {
  try {
    const data = await request.json().catch(() => ({}));
    const identifier = String(data.identifier || '').trim().toLowerCase();

    if (!emailProvider()) {
      // Sem provedor ligado, o aviso é o mesmo para todo mundo.
      return NextResponse.json({
        ok: true,
        emailEnabled: false,
        message: 'A recuperação por e-mail ainda não está ligada no HUB. Fale com o dono (Marcelo), que ele gera um código de recuperação para você no painel dele. 🙏',
      });
    }

    if (identifier) {
      const isEmail = identifier.includes('@');
      const validEmail = isEmail ? cleanEmail(identifier).email : null;
      const { rows } = isEmail
        ? (validEmail
          ? await query('SELECT * FROM users WHERE lower(email) = $1', [validEmail])
          : { rows: [] })
        : await query('SELECT * FROM users WHERE nickname = $1', [identifier]);
      const user = rows[0];
      if (user?.email) {
        // Anti-spam simples: no máximo um envio por minuto por conta.
        const recent = await query(
          `SELECT 1 FROM password_resets
           WHERE user_id = $1 AND created_at > now() - interval '1 minute' LIMIT 1`,
          [user.id],
        );
        if (!recent.rows.length) {
          const { token } = await createResetToken(user.id);
          await sendResetEmail(request, user, token); // falha de envio não vaza na resposta
        }
      }
    }

    return NextResponse.json({ ok: true, emailEnabled: true, message: GENERIC });
  } catch {
    // Nem erro interno pode revelar se a conta existe.
    return NextResponse.json({ ok: true, emailEnabled: !!emailProvider(), message: GENERIC });
  }
}
