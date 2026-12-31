'use client';
import { useEffect, useState } from 'react';
import PasswordInput from '../password-input';

// Página para definir a senha nova com o código/link de recuperação
// (veio do e-mail ou o dono passou o código). Uso único, validade curta.
export default function RecuperarSenha() {
  const [token, setToken] = useState('');
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    try {
      const t = new URLSearchParams(window.location.search).get('token') || '';
      if (t) setToken(t);
    } catch { /* sem problema */ }
  }, []);

  async function submit(e) {
    e.preventDefault();
    if (busy) return;
    setError('');
    const f = new FormData(e.target);
    if (f.get('password') !== f.get('confirmPassword')) {
      setError('As duas senhas não batem. Confere com o olhinho e tenta de novo.');
      return;
    }
    setBusy(true);
    try {
      const res = await fetch('/api/password-reset/confirm', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          token: String(f.get('token') || '').trim(),
          password: f.get('password'),
          confirmPassword: f.get('confirmPassword'),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Não deu certo agora. Tente de novo daqui a pouco.');
      setDone(true);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <div className="topbar"><div className="topbar-in">
        <a className="brand" href="/">
          <div className="mark">❤️‍🔥</div>
          <div><b>HUB</b><small>criado por Marcelo da Silva Reis</small></div>
        </a>
        <a className="btn ghost" href="/">← Voltar ao HUB</a>
      </div></div>

      <main className="wrap">
        <section className="panel" style={{ maxWidth: 520, marginLeft: 'auto', marginRight: 'auto' }}>
          <h2>Criar senha nova</h2>
          {done ? (
            <>
              <p className="sub">Pronto, senha nova salva e você já está dentro da conta.
                Guarde essa senha só para você — e, se ainda não cadastrou um e-mail
                de recuperação, coloque um em <b>Meu perfil</b> para recuperar sozinho da próxima vez.</p>
              <a className="btn gold" href="/">Ir para o HUB</a>
            </>
          ) : (
            <>
              <p className="sub">Cole o código que chegou no seu e-mail (ou que o dono te passou)
                e escolha uma senha nova. O código só funciona <b>uma vez</b> e por pouco tempo.</p>
              {error && <div className="error">{error}</div>}
              <form onSubmit={submit}>
                <label>Código de recuperação</label>
                <input name="token" required value={token} onChange={(e) => setToken(e.target.value)}
                  placeholder="Cole o código aqui" autoCapitalize="none" autoComplete="one-time-code" />
                <label>Senha nova</label>
                <PasswordInput name="password" placeholder="Mínimo 6 caracteres" autoComplete="new-password" />
                <label>Repita a senha nova</label>
                <PasswordInput name="confirmPassword" placeholder="A mesma senha de novo" autoComplete="new-password" />
                <button className="btn gold" style={{ width: '100%', justifyContent: 'center' }} type="submit" disabled={busy}>
                  {busy ? 'Salvando…' : 'Salvar senha nova e entrar'}
                </button>
              </form>
              <p className="sub" style={{ marginTop: 16 }}>
                Não tem código? Volte ao HUB, toque em <b>Entrar → Esqueci minha senha</b> e
                informe seu apelido ou e-mail. Se você não cadastrou e-mail, fale com o dono do HUB.
              </p>
            </>
          )}
        </section>
        <footer>
          <div className="sig">HUB</div>
          criado por Marcelo da Silva Reis · Terra · Fogo · Ar · Água · Coração
        </footer>
      </main>
    </>
  );
}
