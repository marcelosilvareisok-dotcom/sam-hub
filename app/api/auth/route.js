import { NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { query } from '@/lib/db';
import { createSession, destroySession, currentUser, isAdminNickname, accessState, trialDays } from '@/lib/auth';

export const dynamic = 'force-dynamic';
const fail = (m, s = 400) => NextResponse.json({ error: m }, { status: s });

async function mePayload() {
  const me = await currentUser();
  const config = {
    trialDays: trialDays(),
    mercadoPagoUrl: process.env.NEXT_PUBLIC_MERCADO_PAGO_URL || '',
  };
  if (!me) return { user: null, access: { state: 'visitante', daysLeft: 0 }, config };
  const { rows } = await query('SELECT * FROM users WHERE id = $1', [me.id]);
  const row = rows[0];
  if (!row) return { user: null, access: { state: 'visitante', daysLeft: 0 }, config };
  return {
    user: { id: row.id, nickname: row.nickname, displayName: row.display_name, isAdmin: row.is_admin },
    access: accessState(row),
    config,
  };
}

export async function GET() {
  try { return NextResponse.json(await mePayload()); }
  catch (e) { return fail(e.message, 500); }
}

export async function POST(request) {
  try {
    const data = await request.json().catch(() => ({}));
    if (data.action === 'logout') { await destroySession(); return NextResponse.json({ ok: true }); }
    const nickname = String(data.nickname || '').trim().toLowerCase();
    const password = String(data.password || '');
    if (!/^[a-z0-9_.-]{3,30}$/.test(nickname)) return fail('Apelido: 3 a 30 letras minúsculas, números, ponto, hífen ou underline.');
    if (password.length < 6) return fail('A senha precisa ter pelo menos 6 caracteres.');

    if (data.action === 'register') {
      const displayName = String(data.displayName || '').trim().slice(0, 60) || nickname;
      const hash = await bcrypt.hash(password, 10);
      try {
        const { rows } = await query(
          'INSERT INTO users (nickname, display_name, password_hash, is_admin) VALUES ($1,$2,$3,$4) RETURNING *',
          [nickname, displayName, hash, isAdminNickname(nickname)],
        );
        await createSession(rows[0]);
        return NextResponse.json({ ok: true });
      } catch (e) {
        if (e.code === '23505') return fail('Esse apelido já existe. Escolha outro ou faça login.');
        throw e;
      }
    }
    if (data.action === 'login') {
      const { rows } = await query('SELECT * FROM users WHERE nickname = $1', [nickname]);
      const user = rows[0];
      if (!user || !(await bcrypt.compare(password, user.password_hash))) return fail('Apelido ou senha incorretos.', 401);
      if (!user.is_admin && isAdminNickname(nickname)) {
        const upd = await query('UPDATE users SET is_admin = TRUE WHERE id = $1 RETURNING *', [user.id]);
        await createSession(upd.rows[0]);
      } else await createSession(user);
      return NextResponse.json({ ok: true });
    }
    return fail('Ação desconhecida.');
  } catch (e) { return fail(e.message || 'Erro no servidor.', 500); }
}
