import { cookies } from 'next/headers';
import { SignJWT, jwtVerify } from 'jose';

const COOKIE = 'sam_hub_sessao';

function secret() {
  const s = process.env.AUTH_SECRET;
  if (!s || s.length < 16) throw new Error('AUTH_SECRET não configurada (mínimo 16 caracteres). Veja o README.md.');
  return new TextEncoder().encode(s);
}

// SAM Hub é 100% gratuito: sem paywall, sem planos, sem cobrança e sem
// bloqueio por "teste expirado". O que existe é o controle do dono:
// permissões por usuário (recursos + janelas de data/horário).
export function accessState(userRow) {
  if (!userRow) return { state: 'visitante' };
  return { state: userRow.is_admin ? 'dono' : 'membro' };
}

function hourInBelem(date = new Date()) {
  return Number(new Intl.DateTimeFormat('pt-BR', {
    timeZone: 'America/Belem', hour: 'numeric', hourCycle: 'h23',
  }).format(date));
}

// Permissões efetivas de um usuário (dono sempre pode tudo).
export function permissionState(userRow, now = new Date()) {
  if (!userRow) return { canSuggest: false, canAccessBoxes: false, canSocial: false, withinWindow: false, reason: 'Faça login para usar.' };
  if (userRow.is_admin) return { canSuggest: true, canAccessBoxes: true, canSocial: true, socialEnabled: true, withinWindow: true, reason: '' };
  let withinWindow = true;
  let reason = '';
  if (userRow.access_start && now < new Date(userRow.access_start)) {
    withinWindow = false;
    reason = `Seu acesso começa em ${new Date(userRow.access_start).toLocaleString('pt-BR', { timeZone: 'America/Belem' })}.`;
  } else if (userRow.access_end && now > new Date(userRow.access_end)) {
    withinWindow = false;
    reason = 'Seu período de acesso definido pelo dono terminou. Fale com o Marcelo para liberar de novo.';
  } else if (userRow.allowed_hours_start != null && userRow.allowed_hours_end != null) {
    const h = hourInBelem(now);
    const a = userRow.allowed_hours_start, b = userRow.allowed_hours_end;
    withinWindow = a <= b ? (h >= a && h < b) : (h >= a || h < b);
    if (!withinWindow) reason = `Fora do horário liberado para você (${a}h às ${b}h, horário de Belém).`;
  }
  return {
    canSuggest: !!userRow.can_suggest && withinWindow,
    canAccessBoxes: !!userRow.can_access_boxes && withinWindow,
    canSocial: userRow.can_social !== false && withinWindow,
    suggestEnabled: !!userRow.can_suggest,
    boxesEnabled: !!userRow.can_access_boxes,
    socialEnabled: userRow.can_social !== false,
    withinWindow,
    reason,
  };
}

export async function createSession(user) {
  const token = await new SignJWT({ nickname: user.nickname, displayName: user.display_name, isAdmin: !!user.is_admin })
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject(String(user.id))
    .setIssuedAt()
    .setExpirationTime('30d')
    .sign(secret());
  const store = await cookies();
  store.set(COOKIE, token, {
    httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production',
    path: '/', maxAge: 60 * 60 * 24 * 30,
  });
}

export async function destroySession() {
  const store = await cookies();
  store.delete(COOKIE);
}

export async function currentUser() {
  const store = await cookies();
  const token = store.get(COOKIE)?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secret());
    return { id: Number(payload.sub), nickname: payload.nickname, displayName: payload.displayName, isAdmin: !!payload.isAdmin };
  } catch { return null; }
}

export function isAdminNickname(nickname) {
  const admin = (process.env.ADMIN_NICKNAME || '').trim().toLowerCase();
  return !!admin && nickname.trim().toLowerCase() === admin;
}
