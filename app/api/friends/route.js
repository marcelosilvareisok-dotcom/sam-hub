import { NextResponse } from 'next/server';
import { query } from '@/lib/db';
import { socialUser } from '@/lib/social';

export const dynamic = 'force-dynamic';
const fail = (m, s = 400) => NextResponse.json({ error: m }, { status: s });

// Membros + relação de amizade comigo + pedidos pendentes + não lidas.
export async function GET() {
  try {
    const s = await socialUser();
    if (s.error) return fail(s.error, s.status);
    const { rows: members } = await query(
      `SELECT u.id, u.nickname, u.display_name, u.bio, u.is_admin,
              f.status AS rel_status, f.requester_id AS rel_requester
       FROM users u
       LEFT JOIN friendships f
         ON (f.requester_id = $1 AND f.addressee_id = u.id)
         OR (f.requester_id = u.id AND f.addressee_id = $1)
       WHERE u.id <> $1
       ORDER BY u.display_name ASC`,
      [s.me.id],
    );
    const relation = (m) => {
      if (!m.rel_status) return 'nenhuma';
      if (m.rel_status === 'aceita') return 'amigos';
      return m.rel_requester === s.me.id ? 'pedido-enviado' : 'pedido-recebido';
    };
    const unread = await query(
      `SELECT sender_id, COUNT(*)::int AS n FROM messages
       WHERE receiver_id = $1 AND read_at IS NULL GROUP BY sender_id`,
      [s.me.id],
    );
    const unreadBy = Object.fromEntries(unread.rows.map((r) => [r.sender_id, r.n]));
    const list = members.map((m) => ({
      id: m.id, nickname: m.nickname, display_name: m.display_name,
      bio: m.bio, is_admin: m.is_admin, relation: relation(m),
      unread: unreadBy[m.id] || 0,
    }));
    return NextResponse.json({
      members: list,
      friends: list.filter((m) => m.relation === 'amigos'),
      pendingReceived: list.filter((m) => m.relation === 'pedido-recebido'),
      pendingSent: list.filter((m) => m.relation === 'pedido-enviado'),
      unreadTotal: unread.rows.reduce((a, r) => a + r.n, 0),
    });
  } catch (e) { return fail('Deu um problema aqui do nosso lado. Tente de novo.', 500); }
}

// POST { action: 'request'|'accept'|'decline'|'remove', userId }
export async function POST(request) {
  try {
    const s = await socialUser();
    if (s.error) return fail(s.error, s.status);
    const d = await request.json().catch(() => ({}));
    const otherId = Number(d.userId);
    if (!otherId || otherId === s.me.id) return fail('Falta dizer qual pessoa.');
    const { rows: target } = await query('SELECT id FROM users WHERE id = $1', [otherId]);
    if (!target[0]) return fail('Não achei essa pessoa.', 404);
    const { rows: rel } = await query(
      `SELECT * FROM friendships
       WHERE (requester_id = $1 AND addressee_id = $2)
          OR (requester_id = $2 AND addressee_id = $1)`,
      [s.me.id, otherId],
    );
    const current = rel[0];

    if (d.action === 'request') {
      if (current?.status === 'aceita') return fail('Vocês já são amigos.');
      if (current?.status === 'pendente') {
        // Se a outra pessoa já me pediu, pedir de volta = aceitar.
        if (current.addressee_id === s.me.id) {
          await query("UPDATE friendships SET status = 'aceita' WHERE id = $1", [current.id]);
          return NextResponse.json({ ok: true, relation: 'amigos' });
        }
        return fail('Pedido já enviado. Agora é esperar a pessoa aceitar.');
      }
      await query(
        "INSERT INTO friendships (requester_id, addressee_id, status) VALUES ($1,$2,'pendente')",
        [s.me.id, otherId],
      );
      return NextResponse.json({ ok: true, relation: 'pedido-enviado' });
    }
    if (d.action === 'accept') {
      if (!current || current.status !== 'pendente' || current.addressee_id !== s.me.id) {
        return fail('Essa pessoa não te mandou pedido.');
      }
      await query("UPDATE friendships SET status = 'aceita' WHERE id = $1", [current.id]);
      return NextResponse.json({ ok: true, relation: 'amigos' });
    }
    if (d.action === 'decline' || d.action === 'remove') {
      if (!current) return fail('Vocês não têm pedido nem amizade aqui.');
      await query('DELETE FROM friendships WHERE id = $1', [current.id]);
      return NextResponse.json({ ok: true, relation: 'nenhuma' });
    }
    return fail('Não entendi esse pedido.');
  } catch (e) { return fail('Deu um problema aqui do nosso lado. Tente de novo.', 500); }
}
