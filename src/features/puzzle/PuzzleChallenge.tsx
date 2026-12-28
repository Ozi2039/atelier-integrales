import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
} from 'react';
import { formatLongDate, toDateKey } from '../../lib/daily';
import { resolveDailyPuzzle, type DailyPuzzleEntry } from '../../lib/progress';
import {
  loadPuzzleProgress,
  removePuzzleProgress,
  savePuzzleProgress,
} from '../../lib/storage';
import type { ProviderId } from '../../lib/providers';
import { TutorRequestError } from '../../lib/tutor';
import {
  ANSWER_MAX_LENGTH,
  validatePuzzleAnswer,
  type AnswerVerdict,
} from '../../lib/validator';
import {
  CheckIcon,
  CrossIcon,
  RotateIcon,
  SparkIcon,
} from '../../components/Icons';
import MathMarkdown from '../../components/MathMarkdown';
import BankComplete from '../../components/BankComplete';

interface PuzzleChallengeProps {
  apiKey: string;
  provider: ProviderId;
  completedIds: readonly string[];
  onOpenKeyDialog: () => void;
  onActivityCompleted: (itemId: string) => void;
}

export default function PuzzleChallenge(props: PuzzleChallengeProps) {
  const [today] = useState(() => new Date());
  const dateKey = useMemo(() => toDateKey(today), [today]);
  const [daily] = useState(() => resolveDailyPuzzle(dateKey, props.completedIds));

  if (!daily) {
    return (
      <BankComplete
        activity="enigme"
        icon="?"
        eyebrow="Énigme du jour"
        total={500}
        noun="énigmes du catalogue"
      />
    );
  }

  return <PuzzleChallengeView {...props} today={today} daily={daily} />;
}

