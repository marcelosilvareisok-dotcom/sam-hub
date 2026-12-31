import { NextResponse } from 'next/server';
import { randomBytes } from 'crypto';
import bcrypt from 'bcryptjs';
import { query } from '@/lib/db';
import { createSession, isAdminNickname } from '@/lib/auth';
import { googleEnabled, googleProfile, nicknameBase } from '@/lib/google';
import { TERMS_VERSION } from '@/lib/terms';

export const dynamic = 'force-dynamic';

// Volta do Google: confere o state, pega o perfil confirmado e entra —
// na conta já ligada ao Google, na conta com o mesmo e-mail (ligando as
// duas) ou numa conta nova. A sessão é a mesma do login com senha.
export async function GET(request) {
  const url = new URL(request.url);
  const origin = url.origin;
  const back = (param) => {
    const res = NextResponse.redirect(`${origin}/?google=${param}`);
    res.cookies.delete('hub_google_state');
    return res;
  };
  try {
    if (!googleEnabled()) return back('em-breve');
    const code = url.searchParams.get('code');
    const state = url.searchParams.get('state');
    const savedState = request.cookies.get('hub_google_state')?.value;
    if (!code || !state || !savedState || state !== savedState) return back('erro');

    const profile = await googleProfile(origin, code);

    // 1) Conta já ligada a este Google.
    let { rows } = await query('SELECT * FROM users WHERE google_sub = $1', [profile.sub]);
    let user = rows[0];
    let event = 'login-google';

    // 2) Conta com o mesmo e-mail confirmado: liga o Google nela
    //    (quem já usa apelido/senha não ganha conta duplicada).
    if (!user) {
      ({ rows } = await query('SELECT * FROM users WHERE lower(email) = $1', [profile.email]));
      user = rows[0];
      if (user) {
        const upd = await query(
          'UPDATE users SET google_sub = $1 WHERE id = $2 RETURNING *',
          [profile.sub, user.id],
        );
        user = upd.rows[0];
      }
    }

    // 3) Conta nova: apelido gerado do nome/e-mail, sem colidir e nunca
    //    o apelido do dono. Sem senha utilizável (a pessoa entra pelo
    //    Google; se quiser senha, cria pelo "Esqueci minha senha").
    //    Entrar pelo Google vale como aceite dos Termos (registrado).
    if (!user) {
      const base = nicknameBase(profile.name, profile.email);
      const hash = await bcrypt.hash(randomBytes(32).toString('hex'), 10);
      for (let attempt = 0; attempt < 50 && !user; attempt++) {
        const nickname = attempt === 0 ? base : `${base.slice(0, 24)}${attempt + 1}`;
        if (isAdminNickname(nickname)) continue;
        try {
          const ins = await query(
            `INSERT INTO users (nickname, display_name, password_hash, is_admin, email, google_sub, terms_accepted_at, terms_version, celebration_seen)
             VALUES ($1,$2,$3,FALSE,$4,$5,now(),$6,FALSE) RETURNING *`,
            [nickname, profile.name || nickname, hash, profile.email, profile.sub, TERMS_VERSION],
          );
          user = ins.rows[0];
          event = 'cadastro-google';
        } catch (e) {
          if (e.code !== '23505') throw e;
          // Apelido ou e-mail ocupou no meio do caminho: tenta o próximo
          // apelido; se foi o e-mail, a conta já existe — busca e liga.
          const again = await query('SELECT * FROM users WHERE lower(email) = $1 OR google_sub = $2', [profile.email, profile.sub]);
          if (again.rows[0]) {
            user = again.rows[0];
            if (!user.google_sub) {
              const upd = await query('UPDATE users SET google_sub = $1 WHERE id = $2 RETURNING *', [profile.sub, user.id]);
              user = upd.rows[0];
            }
          }
        }
      }
      if (!user) return back('erro');
    }

    await query('INSERT INTO access_logs (user_id, event) VALUES ($1, $2)', [user.id, event]);
    await query('UPDATE users SET last_login_at = now(), login_count = login_count + 1 WHERE id = $1', [user.id]);
    await createSession(user);
    // Conta nova pelo Google: a home mostra a comemoração de boas-vindas
    // (a marca na conta garante que é só na primeira vez).
    return back(event === 'cadastro-google' ? 'novo' : 'ok');
  } catch {
    return back('erro');
  }
}
