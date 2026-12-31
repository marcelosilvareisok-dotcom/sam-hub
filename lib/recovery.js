// Recuperação de senha do HUB: e-mail opcional + código/link de uso único.
// O código nunca fica guardado em texto puro no banco (só o hash SHA-256),
// vale por pouco tempo e morre depois de usado ou de um novo ser pedido.
// Envio por e-mail via provedor com cota grátis (Resend), chave só no
// servidor: RESEND_API_KEY (+ EMAIL_FROM opcional). Sem chave, a tela avisa
// com carinho e orienta falar com o dono — que também gera código no painel.
import { createHash, randomBytes } from 'crypto';
import { appendFile } from 'fs/promises';
import { query } from '@/lib/db';

export const RESET_TTL_MINUTES = 30; // código pedido pela pessoa (e-mail)
export const OWNER_RESET_TTL_MINUTES = 24 * 60; // código gerado pelo dono

// Valida e normaliza um e-mail opcional. Vazio = sem e-mail (permitido).
export function cleanEmail(value) {
  const email = String(value || '').trim().toLowerCase();
  if (!email) return { email: null };
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
    return { error: 'E-mail inválido. Confira e tente de novo (ou deixe vazio).' };
  }
  return { email };
}

// Telefone opcional é só contato no perfil (privado). NÃO é recuperação:
// código por SMS custa por mensagem e não está implementado.
export function cleanPhone(value) {
  const phone = String(value || '').trim().slice(0, 25);
  if (!phone) return { phone: '' };
  const digits = phone.replace(/\D/g, '');
  if (!/^[+()\-.\s\d]+$/.test(phone) || digits.length < 8 || digits.length > 15) {
    return { error: 'Telefone inválido. Use DDD + número (ou deixe vazio).' };
  }
  return { phone };
}

export function emailProvider() {
  if (process.env.RESEND_API_KEY) return { name: 'resend', label: 'Resend' };
  // Só para teste local (nunca em produção): grava o e-mail num arquivo.
  if (process.env.NODE_ENV !== 'production' && process.env.EMAIL_MOCK_FILE) {
    return { name: 'mock', label: 'Simulado (teste local)' };
  }
  return null;
}

function hashToken(token) {
  return createHash('sha256').update(String(token)).digest('hex');
}

// Cria um código novo para a conta (invalida os anteriores ainda válidos).
// Retorna o código em texto puro — ele só aparece no e-mail/painel, uma vez.
export async function createResetToken(userId, ttlMinutes = RESET_TTL_MINUTES) {
  const token = randomBytes(32).toString('base64url');
  const expiresAt = new Date(Date.now() + ttlMinutes * 60 * 1000);
  await query('UPDATE password_resets SET used_at = now() WHERE user_id = $1 AND used_at IS NULL', [userId]);
  await query(
    'INSERT INTO password_resets (user_id, token_hash, expires_at) VALUES ($1, $2, $3)',
    [userId, hashToken(token), expiresAt.toISOString()],
  );
  return { token, expiresAt };
}

// Confere o código: válido, não usado e dentro da validade. Senão, null.
export async function findResetToken(token) {
  const clean = String(token || '').trim();
  if (!clean || clean.length > 200) return null;
  const { rows } = await query(
    `SELECT r.id, r.user_id, r.expires_at, u.nickname, u.display_name, u.is_admin
     FROM password_resets r JOIN users u ON u.id = r.user_id
     WHERE r.token_hash = $1 AND r.used_at IS NULL AND r.expires_at > now()`,
    [hashToken(clean)],
  );
  return rows[0] || null;
}

export async function consumeResetToken(id, userId) {
  await query('UPDATE password_resets SET used_at = now() WHERE id = $1', [id]);
  // Qualquer outro código pendente da conta morre junto.
  await query('UPDATE password_resets SET used_at = now() WHERE user_id = $1 AND used_at IS NULL', [userId]);
}

function siteOrigin(request) {
  const configured = (process.env.NEXT_PUBLIC_SITE_URL || '').trim().replace(/\/$/, '');
  if (configured) return configured;
  try { return new URL(request.url).origin; } catch { return ''; }
}

// Envia o e-mail de recuperação. Retorna true/false; nunca lança.
export async function sendResetEmail(request, user, token) {
  const provider = emailProvider();
  if (!provider) return false;
  const link = `${siteOrigin(request)}/recuperar-senha?token=${encodeURIComponent(token)}`;
  const subject = 'Recuperar sua senha do HUB 🔑';
  const text = [
    `Olá, ${user.display_name || user.nickname}!`,
    '',
    'Você pediu para recuperar a senha da sua conta no HUB.',
    `Toque no link para criar uma senha nova (vale por ${RESET_TTL_MINUTES} minutos e só pode ser usado uma vez):`,
    link,
    '',
    'Se o link não abrir, entre em "Esqueci minha senha" no HUB e cole este código:',
    token,
    '',
    'Se não foi você que pediu, ignore este e-mail: sua senha continua a mesma.',
    '',
    'HUB ❤️‍🔥 — tudo num só lugar, pra todo mundo.',
  ].join('\n');
  const html = `<div style="font-family:Arial,sans-serif;line-height:1.6;color:#222">
    <p>Olá, <b>${user.display_name || user.nickname}</b>!</p>
    <p>Você pediu para recuperar a senha da sua conta no <b>HUB</b>.</p>
    <p><a href="${link}" style="display:inline-block;background:#e8c476;color:#111;padding:12px 20px;border-radius:12px;text-decoration:none;font-weight:bold">Criar senha nova 🔑</a></p>
    <p>O link vale por ${RESET_TTL_MINUTES} minutos e só pode ser usado uma vez.</p>
    <p>Se não foi você que pediu, ignore este e-mail: sua senha continua a mesma.</p>
    <p>HUB ❤️‍🔥 — tudo num só lugar, pra todo mundo.</p>
  </div>`;

  try {
    if (provider.name === 'mock') {
      await appendFile(process.env.EMAIL_MOCK_FILE, JSON.stringify({ to: user.email, subject, text, link }) + '\n');
      return true;
    }
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 15000);
    try {
      const res = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        signal: controller.signal,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
        },
        body: JSON.stringify({
          from: process.env.EMAIL_FROM || 'HUB <onboarding@resend.dev>',
          to: [user.email],
          subject,
          text,
          html,
        }),
      });
      return res.ok;
    } finally {
      clearTimeout(timer);
    }
  } catch {
    return false;
  }
}
