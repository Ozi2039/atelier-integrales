import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent,
  type MouseEvent as ReactMouseEvent,
} from 'react';
import katex from 'katex';
import ReactMarkdown from 'react-markdown';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
import type { Problem } from './data/problems';
import { formatLongDate, getDailyProblem, toDateKey } from './lib/daily';
import { isLeak } from './lib/leakGuard';
import { normalizeMathDelimiters } from './lib/markdown';
import { buildStarterMessage } from './lib/starter';
import {
  chatStorageKey,
  getStoredKey,
  loadStoredChat,
  removeStoredChat,
  removeStoredKey,
  saveStoredChat,
  saveStoredKey,
} from './lib/storage';
import {
  OPENROUTER_MODEL,
  TutorRequestError,
  askTutor,
} from './lib/tutor';
import {
  ANSWER_MAX_LENGTH,
  validateAnswer,
  type AnswerVerdict,
} from './lib/validator';
import type { ChatMessage, Role } from './types';

const QUICK_PROMPTS = [
  'Je ne sais pas par où commencer',
  'Donne-moi une petite piste',
  'Quel est le premier réflexe ?',
] as const;

function makeId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

function makeMessage(role: Role, content: string): ChatMessage {
  return { id: makeId(), role, content, createdAt: Date.now() };
}

function makeStarterMessage(problem: Problem): ChatMessage {
  return makeMessage('assistant', buildStarterMessage(problem));
}

