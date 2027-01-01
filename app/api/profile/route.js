import { NextResponse } from 'next/server';
import { query } from '@/lib/db';
import { socialUser, LINK_FIELDS, cleanHttpUrl, linksFromRow, cleanPageTheme, sectionsFromRow, cleanPageOrder } from '@/lib/social';
import { cleanEmail, cleanPhone } from '@/lib/recovery';

export const dynamic = 'force-dynamic';
const fail = (m, s = 400) => NextResponse.json({ error: m }, { status: s });

// Perfil simples de um membro: nome, apelido, bio e as ideias dele.
export async function GET(request) {
  try {
    const s = await socialUser();
    if (s.error) return fail(s.error, s.status);
    const id = Number(new URL(request.url).searchParams.get('id')) || s.me.id;
    const { rows } = await query(
      'SELECT * FROM users WHERE id = $1',
      [id],
    );
    if (!rows[0]) return fail('Não achei essa pessoa.', 404);
    const ideas = await query(
      `SELECT i.id, i.title, i.description, i.box_id, i.created_at,
              COUNT(v.user_id)::int AS votes
       FROM ideas i LEFT JOIN idea_votes v ON v.idea_id = i.id
       WHERE i.author_id = $1 GROUP BY i.id ORDER BY votes DESC, i.created_at ASC`,
      [id],
    );
    const friends = await query(
      `SELECT COUNT(*)::int AS n FROM friendships
       WHERE status = 'aceita' AND (requester_id = $1 OR addressee_id = $1)`,
      [id],
    );
    const custom = await query(
      'SELECT id, title, url FROM user_links WHERE user_id = $1 ORDER BY sort_order ASC, id ASC',
      [id],
    );
    const projects = await query(
      'SELECT id, icon, title, description, url, home_status, author_id, created_at FROM user_projects WHERE author_id = $1 ORDER BY created_at DESC',
      [id],
    );
    const contributions = await query(
      `SELECT id, title, description, url, status, created_at FROM contributions
       WHERE author_id = $1 AND status = 'aprovada' ORDER BY created_at DESC LIMIT 20`,
      [id],
    );
    const u = rows[0];
    return NextResponse.json({
      profile: {
        id: u.id, nickname: u.nickname, display_name: u.display_name, bio: u.bio,
        is_admin: u.is_admin, created_at: u.created_at,
        pageTheme: cleanPageTheme(u.page_theme),
        customLinks: custom.rows,
        links: linksFromRow(u),
        linkValues: Object.fromEntries(LINK_FIELDS.map((f) => [f.key, u[f.column] || ''])),
        ideas: ideas.rows, friendsCount: friends.rows[0].n,
        sections: sectionsFromRow(u), welcomeSeen: !!u.welcome_seen,
        // E-mail de recuperação: só a própria pessoa vê, nunca público.
        email: id === s.me.id ? (u.email || '') : undefined,
        phone: id === s.me.id ? (u.phone || '') : undefined,
        projects: projects.rows, contributions: contributions.rows,
      },
    });
  } catch (e) { return fail('Deu um problema aqui do nosso lado. Tente de novo.', 500); }
}

// Editar a própria bio e as próprias redes (links opcionais, só http/https).
export async function PATCH(request) {
  try {
    const s = await socialUser();
    if (s.error) return fail(s.error, s.status);
    const d = await request.json().catch(() => ({}));
    // Só mexe no que veio no pedido (marcar boas-vindas vistas, por
    // exemplo, não pode apagar a bio de ninguém).
    const sets = [];
    const params = [];
    if ('bio' in d) {
      params.push(String(d.bio || '').trim().slice(0, 300));
      sets.push(`bio = $${params.length}`);
    }
    if ('email' in d) {
      const cleaned = cleanEmail(d.email);
      if (cleaned.error) return fail(cleaned.error);
      params.push(cleaned.email);
      sets.push(`email = $${params.length}`);
    }
    if ('phone' in d) {
      const cleaned = cleanPhone(d.phone);
      if (cleaned.error) return fail(cleaned.error);
      params.push(cleaned.phone);
      sets.push(`phone = $${params.length}`);
    }
    if ('welcomeSeen' in d) {
      params.push(!!d.welcomeSeen);
      sets.push(`welcome_seen = $${params.length}`);
    }
    if (d.sections && typeof d.sections === 'object') {
      const cols = { projetos: 'show_projects', redes: 'show_networks', links: 'show_links', ideias: 'show_ideas', contribuicoes: 'show_contributions' };
      for (const [key, col] of Object.entries(cols)) {
        if (!(key in d.sections)) continue;
        params.push(d.sections[key] !== false);
        sets.push(`${col} = $${params.length}`);
      }
      if ('order' in d.sections) {
        params.push(cleanPageOrder(d.sections.order).join(','));
        sets.push(`page_order = $${params.length}`);
      }
    }
    if ('pageTheme' in d) {
      params.push(cleanPageTheme(d.pageTheme));
      sets.push(`page_theme = $${params.length}`);
    }
    if (d.links && typeof d.links === 'object') {
      for (const f of LINK_FIELDS) {
        if (!(f.key in d.links)) continue;
        const clean = cleanHttpUrl(d.links[f.key], `Link do ${f.label}`);
        if (clean.error) return fail(clean.error);
        params.push(clean.url);
        sets.push(`${f.column} = $${params.length}`);
      }
    }
    let rows;
    if (!sets.length) {
      ({ rows } = await query('SELECT * FROM users WHERE id = $1', [s.me.id]));
    } else {
      params.push(s.me.id);
      try {
        ({ rows } = await query(
          `UPDATE users SET ${sets.join(', ')} WHERE id = $${params.length} RETURNING *`, params,
        ));
      } catch (e) {
        if (e.code === '23505') return fail('Esse e-mail já está em outra conta. Use outro e-mail ou deixe vazio.');
        throw e;
      }
    }
    return NextResponse.json({ ok: true, bio: rows[0].bio || '', email: rows[0].email || '', phone: rows[0].phone || '', links: linksFromRow(rows[0]), pageTheme: cleanPageTheme(rows[0].page_theme), sections: sectionsFromRow(rows[0]), welcomeSeen: !!rows[0].welcome_seen });
  } catch (e) { return fail('Deu um problema aqui do nosso lado. Tente de novo.', 500); }
}
