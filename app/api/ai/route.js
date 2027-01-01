import { NextResponse } from 'next/server';
import { query } from '@/lib/db';
import { currentUser } from '@/lib/auth';
import { socialUser } from '@/lib/social';
import { aiProvider, aiDailyLimit, todayInBelem, improveWithAi } from '@/lib/ai';

export const dynamic = 'force-dynamic';
const fail = (m, s = 400, extra = {}) => NextResponse.json({ error: m, ...extra }, { status: s });

// Estado da IA para a tela: ligada ou "em breve", e quantos usos restam hoje.
// Nunca devolve a chave — ela fica só no servidor.
export async function GET() {
  try {
    const provider = aiProvider();
    const limit = aiDailyLimit();
    const me = await currentUser();
    let remaining = null;
    if (me) {
      const { rows } = await query(
        'SELECT uses FROM ai_usage WHERE user_id = $1 AND day = $2',
        [me.id, todayInBelem()],
      );
      remaining = Math.max(0, limit - (rows[0]?.uses || 0));
    }
    return NextResponse.json({ available: !!provider, limit, remaining });
  } catch (e) { return fail('Deu um problema aqui do nosso lado. Tente de novo.', 500); }
}

// POST { kind: 'ideia'|'contribuicao', title, description }
// Devolve uma sugestão melhorada; quem decide aceitar é a pessoa, na tela.
export async function POST(request) {
  try {
    const s = await socialUser(); // login exigido + permissão social do dono
    if (s.error) return fail(s.error, s.status);

    if (!aiProvider()) {
      return fail('Essa ajuda ainda não está ligada. Pode publicar do teu jeito mesmo.', 503, { unavailable: true });
    }

    const d = await request.json().catch(() => ({}));
    const kind = d.kind === 'contribuicao' ? 'contribuicao' : 'ideia';
    const maxDescription = kind === 'contribuicao' ? 1000 : 500;
    const title = String(d.title || '').trim().slice(0, 100);
    const description = String(d.description || '').trim().slice(0, maxDescription);
    if (!title && !description) {
      return fail('Escreve primeiro um título ou uma descrição, mesmo do teu jeito.');
    }

    // Reserva 1 uso do dia (atômico): estourou o limite, nem chama o provedor.
    const limit = aiDailyLimit();
    const day = todayInBelem();
    const reserved = await query(
      `INSERT INTO ai_usage (user_id, day, uses) VALUES ($1, $2, 1)
       ON CONFLICT (user_id, day) DO UPDATE SET uses = ai_usage.uses + 1
       WHERE ai_usage.uses < $3
       RETURNING uses`,
      [s.me.id, day, limit],
    );
    if (reserved.rows.length === 0) {
      return fail(`Você já usou essa ajuda ${limit} vez(es) hoje, que é o limite grátis. Amanhã libera de novo — e pode publicar do teu jeito agora.`, 429, { remaining: 0, limit });
    }
    const uses = reserved.rows[0].uses;

    const result = await improveWithAi({ kind, title, description, maxDescription });
    if (result.error) {
      // Provedor falhou: devolve o uso, a pessoa não perde a vez.
      await query(
        'UPDATE ai_usage SET uses = GREATEST(0, uses - 1) WHERE user_id = $1 AND day = $2',
        [s.me.id, day],
      ).catch(() => {});
      return fail(result.error, result.unavailable ? 503 : 502, { remaining: Math.max(0, limit - uses + 1), limit });
    }

    return NextResponse.json({
      ok: true,
      suggestion: result,
      remaining: Math.max(0, limit - uses),
      limit,
    });
  } catch (e) { return fail('Deu um problema aqui do nosso lado. Tente de novo.', 500); }
}
