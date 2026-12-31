import { createHmac } from 'crypto';
import { NextResponse } from 'next/server';
import { query } from '@/lib/db';
import { currentUser } from '@/lib/auth';
import { aiProvider, aiDailyLimit, todayInBelem, askHubAssistant } from '@/lib/ai';
import { fallbackHubAnswer } from '@/lib/hub-guide';

export const dynamic = 'force-dynamic';
const fail = (m, s = 400, extra = {}) => NextResponse.json({ error: m, ...extra }, { status: s });

// Visitante não precisa de login para pedir ajuda básica. Para proteger a
// cota grátis, o limite diário dele é por rede/IP — guardado só como hash
// com segredo do servidor, nunca o IP em texto puro. Rede compartilhada
// (ex.: Wi-Fi de escola) compartilha o limite; ao acabar, a busca simples
// por palavras-chave continua respondendo.
function visitorHash(request) {
  const forwarded = request.headers.get('x-forwarded-for') || '';
  const ip = forwarded.split(',')[0].trim()
    || request.headers.get('x-real-ip')
    || request.headers.get('cf-connecting-ip')
    || 'sem-ip';
  const secret = process.env.AUTH_SECRET || 'hub-assistente-visitante';
  return createHmac('sha256', secret).update(`hub-assistant:${ip}`).digest('hex');
}

async function reserveUse({ me, request, day, limit }) {
  if (me) {
    const { rows } = await query(
      `INSERT INTO ai_usage (user_id, day, uses) VALUES ($1, $2, 1)
       ON CONFLICT (user_id, day) DO UPDATE SET uses = ai_usage.uses + 1
       WHERE ai_usage.uses < $3
       RETURNING uses`,
      [me.id, day, limit],
    );
    return rows[0]?.uses || null;
  }
  const hash = visitorHash(request);
  const { rows } = await query(
    `INSERT INTO ai_guest_usage (visitor_hash, day, uses) VALUES ($1, $2, 1)
     ON CONFLICT (visitor_hash, day) DO UPDATE
       SET uses = ai_guest_usage.uses + 1, updated_at = now()
       WHERE ai_guest_usage.uses < $3
     RETURNING uses`,
    [hash, day, limit],
  );
  return rows[0]?.uses || null;
}

async function refundUse({ me, request, day }) {
  if (me) {
    await query(
      'UPDATE ai_usage SET uses = GREATEST(0, uses - 1) WHERE user_id = $1 AND day = $2',
      [me.id, day],
    ).catch(() => {});
    return;
  }
  await query(
    'UPDATE ai_guest_usage SET uses = GREATEST(0, uses - 1), updated_at = now() WHERE visitor_hash = $1 AND day = $2',
    [visitorHash(request), day],
  ).catch(() => {});
}

function guideResponse(fallback, extra = {}) {
  return NextResponse.json({
    ok: true,
    source: 'guia',
    answer: fallback.answer,
    steps: fallback.steps,
    links: fallback.links,
    outside: !!fallback.outside,
    ...extra,
  });
}

// POST { question }
// Responde indicando a seção/caixinha certa do HUB, com links validados.
// Sem chave, com limite acabado ou se o provedor falhar: guia por palavras-chave.
export async function POST(request) {
  try {
    const d = await request.json().catch(() => ({}));
    const question = String(d.question || '').replace(/\s+/g, ' ').trim().slice(0, 300);
    if (question.length < 2) {
      return fail('Escreva o que você procura ou o problema, mesmo do seu jeito. Ex.: “quero assistir filme grátis”.');
    }

    const fallback = fallbackHubAnswer(question);
    const limit = aiDailyLimit();

    // Segurança: senha/código/documento digitado aqui não vai para o provedor.
    if (/(senha|codigo|código|cpf|cartao|cartão)\s*(é|eh|:|=)\s*\S+/i.test(question)
      || /\b\d{3}\.\d{3}\.\d{3}-\d{2}\b/.test(question)) {
      return guideResponse(fallback, {
        aiAvailable: !!aiProvider(),
        limit,
        remaining: null,
        note: 'Não compartilhe senha, código nem documento aqui. Use o caminho seguro indicado acima. 🔒',
      });
    }

    // Sem chave: ajuda básica pelo mapa do HUB, sem gastar limite de ninguém.
    if (!aiProvider()) {
      return guideResponse(fallback, {
        aiAvailable: false,
        limit,
        remaining: null,
        note: 'A IA ainda não foi ligada pelo dono, então respondi pelo guia do HUB. ✨',
      });
    }

    // Logado usa o mesmo contador/limite da IA de ideias; visitante, o dele.
    let me = await currentUser().catch(() => null);
    if (me) {
      try {
        const { rows } = await query('SELECT id FROM users WHERE id = $1', [me.id]);
        if (!rows[0]) me = null; // sessão de conta apagada: trata como visitante
      } catch {
        return guideResponse(fallback, {
          aiAvailable: true,
          limit,
          remaining: null,
          note: 'A IA não respondeu agora, então respondi pelo guia do HUB.',
        });
      }
    }

    const day = todayInBelem();
    let uses;
    try {
      uses = await reserveUse({ me, request, day, limit });
    } catch {
      // Sem banco não dá para contar o limite: não chama o provedor,
      // mas a ajuda básica pelo guia continua funcionando.
      return guideResponse(fallback, {
        aiAvailable: true,
        limit,
        remaining: null,
        note: 'A IA não respondeu agora, então respondi pelo guia do HUB.',
      });
    }
    if (!uses) {
      return guideResponse(fallback, {
        aiAvailable: true,
        limit,
        remaining: 0,
        limitReached: true,
        note: `Você já usou a IA ${limit} vez(es) hoje, que é o limite grátis. Respondi pelo guia do HUB — amanhã a IA libera de novo. 🙏`,
      });
    }

    const result = await askHubAssistant(question);
    if (result.error) {
      // Provedor falhou ou respondeu fora do mapa: devolve o uso e ajuda pelo guia.
      await refundUse({ me, request, day });
      return guideResponse(fallback, {
        aiAvailable: !result.unavailable,
        limit,
        remaining: Math.max(0, limit - uses + 1),
        note: 'A IA não respondeu agora, então respondi pelo guia do HUB.',
      });
    }

    return NextResponse.json({
      ok: true,
      source: 'ia',
      aiAvailable: true,
      answer: result.answer,
      steps: result.steps,
      links: result.links,
      outside: !!result.outside,
      limit,
      remaining: Math.max(0, limit - uses),
    });
  } catch (e) { return fail(e.message, 500); }
}
