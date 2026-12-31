'use client';

import { useState } from 'react';

// Indicação do Marcelo ao Muse, do jeito que ele pediu: quem quiser
// criar um projeto com IA, como ele fez o HUB, entra pela indicação
// dele e usa o código. Sem promessa exagerada — só o convite.
const MUSE_JOIN_URL = 'https://muse.ai/join';
const INVITE_CODE = 'F5QX8D';

export default function MuseInvite() {
  const [message, setMessage] = useState('');

  async function copyCode() {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(INVITE_CODE);
      } else {
        const field = document.createElement('textarea');
        field.value = INVITE_CODE;
        field.setAttribute('readonly', '');
        field.style.position = 'fixed';
        field.style.opacity = '0';
        document.body.appendChild(field);
        field.select();
        const copied = document.execCommand('copy');
        field.remove();
        if (!copied) throw new Error('copy failed');
      }
      setMessage('Código copiado. É só resgatar nas Configurações depois de entrar.');
    } catch {
      setMessage(`Não consegui copiar agora. O código é ${INVITE_CODE}.`);
    }
  }

  return (
    <div className="muse-invite">
      <h3>Quer criar teu projeto também?</h3>
      <p className="sub">
        Eu montei o HUB com ajuda de IA, no Muse. Se tu quiseres criar o teu
        projeto também, entra pela minha indicação: usa o código{' '}
        <b>{INVITE_CODE}</b>, resgata nas Configurações em até 48 horas depois
        de entrar, e a gente ganha tokens os dois.
      </p>
      <div className="link-row">
        <a
          className="btn gold"
          href={MUSE_JOIN_URL}
          target="_blank"
          rel="noreferrer"
        >
          Conhecer o Muse
        </a>
        <span className="pix-key">
          <span>Código: <b>{INVITE_CODE}</b></span>
          <button className="btn ghost small" type="button" onClick={copyCode}>
            Copiar código
          </button>
        </span>
      </div>
      {message && <p className="support-message" role="status" aria-live="polite">{message}</p>}
    </div>
  );
}