function PuzzleChallengeView({
  apiKey,
  provider,
  onOpenKeyDialog,
  onActivityCompleted,
  today,
  daily,
}: PuzzleChallengeProps & { today: Date; daily: DailyPuzzleEntry }) {
  const dateKey = useMemo(() => toDateKey(today), [today]);
  const dateLabel = useMemo(() => formatLongDate(today), [today]);
  const { puzzle, index, total } = daily;

  const [initial] = useState(() => loadPuzzleProgress(dateKey, puzzle.id));
  const [answerDraft, setAnswerDraft] = useState(initial.answer);
  const [hintsShown, setHintsShown] = useState(initial.hintsShown);
  const [verdict, setVerdict] = useState<AnswerVerdict | null>(initial.verdict);
  const [answerLoading, setAnswerLoading] = useState(false);
  const [answerError, setAnswerError] = useState<string | null>(null);

  const abortRef = useRef<AbortController | null>(null);
  const requestSeq = useRef(0);
  const reportedInitialRef = useRef(false);

  const hasKey = apiKey.length > 0;
  const hasProgress =
    answerDraft.trim().length > 0 ||
    hintsShown > 0 ||
    verdict !== null ||
    answerError !== null;

  // Keep the answer, revealed hints and verdict for this puzzle of the day.
  useEffect(() => {
    savePuzzleProgress(dateKey, puzzle.id, { answer: answerDraft, hintsShown, verdict });
  }, [dateKey, puzzle.id, answerDraft, hintsShown, verdict]);

  // A puzzle already marked correct counts toward today's streak.
  useEffect(() => {
    if (reportedInitialRef.current) return;
    reportedInitialRef.current = true;
    if (initial.verdict === 'correct') onActivityCompleted(puzzle.id);
  }, [initial.verdict, onActivityCompleted]);

  // Abort an in-flight check when the tab unmounts.
  useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  // The key was removed: cancel the running check.
  useEffect(() => {
    if (apiKey) return;
    requestSeq.current += 1;
    abortRef.current?.abort();
    abortRef.current = null;
    setAnswerLoading(false);
  }, [apiKey]);

  async function requestVerdict(answer: string) {
    if (!apiKey) return;

    const sequence = ++requestSeq.current;
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setAnswerLoading(true);
    setAnswerError(null);
    setVerdict(null);

    try {
      const result = await validatePuzzleAnswer({
        apiKey,
        provider,
        puzzle,
        answer,
        signal: controller.signal,
      });

      if (sequence !== requestSeq.current) return;
      setVerdict(result);
      if (result === 'correct') onActivityCompleted(puzzle.id);
    } catch (caught) {
      if (sequence !== requestSeq.current) return;
      if (caught instanceof Error && caught.name === 'AbortError') return;
      const friendlyMessage =
        caught instanceof TutorRequestError
          ? caught.message
          : 'Une erreur inattendue est survenue pendant la vérification. Réessaie dans un instant.';
      setAnswerError(friendlyMessage);
    } finally {
      if (sequence === requestSeq.current) {
        setAnswerLoading(false);
        abortRef.current = null;
      }
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmed = answerDraft.trim();
    if (!trimmed || answerLoading) return;
    if (!apiKey) {
      onOpenKeyDialog();
      return;
    }
    void requestVerdict(trimmed);
  }

  function handleAnswerChange(value: string) {
    setAnswerDraft(value);
    if (verdict) setVerdict(null);
    if (answerError) setAnswerError(null);
  }

  function handleRetry() {
    if (answerLoading || !apiKey) return;
    const trimmed = answerDraft.trim();
    if (trimmed) void requestVerdict(trimmed);
  }

  function handleShowHint() {
    setHintsShown((shown) => Math.min(3, shown + 1));
  }

  function handleReset() {
    if (!hasProgress) return;
    if (
      !window.confirm(
        'Effacer ta réponse et tes indices pour recommencer l’énigme du jour ?',
      )
    ) {
      return;
    }
    requestSeq.current += 1;
    abortRef.current?.abort();
    abortRef.current = null;
    setAnswerLoading(false);
    setAnswerDraft('');
    setHintsShown(0);
    setVerdict(null);
    setAnswerError(null);
    removePuzzleProgress(dateKey, puzzle.id);
  }

  return (
    <main className="workspace">
      <section className="problem-panel puzzle-panel-left" aria-labelledby="puzzle-title">
        <span className="problem-watermark" aria-hidden="true">
          ?
        </span>
        <div className="problem-inner">
          <div className="problem-topline">
            <span className="eyebrow">Énigme du jour</span>
            <span className="problem-count">
              N° {(index + 1).toLocaleString('fr-FR')} / {total.toLocaleString('fr-FR')}
            </span>
          </div>
          <p className="date-line">{dateLabel}</p>

          <div className="problem-tags">
            <span className="tag-theme">{puzzle.theme}</span>
            <span
              className="difficulty"
              aria-label={`Niveau ${puzzle.difficulty} sur 3`}
            >
              <span className="difficulty-bars" aria-hidden="true">
                {[1, 2, 3].map((level) => (
                  <i key={level} className={level <= puzzle.difficulty ? 'is-on' : ''} />
                ))}
              </span>
              <span className="difficulty-text">Niveau {puzzle.difficulty}/3</span>
            </span>
          </div>

          <h1 id="puzzle-title">{puzzle.title}</h1>

          <div className="puzzle-statement">
            <span className="equation-label">Énigme</span>
            <MathMarkdown content={puzzle.statement} />
          </div>

          <div className="puzzle-hints">
            <div className="puzzle-hints-head">
              <span className="equation-label">Indices</span>
              <span className="puzzle-hints-count">{hintsShown} / 3</span>
            </div>
            {hintsShown > 0 && (
              <ol className="hint-list">
                {puzzle.hints.slice(0, hintsShown).map((hint, hintIndex) => (
                  <li key={hintIndex} className="hint-item">
                    <span className="hint-num" aria-hidden="true">
                      {hintIndex + 1}
                    </span>
                    <div className="hint-text">
                      <MathMarkdown content={hint} />
                    </div>
                  </li>
                ))}
              </ol>
            )}
            {hintsShown < 3 ? (
              <button type="button" className="ghost-button hint-button" onClick={handleShowHint}>
                {hintsShown === 0
                  ? 'Afficher un premier indice'
                  : `Afficher l’indice ${hintsShown + 1}`}
              </button>
            ) : (
              <p className="hint-done">Les trois indices sont affichés.</p>
            )}
          </div>

          <div className="coach-note">
            <span className="coach-mark" aria-hidden="true">
              <SparkIcon />
            </span>
            <p>
              <strong>La règle du jeu.</strong> Cherche seul, demande un indice si tu bloques,
              puis vérifie ta réponse. Le verdict est binaire : correct ou incorrect.
            </p>
          </div>

          <div className="problem-actions">
            <button
              type="button"
              className="ghost-button"
              onClick={handleReset}
              disabled={!hasProgress}
            >
              <RotateIcon />
              Nouvelle tentative
            </button>
            <span className="problem-footnote">Réponse exacte · en français</span>
          </div>
        </div>
      </section>

      <section className="chat-panel puzzle-panel" aria-labelledby="puzzle-answer-title">
        <header className="chat-header">
          <div className="tutor-identity">
            <span className="tutor-avatar puzzle-avatar" aria-hidden="true">
              ?
            </span>
            <div>
              <h2 id="puzzle-answer-title">Ta réponse</h2>
              <p>
                {answerLoading
                  ? 'Vérification…'
                  : 'Vérifiée par IA · correct ou incorrect'}
              </p>
            </div>
          </div>
          <span className={`status-pill${hasKey ? ' is-ready' : ''}`}>
            {hasKey ? 'Clé enregistrée' : 'Clé requise'}
          </span>
        </header>

        <div className="puzzle-body">
          <form className="puzzle-form" onSubmit={handleSubmit} noValidate>
            <div className="answer-head">
              <label htmlFor="puzzle-answer-input">Ta réponse</label>
              <span className="answer-ai-note">Vérifiée par IA · correct ou incorrect</span>
            </div>
            <div className="puzzle-row">
              <input
                id="puzzle-answer-input"
                type="text"
                value={answerDraft}
                onChange={(event) => handleAnswerChange(event.target.value)}
                placeholder="Ta réponse…"
                maxLength={ANSWER_MAX_LENGTH}
                autoComplete="off"
                autoCapitalize="off"
                spellCheck={false}
                disabled={answerLoading}
              />
              <button
                type="submit"
                className="primary-button puzzle-submit"
                disabled={answerLoading || answerDraft.trim().length === 0}
              >
                {answerLoading ? 'Vérification…' : 'Vérifier'}
              </button>
            </div>

            {puzzle.answerNote && <p className="puzzle-answer-note">{puzzle.answerNote}</p>}

            {!hasKey && (
              <p className="puzzle-key-hint">
                Ajoute ta clé API pour faire vérifier ta réponse.{' '}
                <button type="button" className="text-link" onClick={onOpenKeyDialog}>
                  Configurer la clé
                </button>
              </p>
            )}

            {answerError && (
              <div className="puzzle-error" role="alert">
                <span>{answerError}</span>
                <button type="button" onClick={handleRetry} disabled={answerLoading}>
                  Réessayer
                </button>
              </div>
            )}

            {verdict && (
              <div
                className={`puzzle-result is-${verdict}`}
                role="status"
                aria-live="polite"
              >
                <span className="puzzle-result-icon" aria-hidden="true">
                  {verdict === 'correct' ? <CheckIcon /> : <CrossIcon />}
                </span>
                <div>
                  <strong>{verdict === 'correct' ? 'Correct' : 'Incorrect'}</strong>
                  <p>
                    {verdict === 'correct'
                      ? 'Ta réponse correspond à la valeur attendue.'
                      : 'Ce n’est pas la bonne réponse. Relis l’énoncé, tente une autre piste ou demande un indice.'}
                  </p>
                </div>
              </div>
            )}
          </form>

          {verdict === 'correct' ? (
            <section className="puzzle-explain" aria-labelledby="puzzle-explain-title">
              <h3 id="puzzle-explain-title">Pourquoi</h3>
              <MathMarkdown content={puzzle.explanation} />
              <div className="puzzle-expected">
                <MathMarkdown content={`**Réponse attendue :** $${puzzle.answer}$`} />
              </div>
            </section>
          ) : (
            !answerLoading && (
              <div className="puzzle-tips">
                <h3>Comment procéder ?</h3>
                <ul>
                  <li>Cherche seul d’abord : note tes idées, même incomplètes.</li>
                  <li>Demande un indice à gauche, un seul à la fois.</li>
                  <li>Écris ta réponse exacte, puis vérifie-la.</li>
                </ul>
              </div>
            )
          )}
        </div>

        <footer className="chat-footer puzzle-footer">
          <p className="composer-hint">
            Un seul verdict : correct ou incorrect. Aucune note partielle.
          </p>
        </footer>
      </section>
    </main>
  );
}
