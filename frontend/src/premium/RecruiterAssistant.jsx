import { useEffect, useRef, useState } from 'react';
import { askAiAssistant } from '../services/api.js';
import { useLanguage } from './i18n.jsx';

const STARTERS = {
  fr: [
    'Résume son profil DevOps / Full-Stack',
    'Quels projets sont déjà en production ?',
    'Que sait-il faire en Docker et Kubernetes ?',
  ],
  en: [
    'Summarize his DevOps & Full-Stack profile',
    'Which projects are currently live?',
    'What is his Docker & Kubernetes experience?',
  ],
};

export default function RecruiterAssistant() {
  const { lang } = useLanguage();
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [messages, setMessages] = useState([]);
  const endRef = useRef(null);

  const isEn = lang === 'en';
  const greeting = isEn
    ? "Hi! I can answer questions about Mamadou's projects, stack, K3s lab, and availability."
    : 'Salut ! Je peux répondre à tes questions sur les projets, la stack, le lab K3s et la disponibilité de Mamadou.';

  useEffect(() => {
    if (open) endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, open, busy]);

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  async function sendQuestion(rawText) {
    const q = (rawText ?? input).trim();
    if (!q || q.length < 2 || busy) return;
    setInput('');
    setMessages((prev) => [...prev, { role: 'user', text: q }]);
    setBusy(true);
    try {
      const { answer } = await askAiAssistant(q, lang);
      setMessages((prev) => [...prev, { role: 'assistant', text: answer }]);
    } catch (err) {
      const code = err?.response?.status;
      const fallback = code === 503
        ? (isEn
          ? 'The AI assistant is not configured yet on this server. Feel free to use the Contact page.'
          : "L'assistant IA n'est pas encore configuré sur ce serveur. Tu peux utiliser la page Contact.")
        : code === 429
          ? (isEn
            ? 'Rate limit reached. Please try again in a minute.'
            : 'Limite temporaire atteinte. Réessaie dans une minute.')
          : (isEn
            ? 'Unable to reach the assistant right now.'
            : "Impossible de joindre l'assistant pour le moment.");
      setMessages((prev) => [...prev, { role: 'assistant', text: fallback, error: true }]);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="ai-widget no-print">
      {open && (
        <section
          className="ai-drawer"
          role="dialog"
          aria-label={isEn ? 'Portfolio AI assistant' : 'Assistant IA du portfolio'}
        >
          <header className="ai-drawer-head">
            <div>
              <strong>{isEn ? 'Ask about Mamadou' : 'Assistant Portfolio'}</strong>
              <small>{isEn ? 'Grounded on real projects & CV' : 'Basé sur ses vrais projets & CV'}</small>
            </div>
            <button
              type="button"
              className="ai-drawer-close"
              aria-label={isEn ? 'Close' : 'Fermer'}
              onClick={() => setOpen(false)}
            >
              ✕
            </button>
          </header>

          <div className="ai-drawer-body">
            <div className="ai-msg ai-msg--bot">{greeting}</div>

            {messages.length === 0 && (
              <div className="ai-quick-prompts">
                {STARTERS[isEn ? 'en' : 'fr'].map((s) => (
                  <button key={s} type="button" onClick={() => sendQuestion(s)}>
                    {s}
                  </button>
                ))}
              </div>
            )}

            {messages.map((m, idx) => (
              <div
                key={idx}
                className={`ai-msg ${m.role === 'user' ? 'ai-msg--user' : 'ai-msg--bot'}${m.error ? ' is-error' : ''}`}
              >
                {m.text}
              </div>
            ))}

            {busy && (
              <div className="ai-msg ai-msg--bot ai-msg--typing" role="status">
                <span>•</span><span>•</span><span>•</span>
              </div>
            )}
            <div ref={endRef} />
          </div>

          <form
            className="ai-drawer-form"
            onSubmit={(e) => {
              e.preventDefault();
              sendQuestion();
            }}
          >
            <input
              type="text"
              value={input}
              maxLength={500}
              onChange={(e) => setInput(e.target.value)}
              placeholder={isEn ? 'Ask a question…' : 'Pose une question…'}
              aria-label={isEn ? 'Your question' : 'Votre question'}
            />
            <button type="submit" disabled={busy || input.trim().length < 2}>
              {isEn ? 'Send' : 'Envoyer'}
            </button>
          </form>
        </section>
      )}

      <button
        type="button"
        className={`ai-fab${open ? ' is-open' : ''}`}
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
      >
        <span aria-hidden="true">✦</span>
        <span>{isEn ? 'AI Assistant' : 'Assistant IA'}</span>
      </button>
    </div>
  );
}
