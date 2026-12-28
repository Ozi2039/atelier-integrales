import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent,
} from 'react';
import katex from 'katex';
import type { Problem } from '../../data/problems';
import { formatLongDate, toDateKey } from '../../lib/daily';
import { resolveDailyProblem, type DailyProblemEntry } from '../../lib/progress';
import { isLeak } from '../../lib/leakGuard';
import { buildStarterMessage } from '../../lib/starter';
import {
  chatStorageKey,
  loadStoredChat,
  removeStoredChat,
  saveStoredChat,
} from '../../lib/storage';
import { TutorRequestError, askTutor } from '../../lib/tutor';
import {
  ANSWER_MAX_LENGTH,
  validateAnswer,
  type AnswerVerdict,
} from '../../lib/validator';
import type { ProviderId } from '../../lib/providers';
import type { ChatMessage, Role } from '../../types';
import {
  CheckIcon,
  CrossIcon,
  KeyIcon,
  RotateIcon,
  SendIcon,
  SparkIcon,
} from '../../components/Icons';
import MathMarkdown from '../../components/MathMarkdown';
import BankComplete from '../../components/BankComplete';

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

interface IntegralChallengeProps {
  apiKey: string;
  provider: ProviderId;
  completedIds: readonly string[];
  onOpenKeyDialog: () => void;
  onActivityCompleted: (itemId: string) => void;
}

export default function IntegralChallenge(props: IntegralChallengeProps) {
  const [today] = useState(() => new Date());
  const dateKey = useMemo(() => toDateKey(today), [today]);
  const [daily] = useState(() => resolveDailyProblem(dateKey, props.completedIds));

  if (!daily) {
    return (
      <BankComplete
        activity="integrale"
        icon="∫"
        eyebrow="Intégrale du jour"
        total={500}
        noun="intégrales du catalogue"
      />
    );
  }

  return <IntegralChallengeView {...props} today={today} daily={daily} />;
}

function IntegralChallengeView({
  apiKey,
  provider,
  onOpenKeyDialog,
  onActivityCompleted,
  today,
  daily,
}: IntegralChallengeProps & { today: Date; daily: DailyProblemEntry }) {
  const { problem, index, total } = daily;
  const dateLabel = useMemo(() => formatLongDate(today), [today]);
  const currentChatKey = useMemo(
    () => chatStorageKey(toDateKey(today), problem.id),
    [today, problem.id],
  );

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

  const abortRef = useRef<AbortController | null>(null);
  const requestSeq = useRef(0);
  const answerAbortRef = useRef<AbortController | null>(null);
  const answerRequestSeq = useRef(0);
  const scrollRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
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

  // Abort in-flight requests when the tab unmounts.
  useEffect(() => {
    return () => {
      abortRef.current?.abort();
      answerAbortRef.current?.abort();
    };
  }, []);

  // The key was removed from the dialog: cancel everything in flight.
  useEffect(() => {
    if (apiKey) return;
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
  }, [apiKey]);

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
        provider,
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
        provider,
        problem,
        answer,
        signal: controller.signal,
      });

      if (sequence !== answerRequestSeq.current) return;
      setAnswerVerdict(verdict);
      if (verdict === 'correct') onActivityCompleted(problem.id);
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
      onOpenKeyDialog();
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

  return (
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
                Ajoute ta clé API pour faire vérifier ta réponse.{' '}
                <button type="button" className="answer-link" onClick={onOpenKeyDialog}>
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
                  Ajoute ta clé API (DeepSeek ou OpenRouter). Elle reste dans ce navigateur et
                  n’est envoyée qu’au fournisseur choisi.
                </p>
              </div>
              <button type="button" className="primary-button" onClick={onOpenKeyDialog}>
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
  );
}
