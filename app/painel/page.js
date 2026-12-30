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
      <main className="wrap">
        <header className="hero">
          <div className="elements">👑</div>
          <h1>Painel do dono</h1>
          <p>Esta área é exclusiva do dono do HUB. Faça login com a conta do dono na página inicial para acessar.</p>
          <div className="cta"><a className="btn gold" href="/">Voltar ao HUB</a></div>
        </header>
      </main>
    );
  }
  return <Home />;
}
