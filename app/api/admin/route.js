import { NextResponse } from 'next/server';
import { query } from '@/lib/db';
import { currentUser, permissionState } from '@/lib/auth';
import { createResetToken, OWNER_RESET_TTL_MINUTES } from '@/lib/recovery';

export const dynamic = 'force-dynamic';
const fail = (m, s = 400) => NextResponse.json({ error: m }, { status: s });

// Painel do dono (único login ADMIN_NICKNAME): logs, membros e permissões.
export async function GET() {
  try {
    const me = await currentUser();
    if (!me?.isAdmin) return fail('Painel exclusivo do dono.', 403);
    const members = await query(`SELECT id,nickname,display_name,is_admin,created_at,last_login_at,login_count,
      (email IS NOT NULL AND email <> '') AS has_email,
      can_suggest,can_access_boxes,can_social,access_start,access_end,allowed_hours_start,allowed_hours_end
      FROM users ORDER BY created_at ASC`);
    const logs = await query(`SELECT l.id,l.event,l.created_at,u.nickname,u.display_name
      FROM access_logs l JOIN users u ON u.id = l.user_id
      ORDER BY l.created_at DESC LIMIT 100`);
    // Quem chegou novo, pra o dono saber logo: os cadastros mais recentes.
    const newMembers = await query(`SELECT id,nickname,display_name,is_admin,created_at,last_login_at,login_count,
      (google_sub IS NOT NULL) AS via_google,
      (created_at >= now() - interval '7 days') AS is_recent
      FROM users ORDER BY created_at DESC LIMIT 10`);
    const counts = await query(`SELECT
      (SELECT COUNT(*)::int FROM users) AS members,
      (SELECT COUNT(*)::int FROM users WHERE last_login_at IS NULL) AS never_entered,
      (SELECT COUNT(*)::int FROM access_logs WHERE created_at >= now() - interval '7 days') AS logins_7d,
      (SELECT COUNT(*)::int FROM users WHERE created_at >= now() - interval '7 days') AS new_members_7d,
      (SELECT COUNT(*)::int FROM boxes) AS boxes,
      (SELECT COUNT(*)::int FROM suggestions WHERE status = 'pendente') AS pending,
      (SELECT COUNT(*)::int FROM contributions WHERE status = 'pendente') AS pending_contributions,
      (SELECT COUNT(*)::int FROM user_projects WHERE home_status = 'pendente') AS pending_projects,
      (SELECT COUNT(*)::int FROM cinema_picks WHERE status = 'pendente') AS pending_cinema`);
    const contributions = await query(
      `SELECT c.id, c.title, c.description, c.url, c.status, c.file_name, c.file_type, c.file_size,
              c.file_url, (c.file_data IS NOT NULL) AS has_file, c.created_at,
              u.nickname AS author, u.display_name AS author_name
       FROM contributions c JOIN users u ON u.id = c.author_id
       ORDER BY (c.status = 'pendente') DESC, c.created_at DESC LIMIT 100`,
    );
    const projects = await query(
      `SELECT p.id, p.icon, p.title, p.description, p.url, p.home_status, p.created_at,
              u.nickname AS author, u.display_name AS author_name
       FROM user_projects p JOIN users u ON u.id = p.author_id
       WHERE p.home_status IN ('pendente', 'aprovado')
       ORDER BY (p.home_status = 'pendente') DESC, p.created_at DESC LIMIT 100`,
    );
    const cinema = await query(
      `SELECT c.id, c.title, c.description, c.url, c.status, c.created_at,
              u.nickname AS author, u.display_name AS author_name
       FROM cinema_picks c LEFT JOIN users u ON u.id = c.author_id
       ORDER BY (c.status = 'pendente') DESC, c.created_at DESC LIMIT 100`,
    );
    return NextResponse.json({
      cinema: cinema.rows,
      projects: projects.rows,
      contributions: contributions.rows.map((c) => ({
        ...c, fileUrl: c.file_url || (c.has_file ? `/api/contributions/file?id=${c.id}` : null),
      })),
      stats: counts.rows[0],
      members: members.rows.map((r) => ({ ...r, permissions: permissionState(r), neverEntered: !r.last_login_at })),
      newMembers: newMembers.rows,
      logs: logs.rows,
    });
  } catch (e) { return fail('Deu um problema aqui do nosso lado. Tente de novo.', 500); }
}

function parseDate(v) {
  if (!v) return null;
  const d = new Date(v);
  return Number.isNaN(d.getTime()) ? undefined : d.toISOString();
}
function parseHour(v, max) {
  if (v === null || v === undefined || v === '') return null;
  const n = Number(v);
  return Number.isInteger(n) && n >= 0 && n <= max ? n : undefined;
}

// Atualiza as permissões de um membro: recursos + janela de data/horário.
export async function PATCH(request) {
  try {
    const me = await currentUser();
    if (!me?.isAdmin) return fail('Painel exclusivo do dono.', 403);
    const d = await request.json().catch(() => ({}));
    if (!d.id) return fail('Falta dizer qual membro.');
    // Dono ajuda quem esqueceu a senha (com ou sem e-mail): gera um código
    // de recuperação de uso único, mostrado uma vez para ele passar à pessoa.
    if (d.action === 'reset-password') {
      const { rows: target } = await query('SELECT id, nickname FROM users WHERE id = $1', [d.id]);
      if (!target[0]) return fail('Não achei esse membro.', 404);
      const { token, expiresAt } = await createResetToken(target[0].id, OWNER_RESET_TTL_MINUTES);
      return NextResponse.json({
        ok: true, nickname: target[0].nickname, resetCode: token,
        resetLink: `/recuperar-senha?token=${encodeURIComponent(token)}`,
        expiresAt: expiresAt.toISOString(), ttlHours: OWNER_RESET_TTL_MINUTES / 60,
      });
    }
    const accessStart = parseDate(d.accessStart);
    const accessEnd = parseDate(d.accessEnd);
    const hoursStart = parseHour(d.hoursStart, 23);
    const hoursEnd = parseHour(d.hoursEnd, 24);
    if (accessStart === undefined || accessEnd === undefined) return fail('Data inválida na janela de acesso.');
    if (hoursStart === undefined || hoursEnd === undefined) return fail('Horário inválido (use 0 a 24).');
    if ((hoursStart === null) !== (hoursEnd === null)) return fail('Informe o horário inicial e o final, ou deixe os dois vazios.');
    if (accessStart && accessEnd && accessStart > accessEnd) return fail('A data inicial precisa ser antes da final.');
    const { rows } = await query(
      `UPDATE users SET can_suggest=$1, can_access_boxes=$2, can_social=$3, access_start=$4, access_end=$5,
       allowed_hours_start=$6, allowed_hours_end=$7 WHERE id=$8
       RETURNING id,nickname,display_name,is_admin,created_at,last_login_at,login_count,
       can_suggest,can_access_boxes,can_social,access_start,access_end,allowed_hours_start,allowed_hours_end`,
      [!!d.canSuggest, !!d.canAccessBoxes, d.canSocial !== false, accessStart, accessEnd, hoursStart, hoursEnd, d.id],
    );
    if (!rows[0]) return fail('Não achei esse membro.', 404);
    return NextResponse.json({ member: { ...rows[0], permissions: permissionState(rows[0]), neverEntered: !rows[0].last_login_at } });
  } catch (e) { return fail('Deu um problema aqui do nosso lado. Tente de novo.', 500); }
}
