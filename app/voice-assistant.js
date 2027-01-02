'use client';

import { useEffect, useRef, useState } from 'react';

// Assistente de voz do HUB: a pessoa fala, ele responde falando.
// Usa a voz do próprio aparelho (grátis, sem serviço pago).
// Do lado do botão de ligar pro Marcelo: ou liga pra ele, ou fala aqui.

function answerFor(raw) {
  const t = (raw || '').toLowerCase();
  const has = (...words) => words.some((w) => t.includes(w));
  if (has('oi', 'olá', 'ola', 'bom dia', 'boa tarde', 'boa noite', 'e aí', 'e ai')) {
    return 'Oi! Eu sou o assistente do HUB, criado pelo Marcelo. Pergunta o que quiser: o que tem aqui, música, cinema, ideias, ou como falar com o Marcelo.';
  }
  if (has('marcelo', 'dono', 'ligar', 'telefone', 'whatsapp', 'contato')) {
    return 'O Marcelo é o dono da casa. No Fala comigo tem o botão de ligar pra ele e o WhatsApp dele. É só tocar.';
  }
  if (has('música', 'musica', 'ouvir', 'tocar')) {
    return 'Na caixinha Minhas Músicas, entrando na tua conta, tu adiciona música do celular e ouve no reprodutor, com play, pausa e próxima.';
  }
  if (has('cinema', 'filme', 'vídeo', 'video', 'engraçado')) {
    return 'Na área Diversão, Cinema, tem indicação de filme e até um vídeo engraçado do Marcelo. Tu também pode indicar um filme pra comunidade.';
  }
  if (has('ideia', 'sugestão', 'sugestao', 'projeto')) {
    return 'Nas ideias da comunidade tu manda tua ideia. Se o Marcelo aprovar, ela vira caixinha aqui no HUB.';
  }
  if (has('coração', 'coracao', 'elemento', 'terra', 'fogo', 'água', 'agua', 'ar ')) {
    return 'Toca no coraçãozinho e nos elementos lá em cima: folha, chaminha, brisa e gota. Cada um solta seu efeito, e o coração do topo solta fogos e confete.';
  }
  if (has('grátis', 'gratis', 'pagar', 'preço', 'preco', 'custa', 'dinheiro')) {
    return 'Aqui é tudo grátis pra ti, sempre. A filosofia do Marcelo é: primeiro entregar valor, o retorno vem depois.';
  }
  if (has('hora', 'relógio', 'relogio')) {
    const now = new Date();
    return `Agora são ${now.getHours()} horas e ${now.getMinutes()} minutos. O relógio do HUB fica no cantinho da tela, com teu tempo de uso.`;
  }
  if (has('quem é você', 'quem e voce', 'seu nome', 'assistente')) {
    return 'Eu sou o assistente de voz do HUB. O Marcelo me colocou aqui pra ajudar quem chega. Pode falar comigo ou ligar pra ele.';
  }
  if (has('obrigad', 'valeu', 'tchau')) {
    return 'De nada! Volta sempre. O HUB é tua casa também.';
  }
  if (has('o que é', 'o que e', 'hub', 'aqui', 'tem aqui', 'faz')) {
    return 'O HUB é um lugar pra juntar projetos, ideias e gente boa num canto só: caixinhas, Cinema, músicas, ideias da comunidade e o coração dos elementos. Tudo grátis.';
  }
  return 'Ainda estou aprendendo. Tenta perguntar: o que tem no HUB, música, cinema, ideias, ou como falar com o Marcelo.';
}

export default function VoiceAssistant() {
  const [open, setOpen] = useState(false);
  const [listening, setListening] = useState(false);
  const [heard, setHeard] = useState('');
  const [reply, setReply] = useState('');
  const [supported, setSupported] = useState(true);
  const recRef = useRef(null);

  useEffect(() => {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) setSupported(false);
  }, []);

  function speak(text) {
    try {
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.lang = 'pt-BR';
      u.rate = 1.02;
      window.speechSynthesis.speak(u);
    } catch { /* sem voz no aparelho: fica o texto */ }
  }

  function listen() {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) { setSupported(false); return; }
    try { window.speechSynthesis.cancel(); } catch { /* segue */ }
    const rec = new SR();
    recRef.current = rec;
    rec.lang = 'pt-BR';
    rec.interimResults = false;
    rec.maxAlternatives = 1;
    rec.onstart = () => setListening(true);
    rec.onerror = () => setListening(false);
    rec.onend = () => setListening(false);
    rec.onresult = (e) => {
      const text = e.results?.[0]?.[0]?.transcript || '';
      setHeard(text);
      const ans = answerFor(text);
      setReply(ans);
      speak(ans);
    };
    rec.start();
  }

  return (
    <div className="hub-voice" style={{ position: 'fixed', left: 12, bottom: 84, zIndex: 56, fontFamily: 'inherit' }}>
      {open && (
        <div style={{
          width: 'min(320px, calc(100vw - 28px))', marginBottom: 10, padding: 16,
          borderRadius: 18, background: 'rgba(13,16,23,0.96)', color: '#f4f1ea',
          border: '1px solid rgba(232,196,118,0.45)', boxShadow: '0 12px 40px rgba(0,0,0,0.5)',
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <b>🎙️ Assistente do HUB</b>
            <button type="button" aria-label="Fechar assistente" onClick={() => setOpen(false)}
              style={{ background: 'none', border: 'none', color: '#f4f1ea', fontSize: 20, cursor: 'pointer' }}>×</button>
          </div>
          <p style={{ fontSize: 14, opacity: 0.85, margin: '8px 0' }}>
            {supported
              ? 'Toca no microfone e fala. Ou, se preferir gente de verdade, liga pro Marcelo no Fala comigo.'
              : 'Teu aparelho não tem reconhecimento de voz aqui. Tenta no Chrome, ou liga pro Marcelo no Fala comigo.'}
          </p>
          {heard && <p style={{ fontSize: 14, margin: '6px 0' }}>Tu falou: “{heard}”</p>}
          {reply && <p style={{ fontSize: 14, margin: '6px 0' }}>{reply}</p>}
          {supported && (
            <button type="button" onClick={listen} disabled={listening}
              style={{
                width: '100%', minHeight: 52, borderRadius: 14, border: 'none', cursor: 'pointer',
                background: listening ? '#ff7a9e' : '#e8c476', color: '#14100a',
                fontSize: 17, fontWeight: 700,
              }}>
              {listening ? 'Ouvindo… fala aí' : '🎙️ Falar com o assistente'}
            </button>
          )}
          <a href="tel:+5594991030406" style={{
            display: 'block', textAlign: 'center', marginTop: 10, padding: '12px 0',
            borderRadius: 14, border: '1px solid rgba(232,196,118,0.6)',
            color: '#e8c476', textDecoration: 'none', fontWeight: 700,
          }}>📞 Ou ligar pro Marcelo</a>
        </div>
      )}
      <button type="button" aria-label="Falar com o assistente do HUB" onClick={() => setOpen((v) => !v)}
        style={{
          width: 56, height: 56, borderRadius: 999, border: '1px solid rgba(232,196,118,0.6)',
          background: 'rgba(13,16,23,0.92)', color: '#f4f1ea', fontSize: 26, cursor: 'pointer',
          boxShadow: '0 8px 28px rgba(0,0,0,0.45)',
        }}>🎙️</button>
    </div>
  );
}
