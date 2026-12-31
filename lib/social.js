import { query } from '@/lib/db';
import { currentUser, permissionState } from '@/lib/auth';

// Limites de arquivo nas conversas (iguais na tela, no servidor e no README).
export const MAX_FILE_BLOB = 20 * 1024 * 1024; // com Vercel Blob: até 20 MB (músicas)
export const MAX_FILE_DB = 2 * 1024 * 1024; // sem Blob (guardado no banco): até 2 MB

export const ALLOWED_FILE_TYPES = [
  'image/png', 'image/jpeg', 'image/gif', 'image/webp',
  'audio/mpeg', 'audio/mp3', 'audio/ogg', 'audio/opus', 'audio/wav', 'audio/x-wav', 'audio/wave', 'audio/mp4', 'audio/x-m4a', 'audio/m4a', 'audio/webm', 'audio/aac', 'audio/flac', 'audio/x-flac', 'audio/amr', 'audio/3gpp', 'audio/basic',
  'application/pdf', 'application/zip', 'application/x-zip-compressed', 'text/plain',
];

// Usuário logado + permissão "social" conferida no servidor.
// Retorna { me, row, permissions } ou { error, status }.
export async function socialUser() {
  const me = await currentUser();
  if (!me) return { error: 'Entra na tua conta pra usar essa parte.', status: 401 };
  const { rows } = await query('SELECT * FROM users WHERE id = $1', [me.id]);
  const row = rows[0];
  if (!row) return { error: 'Não achei tua conta. Entra de novo.', status: 401 };
  const permissions = permissionState(row);
  if (!permissions.canSocial) {
    return {
      error: permissions.reason || 'A parte social está desligada na sua conta. Fala com o Marcelo.',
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

// Redes de cada pessoa: campos opcionais do perfil, editados pela própria pessoa.
export const LINK_FIELDS = [
  { key: 'whatsapp', column: 'link_whatsapp', label: 'WhatsApp', icon: '', placeholder: 'https://wa.me/55...' },
  { key: 'instagram', column: 'link_instagram', label: 'Instagram', icon: '', placeholder: 'https://instagram.com/seuusuario' },
  { key: 'facebook', column: 'link_facebook', label: 'Facebook', icon: '', placeholder: 'https://facebook.com/suapagina' },
  { key: 'tiktok', column: 'link_tiktok', label: 'TikTok', icon: '', placeholder: 'https://tiktok.com/@seuusuario' },
  { key: 'youtube', column: 'link_youtube', label: 'YouTube', icon: '', placeholder: 'https://youtube.com/@seucanal' },
  { key: 'site', column: 'link_site', label: 'Site / outro', icon: '', placeholder: 'https://...' },
];

// Só http/https. Vazio = sem link. Sem esquema, completa com https://.
export function cleanHttpUrl(value, label = 'Link') {
  const raw = String(value || '').trim().slice(0, 500);
  if (!raw) return { url: '' };
  const withScheme = /^https?:\/\//i.test(raw) ? raw : `https://${raw}`;
  let parsed;
  try { parsed = new URL(withScheme); } catch { return { error: `${label} inválido. Confira o endereço.` }; }
  if (!['http:', 'https:'].includes(parsed.protocol) || !parsed.hostname.includes('.')) {
    return { error: `${label} inválido. Use um endereço http:// ou https://.` };
  }
  return { url: parsed.toString() };
}

export function linksFromRow(row) {
  if (!row) return [];
  return LINK_FIELDS
    .map((f) => ({ key: f.key, label: f.label, icon: f.icon, url: row[f.column] || '' }))
    .filter((l) => l.url);
}

// Arquivo enviado num formulário (conversa e Contribua, mesmos limites):
// - fileUrl/...: já enviado ao Vercel Blob (até 5 MB), hostname conferido;
// - file: pelo servidor, guardado no banco (até 2 MB).
// Retorna { fileName, fileType, fileSize, fileData, fileUrl } (tudo null sem arquivo) ou { error }.
export async function readUploadedFile(form) {
  const empty = { fileName: null, fileType: null, fileSize: null, fileData: null, fileUrl: null };
  const blobUrl = String(form.get('fileUrl') || '');
  const file = form.get('file');
  if (blobUrl) {
    let parsed;
    try { parsed = new URL(blobUrl); } catch { return { error: 'Endereço do arquivo inválido.' }; }
    if (!parsed.hostname.endsWith('.blob.vercel-storage.com')) return { error: 'Endereço do arquivo inválido.' };
    const fileType = String(form.get('fileType') || '');
    const fileSize = Number(form.get('fileSize')) || null;
    if (!ALLOWED_FILE_TYPES.includes(fileType)) {
      return { error: 'Tipo de arquivo não permitido. Envie foto, áudio, PDF, ZIP ou texto.' };
    }
    if (fileSize && fileSize > MAX_FILE_BLOB) return { error: 'O arquivo pode ter no máximo 20 MB.' };
    return { ...empty, fileUrl: blobUrl, fileName: String(form.get('fileName') || 'arquivo').slice(0, 200), fileType, fileSize };
  }
  if (file && typeof file === 'object' && file.size > 0) {
    if (!ALLOWED_FILE_TYPES.includes(file.type)) {
      return { error: 'Tipo de arquivo não permitido. Envie foto, áudio, PDF, ZIP ou texto.' };
    }
    if (file.size > MAX_FILE_DB) {
      return { error: 'Sem o Vercel Blob, o arquivo pode ter no máximo 2 MB. Com o Blob criado no projeto, vai até 5 MB (veja o README).' };
    }
    return {
      ...empty,
      fileName: String(file.name || 'arquivo').slice(0, 200),
      fileType: file.type,
      fileSize: file.size,
      fileData: Buffer.from(await file.arrayBuffer()),
    };
  }
  return empty;
}

// Temas simples da página pública de links (/u/apelido), nas cores dos
// elementos que o HUB já usa — sem mudar a identidade do site.
export const PAGE_THEMES = [
  { key: 'coracao', label: 'Coração', color: '#ff7a9e' },
  { key: 'agua', label: 'Água', color: '#6ec3ff' },
  { key: 'terra', label: 'Terra', color: '#7bc47f' },
  { key: 'fogo', label: 'Fogo', color: '#ffb347' },
];
export function cleanPageTheme(value) {
  return PAGE_THEMES.some((t) => t.key === value) ? value : 'coracao';
}

// Ranking (ideias/contribuições): votos recebidos hoje, nesta semana ou no
// total. Datas no horário de Belém, como o resto do HUB.
// Retorna a condição SQL sobre a coluna de data do voto (alias v).
// Personalização da página de cada pessoa: o que aparece e em que ordem.
export const PAGE_SECTIONS = ['projetos', 'redes', 'links', 'ideias', 'contribuicoes'];
export function cleanPageOrder(value) {
  const list = (Array.isArray(value) ? value : String(value || '').split(','))
    .map((s) => String(s).trim()).filter((s) => PAGE_SECTIONS.includes(s));
  const unique = [...new Set(list)];
  return [...unique, ...PAGE_SECTIONS.filter((s) => !unique.includes(s))];
}
export function sectionsFromRow(row) {
  if (!row) return { projetos: true, redes: true, links: true, ideias: true, contribuicoes: true, order: [...PAGE_SECTIONS] };
  return {
    projetos: row.show_projects !== false,
    redes: row.show_networks !== false,
    links: row.show_links !== false,
    ideias: row.show_ideas !== false,
    contribuicoes: row.show_contributions !== false,
    order: cleanPageOrder(row.page_order),
  };
}

export function rankingPeriod(value) {
  const period = ['hoje', 'semana', 'tudo'].includes(value) ? value : 'semana';
  const belem = "(v.created_at AT TIME ZONE 'America/Belem')";
  const today = "(now() AT TIME ZONE 'America/Belem')::date";
  const cond = period === 'hoje'
    ? `${belem}::date = ${today}`
    : period === 'semana'
      ? `${belem}::date >= date_trunc('week', ${today})::date`
      : 'TRUE';
  return { period, cond };
}

// Diversão — Cinema: só indicações de onde assistir legalmente.
// O HUB não hospeda filmes; link só de plataformas conhecidas/legais.
export const CINEMA_DOMAINS = [
  'youtube.com', 'youtu.be', 'netflix.com', 'primevideo.com', 'pluto.tv',
  'tubitv.com', 'mercadolivre.com.br', 'mercadolivre.com',
  'globoplay.globo.com', 'disneyplus.com', 'max.com', 'tv.apple.com',
];
export function cleanCinemaUrl(value) {
  const link = cleanHttpUrl(value, 'Link');
  if (link.error) return link;
  if (!link.url) return { error: 'Cole o link de onde assistir (YouTube, Pluto TV, Netflix…).' };
  const host = new URL(link.url).hostname.toLowerCase();
  const ok = CINEMA_DOMAINS.some((d) => host === d || host.endsWith(`.${d}`));
  if (!ok) {
    return {
      error: 'Esse link não é de uma plataforma conhecida. Aqui só entram indicações legais: YouTube, Pluto TV, Tubi, Mercado Play, Netflix, Prime Video, Globoplay, Disney+, Max ou Apple TV.',
    };
  }
  return link;
}
