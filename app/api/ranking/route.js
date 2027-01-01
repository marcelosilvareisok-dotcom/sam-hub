import { NextResponse } from 'next/server';
import { query } from '@/lib/db';

export const dynamic = 'force-dynamic';
const fail = (m, s = 400) => NextResponse.json({ error: m }, { status: s });

// 🏆 Lançamento do dia: ideia ou contribuição aprovada mais votada HOJE
// (horário de Belém), para o destaque na página inicial. Sem votos hoje,
// retorna launch: null e a home não mostra o destaque.
export async function GET() {
  try {
    const { rows } = await query(
      `SELECT * FROM (
         SELECT 'ideia' AS kind, i.id, i.title, i.description,
                u.nickname AS author, u.display_name AS author_name,
                COUNT(v.user_id)::int AS votes_today, i.created_at
         FROM ideas i
         JOIN users u ON u.id = i.author_id
         JOIN idea_votes v ON v.idea_id = i.id
           AND (v.created_at AT TIME ZONE 'America/Belem')::date
             = (now() AT TIME ZONE 'America/Belem')::date
         GROUP BY i.id, u.id
         UNION ALL
         SELECT 'contribuicao' AS kind, c.id, c.title, c.description,
                u.nickname AS author, u.display_name AS author_name,
                COUNT(v.user_id)::int AS votes_today, c.created_at
         FROM contributions c
         JOIN users u ON u.id = c.author_id
         JOIN contribution_votes v ON v.contribution_id = c.id
           AND (v.created_at AT TIME ZONE 'America/Belem')::date
             = (now() AT TIME ZONE 'America/Belem')::date
         WHERE c.status = 'aprovada'
         GROUP BY c.id, u.id
       ) ranked
       ORDER BY votes_today DESC, created_at ASC
       LIMIT 1`,
    );
    return NextResponse.json({ launch: rows[0] || null });
  } catch (e) { return fail('Deu um problema aqui do nosso lado. Tente de novo.', 500); }
}
