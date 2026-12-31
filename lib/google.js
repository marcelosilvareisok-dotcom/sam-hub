// "Entrar com Google" — OAuth 2.0 (authorization code) direto no servidor,
// sem biblioteca nova. As chaves ficam só no servidor (variáveis da Vercel):
// GOOGLE_CLIENT_ID e GOOGLE_CLIENT_SECRET. Sem elas, o botão nem aparece
// e nada quebra. Veja o passo a passo no README (Etapa 4.2).

export function googleEnabled() {
  return !!(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET);
}

// O endereço de retorno acompanha o domínio que a pessoa está usando
// (hubcriadopormarcelo.vercel.app ou sam-hub-eight.vercel.app) — os dois
// precisam estar cadastrados na credencial do Google Cloud.
export function googleRedirectUri(origin) {
  return `${origin}/api/auth/google/callback`;
}

export function googleAuthUrl(origin, state) {
  const params = new URLSearchParams({
    client_id: process.env.GOOGLE_CLIENT_ID,
    redirect_uri: googleRedirectUri(origin),
    response_type: 'code',
    scope: 'openid email profile',
    state,
    prompt: 'select_account',
  });
  return `https://accounts.google.com/o/oauth2/v2/auth?${params}`;
}

// Troca o código pelo id_token e confere a assinatura no próprio Google
// (tokeninfo), o destinatário (aud) e a validade. Devolve os dados da
// pessoa ou lança erro com mensagem simples.
export async function googleProfile(origin, code) {
  const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      code,
      client_id: process.env.GOOGLE_CLIENT_ID,
      client_secret: process.env.GOOGLE_CLIENT_SECRET,
      redirect_uri: googleRedirectUri(origin),
      grant_type: 'authorization_code',
    }),
  });
  const token = await tokenRes.json().catch(() => ({}));
  if (!tokenRes.ok || !token.id_token) throw new Error('O Google não confirmou a entrada. Tenta de novo.');

  const infoRes = await fetch(`https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(token.id_token)}`);
  const info = await infoRes.json().catch(() => ({}));
  const okIssuer = info.iss === 'accounts.google.com' || info.iss === 'https://accounts.google.com';
  if (!infoRes.ok || info.aud !== process.env.GOOGLE_CLIENT_ID || !okIssuer
      || !info.sub || Number(info.exp) * 1000 < Date.now()) {
    throw new Error('O Google não confirmou a entrada. Tenta de novo.');
  }
  const email = String(info.email || '').trim().toLowerCase();
  if (!email || String(info.email_verified) !== 'true') {
    throw new Error('Sua conta do Google precisa ter um e-mail confirmado pra entrar por aqui.');
  }
  return { sub: String(info.sub), email, name: String(info.name || '').trim().slice(0, 60) };
}

// Apelido a partir do nome/e-mail, no padrão do HUB (3 a 30 caracteres).
export function nicknameBase(name, email) {
  const slug = (s) => String(s || '')
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .toLowerCase().replace(/[^a-z0-9]+/g, '.')
    .replace(/^\.+|\.+$/g, '').slice(0, 24);
  const base = slug(name) || slug(String(email || '').split('@')[0]);
  return base.length >= 3 ? base : 'membro';
}
