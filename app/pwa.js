'use client';
import { useEffect, useRef, useState } from 'react';

// PWA: registra o service worker (offline), oferece "Instalar no celular"
// quando o navegador permite e mostra aviso simples quando está sem internet.
export default function Pwa() {
  const [installEvent, setInstallEvent] = useState(null);
  const [installed, setInstalled] = useState(false);
  const [dismissed, setDismissed] = useState(true); // até ler a preferência salva
  const [showHelp, setShowHelp] = useState(false);
  const [online, setOnline] = useState(true);
  const [livre, setLivre] = useState(false); // um aviso por vez
  const deferred = useRef(null);

  useEffect(() => {
    setOnline(navigator.onLine);
    const onOnline = () => setOnline(true);
    const onOffline = () => setOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);

    const standalone = window.matchMedia('(display-mode: standalone)').matches
      || window.navigator.standalone === true;
    setInstalled(standalone);
    try {
      setDismissed(localStorage.getItem('sam-hub-instalar-dispensado') === '1' || localStorage.getItem('hub-boas-vindas') !== 'visto');
    } catch { setDismissed(false); }

    const onBeforeInstall = (e) => {
      e.preventDefault();
      deferred.current = e;
      setInstallEvent(e);
    };
    const onInstalled = () => { setInstalled(true); setInstallEvent(null); deferred.current = null; };
    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    window.addEventListener('appinstalled', onInstalled);

    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js').catch(() => { /* offline é bônus, não quebra o site */ });
    }

    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
      window.removeEventListener('beforeinstallprompt', onBeforeInstall);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, []);

  useEffect(() => {
    const checar = () => setLivre(!document.querySelector('.hub-novidades'));
    checar();
    const t = setInterval(checar, 1000);
    return () => clearInterval(t);
  }, []);

  async function install() {
    const e = deferred.current || installEvent;
    if (!e) { setShowHelp(true); return; }
    e.prompt();
    const choice = await e.userChoice.catch(() => null);
    if (choice?.outcome === 'accepted') setInstalled(true);
    deferred.current = null;
    setInstallEvent(null);
  }

  function dismiss() {
    setDismissed(true);
    try { localStorage.setItem('sam-hub-instalar-dispensado', '1'); } catch { /* sem problema */ }
  }

  const isIOS = typeof navigator !== 'undefined'
    && /iphone|ipad|ipod/i.test(navigator.userAgent);

  return (
    <>
      {!online && (
        <div className="offline-bar" role="status">
          Sem internet — você está vendo o que já ficou salvo no celular.
          Entrar na conta e dados novos precisam de internet.
        </div>
      )}

      {!installed && !dismissed && livre && (
        <div className="install-card">
          <img src="/icons/hub-icon-192-v2.png" alt="" width="46" height="46" />
          <div className="grow">
            <b>Instalar o HUB no celular</b>
            <small>Fica na tela inicial, igual aplicativo, e abre o que já foi visto mesmo sem internet.</small>
            {showHelp && (
              <small className="install-help">
                {isIOS
                  ? <>No iPhone: toque em <b>Compartilhar</b> (quadrado com seta) e depois em <b>“Adicionar à Tela de Início”</b>.</>
                  : <>No Android: toque no menu <b>⋮</b> do navegador e depois em <b>“Instalar aplicativo”</b> ou <b>“Adicionar à tela inicial”</b>.</>}
              </small>
            )}
          </div>
          <button className="btn gold small" onClick={install}>Instalar</button>
          <button className="install-close" onClick={dismiss} aria-label="Agora não">✕</button>
        </div>
      )}
    </>
  );
}
