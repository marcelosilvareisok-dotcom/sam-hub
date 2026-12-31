import { NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { query } from '@/lib/db';
import { createSession, destroySession, currentUser, isAdminNickname, accessState, permissionState } from '@/lib/auth';
import { TERMS_VERSION } from '@/lib/terms';
import { cleanEmail } from '@/lib/recovery';
import { googleEnabled } from '@/lib/google';

export const dynamic = 'force-dynamic';
const fail = (m, s = 400) => NextResponse.json({ error: m }, { status: s });

async function mePayload() {
  const me = await currentUser();
  // O botão "Entrar com Google" só aparece com as chaves ligadas na Vercel.
  if (!me) return { user: null, access: { state: 'visitante' }, permissions: permissionState(null), googleEnabled: googleEnabled() };
  const { rows } = await query('SELECT * FROM users WHERE id = $1', [me.id]);
  const row = rows[0];
  if (!row) return { user: null, access: { state: 'visitante' }, permissions: permissionState(null), googleEnabled: googleEnabled() };
  return {
    googleEnabled: googleEnabled(),
    user: { id: row.id, nickname: row.nickname, displayName: row.display_name, isAdmin: row.is_admin, email: row.email || '', welcomeSeen: !!row.welcome_seen, celebrationSeen: row.celebration_seen !== false, termsAcceptedAt: row.terms_accepted_at || null, termsVersion: row.terms_version || '' },
    access: accessState(row),
    permissions: permissionState(row),
  };
}

// Registra a entrada para o painel do dono (logs/status de acesso).
async function logAccess(userId, event) {
  await query('INSERT INTO access_logs (user_id, event) VALUES ($1, $2)', [userId, event]);
  await query('UPDATE users SET last_login_at = now(), login_count = login_count + 1 WHERE id = $1', [userId]);
}

export async function GET() {
  try { return NextResponse.json(await mePayload()); }
  catch (e) { return fail(e.message, 500); }
}

export async function POST(request) {
  try {
    const data = await request.json().catch(() => ({}));
    if (data.action === 'logout') { await destroySession(); return NextResponse.json({ ok: true }); }
    // Comemoração de boas-vindas já apareceu: marca na conta pra não
    // repetir a cada login (o aparelho também guarda a marca).
    if (data.action === 'celebration-seen') {
      const me = await currentUser();
      if (!me) return fail('Entra na tua conta pra usar essa parte.', 401);
      await query('UPDATE users SET celebration_seen = TRUE WHERE id = $1', [me.id]);
      return NextResponse.json({ ok: true });
    }
    const nickname = String(data.nickname || '').trim().toLowerCase();
    const password = String(data.password || '');
    if (password.length < 6) return fail('A senha precisa ter pelo menos 6 caracteres.');

    if (data.action === 'register') {
      if (!/^[a-z0-9_.-]{3,30}$/.test(nickname)) return fail('Apelido: 3 a 30 letras minúsculas, números, ponto, hífen ou underline.');
      const accepted = data.termsAccepted === true || data.termsAccepted === 'on' || data.termsAccepted === 'true';
      if (!accepted) return fail('Pra criar a conta, marca que leu e aceita os Termos de Uso e Privacidade.');
      // E-mail é opcional: serve só para recuperar a senha, nunca fica público.
      const cleaned = cleanEmail(data.email);
      if (cleaned.error) return fail(cleaned.error);
      const displayName = String(data.displayName || '').trim().slice(0, 60) || nickname;
      const hash = await bcrypt.hash(password, 10);
      try {
        const { rows } = await query(
          'INSERT INTO users (nickname, display_name, password_hash, is_admin, email, terms_accepted_at, terms_version, celebration_seen) VALUES ($1,$2,$3,$4,$5,now(),$6,FALSE) RETURNING *',
          [nickname, displayName, hash, isAdminNickname(nickname), cleaned.email, TERMS_VERSION],
        );
        await logAccess(rows[0].id, 'cadastro');
        await createSession(rows[0]);
        return NextResponse.json({ ok: true, isNew: true });
      } catch (e) {
        if (e.code === '23505') {
          return fail(String(e.constraint || '').includes('email')
            ? 'Esse e-mail já está em outra conta. Use outro e-mail ou deixe vazio.'
            : 'Esse apelido já existe. Escolha outro ou faça login.');
        }
        throw e;
      }
    }
    if (data.action === 'login') {
      // Entra com apelido ou com o e-mail cadastrado.
      const identifier = String(data.identifier || data.nickname || '').trim().toLowerCase();
      const { rows } = identifier.includes('@')
        ? await query('SELECT * FROM users WHERE lower(email) = $1', [identifier])
        : await query('SELECT * FROM users WHERE nickname = $1', [identifier]);
      const user = rows[0];
      if (!user || !(await bcrypt.compare(password, user.password_hash))) return fail('Apelido, e-mail ou senha não conferem. Confere e tenta de novo.', 401);
      let logged = user;
      if (!user.is_admin && isAdminNickname(user.nickname)) {
        const upd = await query('UPDATE users SET is_admin = TRUE WHERE id = $1 RETURNING *', [user.id]);
        logged = upd.rows[0];
      }
      await logAccess(logged.id, 'login');
      await createSession(logged);
      return NextResponse.json({ ok: true });
    }
    return fail('Não entendi esse pedido.');
  } catch (e) { return fail(e.message || 'Deu um problema aqui do nosso lado. Tente de novo.', 500); }
}
