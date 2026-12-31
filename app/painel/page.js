import { currentUser } from '@/lib/auth';
import Home from '../page';

export const dynamic = 'force-dynamic';
export const metadata = {
  title: 'Painel do dono — HUB',
  robots: { index: false, follow: false },
};

// Rota isolada do painel administrativo: só o dono (login único) entra.
export default async function PainelPage() {
  const me = await currentUser();
  if (!me?.isAdmin) {
    return (
      <>
        <section className="owner-hero" aria-label="Painel exclusivo do dono">
          <div className="owner-hero-in">
            <span className="owner-badge">👑 ÁREA EXCLUSIVA DO DONO</span>
            <h1>Painel do Marcelo</h1>
            <p>Esta parte é só do dono. Entra com a conta do dono na página inicial pra abrir a análise, quem chegou e as aprovações. ❤️‍🔥</p>
            <div className="owner-hero-links"><a className="btn gold" href="/">Entrar no HUB</a></div>
          </div>
        </section>
      </>
    );
  }
  return (
    <>
      <section className="owner-hero" aria-label="Painel exclusivo do dono">
        <div className="owner-hero-in">
          <span className="owner-badge">👑 ÁREA EXCLUSIVA DO DONO</span>
          <h1>Painel do Marcelo</h1>
          <p>Quem chegou, como o HUB está crescendo e o que espera tua decisão — tudo num lugar só, só pra você. ❤️‍🔥</p>
          <div className="owner-hero-links">
            <a className="btn gold" href="#painel-dono">Ver análise e aprovações</a>
            <a className="btn ghost" href="/">Voltar ao HUB</a>
          </div>
        </div>
      </section>
      <Home />
    </>
  );
}