function SendIcon() {
  return (
    <svg viewBox="0 0 24 24" width="19" height="19" fill="none" aria-hidden="true">
      <path
        d="M12 19V5M12 5l-6 6M12 5l6 6"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function KeyIcon() {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" aria-hidden="true">
      <circle cx="8" cy="15" r="4" stroke="currentColor" strokeWidth="1.8" />
      <path
        d="M11 12l8.5-8.5M16 7l2.5 2.5M13.5 9.5l2 2"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function LockIcon() {
  return (
    <svg viewBox="0 0 24 24" width="17" height="17" fill="none" aria-hidden="true">
      <rect x="5" y="10.5" width="14" height="10" rx="2.5" stroke="currentColor" strokeWidth="1.8" />
      <path
        d="M8.5 10.5V8a3.5 3.5 0 017 0v2.5"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
    </svg>
  );
}

function RotateIcon() {
  return (
    <svg viewBox="0 0 24 24" width="17" height="17" fill="none" aria-hidden="true">
      <path
        d="M4 5v5h5M20 19v-5h-5"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M5.2 14a7.5 7.5 0 0012.6 2.8M18.8 10A7.5 7.5 0 006.2 7.2"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
    </svg>
  );
}

function SparkIcon() {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" aria-hidden="true">
      <path
        d="M12 3l1.9 5.6L19.5 10l-5.6 1.9L12 17.5l-1.9-5.6L4.5 10l5.6-1.4L12 3z"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <path d="M19 16.5l.7 2 2 .7-2 .7-.7 2-.7-2-2-.7 2-.7.7-2z" fill="currentColor" />
    </svg>
  );
}

function CloseIcon() {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" aria-hidden="true">
      <path
        d="M6 6l12 12M18 6L6 18"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="round"
      />
    </svg>
  );
}

function CheckIcon() {
  return (
    <svg viewBox="0 0 24 24" width="15" height="15" fill="none" aria-hidden="true">
      <path
        d="M5 12.5l4.5 4.5L19 7.5"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function CrossIcon() {
  return (
    <svg viewBox="0 0 24 24" width="15" height="15" fill="none" aria-hidden="true">
      <path
        d="M6.5 6.5l11 11M17.5 6.5l-11 11"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
    </svg>
  );
}

function MathMarkdown({ content }: { content: string }) {
  const normalized = useMemo(() => normalizeMathDelimiters(content), [content]);

  return (
    <ReactMarkdown
      remarkPlugins={[remarkMath]}
      rehypePlugins={[[rehypeKatex, { throwOnError: false, strict: 'ignore', trust: false }]]}
      skipHtml
      components={{
        a: ({ href, children }) => (
          <a href={href} target="_blank" rel="noopener noreferrer">
            {children}
          </a>
        ),
      }}
    >
      {normalized}
    </ReactMarkdown>
  );
}

export default function App() {
  const [today] = useState(() => new Date());
  const { problem, index, total } = useMemo(() => getDailyProblem(today), [today]);
  const dateLabel = useMemo(() => formatLongDate(today), [today]);
  const currentChatKey = useMemo(
    () => chatStorageKey(toDateKey(today), problem.id),
    [today, problem.id],
  );

  const [apiKey, setApiKey] = useState(() => getStoredKey());
  const [messages, setMessages] = useState<ChatMessage[]>(() => {
    const saved = loadStoredChat(currentChatKey);
    return saved.length > 0 ? saved : [makeStarterMessage(problem)];
  });
  const [draft, setDraft] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [answerDraft, setAnswerDraft] = useState('');
  const [answerLoading, setAnswerLoading] = useState(false);
  const [answerVerdict, setAnswerVerdict] = useState<AnswerVerdict | null>(null);
  const [answerError, setAnswerError] = useState<string | null>(null);

  const [draftKey, setDraftKey] = useState('');
  const [showKey, setShowKey] = useState(false);
  const [modalError, setModalError] = useState<string | null>(null);

  const abortRef = useRef<AbortController | null>(null);
  const requestSeq = useRef(0);
  const answerAbortRef = useRef<AbortController | null>(null);
  const answerRequestSeq = useRef(0);
  const scrollRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const previousCountRef = useRef(messages.length);

  const hasKey = apiKey.length > 0;
  const canReset = messages.length > 1 || loading;
  const showQuickPrompts = hasKey && messages.length <= 1 && !loading && !error;

  const equationHtml = useMemo(
    () =>
      katex.renderToString(`${problem.statement} \\;=\\; ?`, {
        displayMode: true,
        throwOnError: false,
        strict: 'ignore',
      }),
    [problem.statement],
  );

  // Save the conversation as it grows so a refresh keeps the discussion.
  useEffect(() => {
    saveStoredChat(currentChatKey, messages);
  }, [currentChatKey, messages]);

  // Scroll to the newest message, but leave the initial "point de départ" at the top.
  useEffect(() => {
    const element = scrollRef.current;
    if (!element) return;
    if (messages.length > previousCountRef.current) {
      element.scrollTo({ top: element.scrollHeight, behavior: 'smooth' });
    }
    previousCountRef.current = messages.length;
  }, [messages]);

  useEffect(() => {
    if (loading) {
      scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
    }
  }, [loading]);

  // Grow the textarea with its content, up to the CSS max-height.
  useEffect(() => {
    const element = textareaRef.current;
    if (!element) return;
    element.style.height = 'auto';
    element.style.height = `${Math.min(element.scrollHeight, 140)}px`;
  }, [draft]);

  // Abort in-flight requests when the app unmounts.
  useEffect(() => {
    return () => {
      abortRef.current?.abort();
      answerAbortRef.current?.abort();
    };
  }, []);

  async function requestTutorReply(history: ChatMessage[]) {
    if (!apiKey) return;

    const sequence = ++requestSeq.current;
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setLoading(true);
    setError(null);

    try {
      const rawReply = await askTutor({
        apiKey,
        problem,
        history,
        signal: controller.signal,
      });

      if (sequence !== requestSeq.current) return;

      // The tutor must never reveal the final value. If a reply contains a
      // forbidden form, replace it entirely with a curated safe question.
      const reply = isLeak(rawReply, problem) ? problem.safetyReply : rawReply;
      setMessages((previous) => [...previous, makeMessage('assistant', reply)]);
    } catch (caught) {
      if (sequence !== requestSeq.current) return;
      if (caught instanceof Error && caught.name === 'AbortError') return;
      const friendlyMessage =
        caught instanceof TutorRequestError
          ? caught.message
          : 'Une erreur inattendue est survenue. Réessaie dans un instant.';
      setError(friendlyMessage);
    } finally {
      if (sequence === requestSeq.current) {
        setLoading(false);
        abortRef.current = null;
      }
    }
  }

  function sendText(text: string, fromDraft = false) {
    const trimmed = text.trim();
    if (!trimmed || loading || !apiKey) return;

    const nextHistory = [...messages, makeMessage('user', trimmed)];
    setMessages(nextHistory);
    if (fromDraft) setDraft('');
    setError(null);
    void requestTutorReply(nextHistory);
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    sendText(draft, true);
  }

  async function requestAnswerVerdict(answer: string) {
    if (!apiKey) return;

    const sequence = ++answerRequestSeq.current;
    answerAbortRef.current?.abort();
    const controller = new AbortController();
    answerAbortRef.current = controller;

    setAnswerLoading(true);
    setAnswerError(null);
    setAnswerVerdict(null);

    try {
      const verdict = await validateAnswer({
        apiKey,
        problem,
        answer,
        signal: controller.signal,
      });

      if (sequence !== answerRequestSeq.current) return;
      setAnswerVerdict(verdict);
    } catch (caught) {
      if (sequence !== answerRequestSeq.current) return;
      if (caught instanceof Error && caught.name === 'AbortError') return;
      const friendlyMessage =
        caught instanceof TutorRequestError
          ? caught.message
          : 'Une erreur inattendue est survenue pendant la vérification. Réessaie dans un instant.';
      setAnswerError(friendlyMessage);
    } finally {
      if (sequence === answerRequestSeq.current) {
        setAnswerLoading(false);
        answerAbortRef.current = null;
      }
    }
  }

  function handleAnswerSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmed = answerDraft.trim();
    if (!trimmed || answerLoading) return;
    if (!apiKey) {
      openKeyDialog();
      return;
    }
    void requestAnswerVerdict(trimmed);
  }

  function handleAnswerChange(value: string) {
    setAnswerDraft(value);
    if (answerVerdict) setAnswerVerdict(null);
    if (answerError) setAnswerError(null);
  }

  function handleAnswerRetry() {
    if (answerLoading || !apiKey) return;
    const trimmed = answerDraft.trim();
    if (trimmed) void requestAnswerVerdict(trimmed);
  }

  function handleTextareaKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault();
      sendText(draft, true);
    }
  }

  function handleRetry() {
    if (loading || !apiKey || messages.length === 0) return;
    const lastMessage = messages[messages.length - 1];
    if (lastMessage.role !== 'user') return;
    void requestTutorReply(messages);
  }

  function handleReset() {
    if (!canReset) return;
    if (
      messages.length > 1 &&
      !window.confirm('Effacer cette discussion et recommencer l’intégrale du jour ?')
    ) {
      return;
    }

    requestSeq.current += 1;
    abortRef.current?.abort();
    abortRef.current = null;
    setLoading(false);
    setError(null);
    setDraft('');

    answerRequestSeq.current += 1;
    answerAbortRef.current?.abort();
    answerAbortRef.current = null;
    setAnswerLoading(false);
    setAnswerDraft('');
    setAnswerVerdict(null);
    setAnswerError(null);

    const starter = [makeStarterMessage(problem)];
    previousCountRef.current = starter.length;
    setMessages(starter);
    removeStoredChat(currentChatKey);
    scrollRef.current?.scrollTo({ top: 0, behavior: 'auto' });
  }

  function openKeyDialog() {
    setDraftKey(apiKey);
    setShowKey(false);
    setModalError(null);
    dialogRef.current?.showModal();
  }

  function closeKeyDialog() {
    dialogRef.current?.close();
  }

  function handleDialogClose() {
    setDraftKey('');
    setShowKey(false);
    setModalError(null);
  }

  function handleDialogClick(event: ReactMouseEvent<HTMLDialogElement>) {
    if (event.target === event.currentTarget) closeKeyDialog();
  }

  function handleSaveKey(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmed = draftKey.trim();
    if (!trimmed) {
      setModalError('Entre une clé API OpenRouter.');
      return;
    }
    if (!saveStoredKey(trimmed)) {
      setModalError(
        'Ce navigateur n’a pas permis d’enregistrer la clé (stockage local indisponible).',
      );
      return;
    }
    setApiKey(trimmed);
    closeKeyDialog();
  }

  function handleRemoveKey() {
    removeStoredKey();
    setApiKey('');
    requestSeq.current += 1;
    abortRef.current?.abort();
    abortRef.current = null;
    setLoading(false);
    setError(null);

    answerRequestSeq.current += 1;
    answerAbortRef.current?.abort();
    answerAbortRef.current = null;
    setAnswerLoading(false);
    setAnswerVerdict(null);
    setAnswerError(null);
    closeKeyDialog();
  }

  return (
    <div className="app">
      <header className="site-header">
        <a className="brand" href="./" aria-label="Daily Integral, accueil">
          <span className="brand-mark" aria-hidden="true">
            ∫
          </span>
          <span className="brand-text">
            <span className="brand-name">Daily Integral</span>
            <span className="brand-sub">L’intégrale du jour</span>
          </span>
        </a>
        <button
          type="button"
          className={`key-button${hasKey ? ' is-ready' : ''}`}
          onClick={openKeyDialog}
        >
          <KeyIcon />
          <span>{hasKey ? 'Gérer la clé' : 'Configurer la clé'}</span>
          {hasKey && <span className="status-dot" aria-hidden="true" />}
        </button>
      </header>

      <main className="workspace">
        <section className="problem-panel" aria-labelledby="problem-title">
          <span className="problem-watermark" aria-hidden="true">
            ∫
          </span>
          <div className="problem-inner">
          <div className="problem-topline">
            <span className="eyebrow">Intégrale du jour</span>
            <span className="problem-count">
              N° {(index + 1).toLocaleString('fr-FR')} / {total.toLocaleString('fr-FR')}
            </span>
          </div>
          <p className="date-line">{dateLabel}</p>

          <div className="problem-tags">
            <span className="tag-theme">{problem.theme}</span>
            <span className="difficulty" aria-label={`Niveau ${problem.difficulty} sur 3`}>
              <span className="difficulty-bars" aria-hidden="true">
                {[1, 2, 3].map((level) => (
                  <i key={level} className={level <= problem.difficulty ? 'is-on' : ''} />
                ))}
              </span>
              <span className="difficulty-text">Niveau {problem.difficulty}/3</span>
            </span>
          </div>

          <h1 id="problem-title">{problem.title}</h1>

          <div className="equation-card">
            <span className="equation-label">À évaluer</span>
            <div
              className={`integral-display${problem.statement.length > 62 ? ' is-long' : ''}`}
              // Static, trusted KaTeX output built from the curated problem bank.
              dangerouslySetInnerHTML={{ __html: equationHtml }}
            />
            {problem.precision && <span className="equation-note">{problem.precision}</span>}
          </div>

          <form className="answer-form" onSubmit={handleAnswerSubmit} noValidate>
            <div className="answer-head">
              <label htmlFor="answer-input">Ta réponse</label>
              <span className="answer-ai-note">Vérifiée par IA · correct ou incorrect</span>
            </div>
            <div className="answer-row">
              <input
                id="answer-input"
                type="text"
                value={answerDraft}
                onChange={(event) => handleAnswerChange(event.target.value)}
                placeholder="Ex. : π/4, 1/2, ln 2…"
                maxLength={ANSWER_MAX_LENGTH}
                autoComplete="off"
                autoCapitalize="off"
                spellCheck={false}
                disabled={answerLoading}
              />
              <button
                type="submit"
                className="answer-submit"
                disabled={answerLoading || answerDraft.trim().length === 0}
              >
                {answerLoading ? 'Vérification…' : 'Vérifier'}
              </button>
            </div>

            {!hasKey && (
              <p className="answer-hint">
                Ajoute ta clé OpenRouter pour faire vérifier ta réponse.{' '}
                <button type="button" className="answer-link" onClick={openKeyDialog}>
                  Configurer la clé
                </button>
              </p>
            )}

            {answerError && (
              <div className="answer-error" role="alert">
                <span>{answerError}</span>
                <button type="button" onClick={handleAnswerRetry} disabled={answerLoading}>
                  Réessayer
                </button>
              </div>
            )}

            {answerVerdict && (
              <div
                className={`answer-result is-${answerVerdict}`}
                role="status"
                aria-live="polite"
              >
                <span className="answer-result-icon" aria-hidden="true">
                  {answerVerdict === 'correct' ? <CheckIcon /> : <CrossIcon />}
                </span>
                <div>
                  <strong>{answerVerdict === 'correct' ? 'Correct' : 'Incorrect'}</strong>
                  <p>
                    {answerVerdict === 'correct'
                      ? 'Ta réponse est équivalente à la valeur attendue.'
                      : 'Ta réponse n’est pas équivalente à la valeur attendue. Tu peux réessayer ou demander une piste au tuteur.'}
                  </p>
                </div>
              </div>
            )}
          </form>

          <div className="coach-note">
            <span className="coach-mark" aria-hidden="true">
              <SparkIcon />
            </span>
            <p>
              <strong>La règle du jeu.</strong> Le tuteur ne donne jamais la valeur finale. Il
              t’aide à construire l’intuition, une question à la fois.
            </p>
          </div>

          <div className="problem-actions">
            <button
              type="button"
              className="ghost-button"
              onClick={handleReset}
              disabled={!canReset}
            >
              <RotateIcon />
              Nouvelle discussion
            </button>
            <span className="problem-footnote">Réponse exacte · en français</span>
          </div>
          </div>
        </section>

        <section className="chat-panel" aria-labelledby="chat-title">
          <header className="chat-header">
            <div className="tutor-identity">
              <span className="tutor-avatar" aria-hidden="true">
                ∫
              </span>
              <div>
                <h2 id="chat-title">Le tuteur</h2>
                <p>{loading ? 'Il réfléchit…' : 'Guidage socratique · sans réponse finale'}</p>
              </div>
            </div>
            <span className={`status-pill${hasKey ? ' is-ready' : ''}`}>
              {hasKey ? 'Clé enregistrée' : 'Clé requise'}
            </span>
          </header>

          <div
            className="messages"
            ref={scrollRef}
            role="log"
            aria-label="Discussion avec le tuteur"
          >
            {messages.map((message, messageIndex) => {
              const isStarter = messageIndex === 0 && message.role === 'assistant';
              return (
                <article
                  key={message.id}
                  className={`message message-${message.role}${
                    isStarter ? ' message-starter' : ''
                  }`}
                >
                  {message.role === 'assistant' && (
                    <span className="message-avatar" aria-hidden="true">
                      ∫
                    </span>
                  )}
                  <div className="message-content">
                    {isStarter && <span className="message-label">Point de départ</span>}
                    <div className="message-body">
                      <MathMarkdown content={message.content} />
                    </div>
                  </div>
                </article>
              );
            })}

            {loading && (
              <div
                className="message message-assistant message-typing"
                role="status"
                aria-label="Le tuteur réfléchit"
              >
                <span className="message-avatar" aria-hidden="true">
                  ∫
                </span>
                <div className="typing-bubble" aria-hidden="true">
                  <i />
                  <i />
                  <i />
                </div>
              </div>
            )}
          </div>

          <footer className="chat-footer">
            {!hasKey ? (
              <div className="key-gate">
                <span className="key-gate-icon" aria-hidden="true">
                  <KeyIcon />
                </span>
                <div className="key-gate-copy">
                  <strong>Pour discuter avec le tuteur</strong>
                  <p>
                    Ajoute ta clé OpenRouter. Elle reste dans ce navigateur et n’est envoyée
                    qu’à OpenRouter.
                  </p>
                </div>
                <button type="button" className="primary-button" onClick={openKeyDialog}>
                  Configurer la clé
                </button>
              </div>
            ) : (
              <>
                {showQuickPrompts && (
                  <div className="quick-prompts" aria-label="Suggestions de départ">
                    {QUICK_PROMPTS.map((prompt) => (
                      <button
                        key={prompt}
                        type="button"
                        className="chip"
                        onClick={() => sendText(prompt)}
                        disabled={loading}
                      >
                        {prompt}
                      </button>
                    ))}
                  </div>
                )}

                {error && (
                  <div className="error-banner" role="alert">
                    <span>{error}</span>
                    <button type="button" onClick={handleRetry} disabled={loading}>
                      Réessayer
                    </button>
                  </div>
                )}

                <form className="composer" onSubmit={handleSubmit}>
                  <label className="sr-only" htmlFor="chat-input">
                    Ta question ou ton raisonnement
                  </label>
                  <textarea
                    id="chat-input"
                    ref={textareaRef}
                    value={draft}
                    onChange={(event) => setDraft(event.target.value)}
                    onKeyDown={handleTextareaKeyDown}
                    placeholder="Explique ton idée, pose une question…"
                    rows={1}
                    maxLength={2000}
                    disabled={loading}
                  />
                  <button
                    type="submit"
                    className="send-button"
                    disabled={loading || draft.trim().length === 0}
                    aria-label="Envoyer le message"
                  >
                    <SendIcon />
                  </button>
                </form>
                <p className="composer-hint">
                  Entrée pour envoyer · Maj + Entrée pour un saut de ligne
                </p>
              </>
            )}
          </footer>
        </section>
      </main>

      <footer className="site-footer">
        <span>Ta clé reste dans ce navigateur.</span>
        <span className="site-footer-model">OpenRouter · {OPENROUTER_MODEL}</span>
      </footer>

      <dialog
        ref={dialogRef}
        className="key-dialog"
        aria-labelledby="key-dialog-title"
        onClose={handleDialogClose}
        onClick={handleDialogClick}
      >
        <form className="key-card" onSubmit={handleSaveKey} noValidate>
          <div className="key-card-head">
            <span className="dialog-icon" aria-hidden="true">
              <KeyIcon />
            </span>
            <div>
              <h2 id="key-dialog-title">Ta clé OpenRouter</h2>
              <p>Elle débloque le tuteur et la vérification de ta réponse pour cette intégrale du jour.</p>
            </div>
            <button
              type="button"
              className="icon-button"
              onClick={closeKeyDialog}
              aria-label="Fermer"
            >
              <CloseIcon />
            </button>
          </div>

          <label className="field-label" htmlFor="api-key-input">
            Clé API
          </label>
          <div className="key-field">
            <input
              id="api-key-input"
              type={showKey ? 'text' : 'password'}
              value={draftKey}
              onChange={(event) => {
                setDraftKey(event.target.value);
                if (modalError) setModalError(null);
              }}
              placeholder="sk-or-v1-…"
              autoComplete="off"
              autoCapitalize="off"
              spellCheck={false}
              autoFocus
            />
            <button
              type="button"
              className="reveal-button"
              onClick={() => setShowKey((visible) => !visible)}
            >
              {showKey ? 'Masquer' : 'Afficher'}
            </button>
          </div>

          {modalError && (
            <p className="modal-error" role="alert">
              {modalError}
            </p>
          )}

          <p className="privacy-note">
            <LockIcon />
            <span>
              La clé est enregistrée seulement dans le stockage local de ce navigateur. Elle
              n’est envoyée qu’à OpenRouter pour les réponses du tuteur et la vérification de ta
              réponse.
            </span>
          </p>

          <p className="key-help">
            Pas encore de clé ?{' '}
            <a href="https://openrouter.ai/keys" target="_blank" rel="noopener noreferrer">
              Créer une clé sur OpenRouter
            </a>
          </p>

          <div className="dialog-actions">
            {hasKey ? (
              <button type="button" className="danger-button" onClick={handleRemoveKey}>
                Supprimer la clé
              </button>
            ) : (
              <span />
            )}
            <div className="dialog-actions-right">
              <button type="button" className="secondary-button" onClick={closeKeyDialog}>
                Annuler
              </button>
              <button type="submit" className="primary-button">
                Enregistrer
              </button>
            </div>
          </div>
        </form>
      </dialog>
    </div>
  );
}
