import { NextResponse } from 'next/server';
import { randomBytes } from 'crypto';
import { googleEnabled, googleAuthUrl } from '@/lib/google';

export const dynamic = 'force-dynamic';

// Começo do "Entrar com Google": manda a pessoa pra tela do Google.
// O "state" vai num cookie curtinho pra conferir na volta (proteção).
export async function GET(request) {
  const origin = new URL(request.url).origin;
  if (!googleEnabled()) {
    return NextResponse.redirect(`${origin}/?google=em-breve`);
  }
  const state = randomBytes(24).toString('hex');
  const res = NextResponse.redirect(googleAuthUrl(origin, state));
  res.cookies.set('hub_google_state', state, {
    httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production',
    path: '/', maxAge: 60 * 10,
  });
  return res;
}
