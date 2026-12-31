'use client';

import { useState } from 'react';

// Apoio voluntário ao HUB. Não é cobrança nem libera conteúdo:
// tudo continua grátis para todo mundo, doe ou não.
const MERCADO_PAGO_URL = 'https://mpago.li/2P2LAWe';
const PIX_KEY = '(94) 99103-0406';

export default function SupportHub() {
  const [message, setMessage] = useState('');

  async function copyPixKey() {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(PIX_KEY);
      } else {
        const field = document.createElement('textarea');
        field.value = PIX_KEY;
        field.setAttribute('readonly', '');
        field.style.position = 'fixed';
        field.style.opacity = '0';
        document.body.appendChild(field);
        field.select();
        const copied = document.execCommand('copy');
        field.remove();
        if (!copied) throw new Error('copy failed');
      }
      setMessage('Chave Pix copiada. Obrigado pelo apoio!');
    } catch {
      setMessage(`Não consegui copiar agora. A chave Pix é ${PIX_KEY}.`);
    }
  }

  return (
    <div className="support-hub">
      <h3>Apoie o HUB</h3>
      <p className="sub">
        O HUB é grátis pra todo mundo. Se ele te ajudou e tu quiseres apoiar,
        qualquer valor ajuda a manter a casa de pé. Só se quiser — nada aqui
        fica travado pra quem não doa.
      </p>
      <div className="link-row">
        <a
          className="btn gold"
          href={MERCADO_PAGO_URL}
          target="_blank"
          rel="noreferrer"
        >
          Doar pelo Mercado Pago
        </a>
        <span className="pix-key">
          <span>Pix: <b>{PIX_KEY}</b></span>
          <button className="btn ghost small" type="button" onClick={copyPixKey}>
            Copiar chave
          </button>
        </span>
      </div>
      {message && <p className="support-message" role="status" aria-live="polite">{message}</p>}
    </div>
  );
}
