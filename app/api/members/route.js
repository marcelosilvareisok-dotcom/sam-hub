import { NextResponse } from 'next/server';
import { query } from '@/lib/db';
import { currentUser, permissionState } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const me = await currentUser();
    if (!me?.isAdmin) return NextResponse.json({ error: 'Só o dono vê os membros.' }, { status: 403 });
    const { rows } = await query(`SELECT id,nickname,display_name,is_admin,created_at,last_login_at,login_count,
      can_suggest,can_access_boxes,can_social,access_start,access_end,allowed_hours_start,allowed_hours_end
      FROM users ORDER BY created_at ASC`);
    return NextResponse.json({ members: rows.map((r) => ({ ...r, permissions: permissionState(r), neverEntered: !r.last_login_at })) });
  } catch (e) { return NextResponse.json({ error: 'Deu um problema aqui do nosso lado. Tente de novo.' }, { status: 500 }); }
}

export async function DELETE(request) {
  try {
    const me = await currentUser();
    if (!me?.isAdmin) return NextResponse.json({ error: 'Só o dono remove membros.' }, { status: 403 });
    const d = await request.json().catch(() => ({}));
    if (!d.id || d.id === me.id) return NextResponse.json({ error: 'Falta dizer qual membro (não pode ser você).' }, { status: 400 });
    await query('DELETE FROM users WHERE id = $1', [d.id]);
    return NextResponse.json({ ok: true });
  } catch (e) { return NextResponse.json({ error: 'Deu um problema aqui do nosso lado. Tente de novo.' }, { status: 500 }); }
}
