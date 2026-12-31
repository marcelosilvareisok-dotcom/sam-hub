'use client';
import { useState } from 'react';

const EXAMPLES = [
  'Quero assistir filme grátis',
  'Não sei minha senha',
  'Quero divulgar meu projeto',
];

// Assistente “Pergunte ao HUB”: ajuda a encontrar a seção/caixinha certa e
// resolver problema de uso. Visitante também pode perguntar (limite diário
// por rede no servidor); sem IA ligada, o guia por palavras-chave responde.
export default function HubAssistant() {
  const [question, setQuestion] = useState('');
  const [answer, setAnswer] = useState(null);
  const [error, setError] = useState('');
  const [sending, setSending] = useState(false);

  async function ask(text) {
    const q = String(text || '').trim();
    if (!q || sending) return;
    setSending(true);
    setError('');
    try {
      const res = await fetch('/api/assistant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question: q }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Não consegui responder agora. Tente de novo.');
      setAnswer(data);
    } catch (err) {
      setError(err.message || 'Sem internet agora. Tente de novo quando a conexão voltar.');
    } finally {
      setSending(false);
    }
  }

  return (
    <section className="hub-assistant" id="pergunte-ao-hub" aria-labelledby="pergunte-ao-hub-title">
      <div className="hub-assistant-head">
        <div>
          <h2 id="pergunte-ao-hub-title">✨ Pergunte ao HUB</h2>
          <p>
            Não sabe onde fica alguma coisa ou travou em algum problema? Pergunte do seu jeito —
            eu indico a caixinha ou seção certa. Não envie senha nem código aqui.
          </p>
        </div>
        <span className="pill pendente">ajuda grátis</span>
      </div>

      <form
        className="hub-assistant-form"
        onSubmit={(e) => { e.preventDefault(); ask(question); }}
      >
        <label className="sr-only" htmlFor="hub-assistant-question">O que você procura no HUB?</label>
        <input
          id="hub-assistant-question"
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          maxLength="300"
          placeholder="Ex.: quero assistir filme grátis"
          autoComplete="off"
        />
        <button className="btn gold" type="submit" disabled={sending || !question.trim()}>
          {sending ? 'Pensando…' : 'Perguntar'}
        </button>
      </form>

      <div className="hub-assistant-examples" aria-label="Exemplos de perguntas">
        {EXAMPLES.map((example) => (
          <button
            key={example}
            type="button"
            className="btn small ghost"
            disabled={sending}
            onClick={() => { setQuestion(example); ask(example); }}
          >
            {example}
          </button>
        ))}
      </div>

      {error && <div className="error hub-assistant-message" role="alert">{error}</div>}

      {answer && (
        <div className="hub-assistant-answer" aria-live="polite">
          <p>{answer.answer}</p>
          {answer.steps?.length > 0 && (
            <ol>
              {answer.steps.map((step, i) => <li key={i}>{step}</li>)}
            </ol>
          )}
          {answer.links?.length > 0 && (
            <div className="link-row">
              {answer.links.map((link, i) => (
                <a key={link.id} className={`btn small ${i === 0 ? 'gold' : 'ghost'}`} href={link.href}>
                  {link.label}
                </a>
              ))}
            </div>
          )}
          {(answer.note || answer.remaining != null) && (
            <small>
              {answer.note ? `${answer.note} ` : ''}
              {answer.remaining != null && answer.limit
                ? `Restam ${answer.remaining} uso(s) de IA hoje (limite grátis de ${answer.limit}/dia).`
                : ''}
            </small>
          )}
        </div>
      )}
    </section>
  );
}
