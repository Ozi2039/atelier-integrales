import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
} from 'react';
import { formatLongDate, toDateKey } from '../../lib/daily';
import {
  resolveDailySubject,
  subjectEntryAt,
  type DailySubjectEntry,
} from '../../lib/progress';
import {
  PLUME_DAILY_GOAL,
  PLUME_TEXT_MAX_LENGTH,
  PLUME_TYPE_LABELS,
  countWords,
  fingerprintText,
  isCorrectionOf,
  requestPlumeReport,
  type PlumeErrorType,
  type PlumeReport,
} from '../../lib/plume';
import {
  loadPlumeGoal,
  loadStoredText,
  plumeTextStorageKey,
  removeStoredText,
  savePlumeGoal,
  saveStoredText,
  type PlumeGoal,
} from '../../lib/storage';
import type { ProviderId } from '../../lib/providers';
import { TutorRequestError } from '../../lib/tutor';
import { CheckIcon, SparkIcon } from '../../components/Icons';
import BankComplete from '../../components/BankComplete';

interface PlumeChallengeProps {
  apiKey: string;
  provider: ProviderId;
  completedIds: readonly string[];
  onOpenKeyDialog: () => void;
  onActivityCompleted: (itemId: string) => void;
}

function typeLabel(type: PlumeErrorType): string {
  return type === 'autre' ? 'Erreur' : PLUME_TYPE_LABELS[type];
}

export default function PlumeChallenge(props: PlumeChallengeProps) {
  const [today] = useState(() => new Date());
  const dateKey = useMemo(() => toDateKey(today), [today]);
  const [subject] = useState<DailySubjectEntry | null>(() => {
    const goal = loadPlumeGoal(dateKey);
    if (goal.sujet !== null) {
      const credited = subjectEntryAt(goal.sujet);
      if (credited) return credited;
    }
    return resolveDailySubject(dateKey, props.completedIds);
  });

  if (!subject) {
    return (
      <BankComplete
        activity="plume"
        icon="P"
        eyebrow="La Plume · Écriture"
        total={500}
        noun="sujets de La Plume"
      />
    );
  }

  return <PlumeChallengeView {...props} today={today} subject={subject} />;
}

function PlumeChallengeView({
  apiKey,
  provider,
  onOpenKeyDialog,
  onActivityCompleted,
  today,
  subject,
}: PlumeChallengeProps & { today: Date; subject: DailySubjectEntry }) {
  const dateKey = useMemo(() => toDateKey(today), [today]);
  const dateLabel = useMemo(() => formatLongDate(today), [today]);
  const textStorageKey = useMemo(() => plumeTextStorageKey(dateKey), [dateKey]);

  const [text, setText] = useState(() => loadStoredText(textStorageKey));
  const [report, setReport] = useState<PlumeReport | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [goal, setGoal] = useState<PlumeGoal>(() => loadPlumeGoal(dateKey));

  const abortRef = useRef<AbortController | null>(null);
  const requestSeq = useRef(0);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const reportedGoalRef = useRef(false);

  const hasKey = apiKey.length > 0;
  const wordCount = useMemo(() => countWords(text), [text]);
  const remaining = Math.max(0, PLUME_DAILY_GOAL - goal.mots);
  const percent = Math.min(100, Math.round((goal.mots / PLUME_DAILY_GOAL) * 100));
  const errorCount = report?.erreurs.length ?? 0;

  // Keep the draft of the day so a refresh does not lose the text.
  useEffect(() => {
    if (text.length === 0) removeStoredText(textStorageKey);
    else saveStoredText(textStorageKey, text);
  }, [text, textStorageKey]);

  // Reaching the daily word goal completes today’s subject and counts toward
  // the streak. The credited subject is saved so a reload cannot credit a
  // second subject on the same day.
  useEffect(() => {
    if (reportedGoalRef.current || goal.mots < PLUME_DAILY_GOAL) return;
    if (goal.sujet !== null) return;
    reportedGoalRef.current = true;
    const updated: PlumeGoal = { ...goal, sujet: subject.index };
    savePlumeGoal(updated);
    setGoal(updated);
    onActivityCompleted(String(subject.index));
  }, [goal, subject.index, onActivityCompleted]);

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
    setLoading(false);
  }, [apiKey]);

  function recordWords(sourceText: string) {
    const current = loadPlumeGoal(dateKey);
    let updated: PlumeGoal;

    if (current.dernierTexte && isCorrectionOf(sourceText, current.dernierTexte)) {
      // Correcting an already counted text does not add its words again.
      updated = { ...current, dernierTexte: sourceText };
    } else {
      const fingerprint = fingerprintText(sourceText);
      const textes = current.textes.includes(fingerprint)
        ? current.textes
        : [...current.textes, fingerprint].slice(-200);
      const mots = current.textes.includes(fingerprint)
        ? current.mots
        : current.mots + countWords(sourceText);
      updated = { ...current, textes, mots, dernierTexte: sourceText };
    }

    savePlumeGoal(updated);
    setGoal(updated);
  }

  async function requestCheck(sourceText: string) {
    if (!apiKey) return;

    const sequence = ++requestSeq.current;
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setLoading(true);
    setError(null);

    try {
      const result = await requestPlumeReport({
        apiKey,
        provider,
        text: sourceText,
        signal: controller.signal,
      });

      if (sequence !== requestSeq.current) return;
      setReport(result);
      recordWords(sourceText);
    } catch (caught) {
      if (sequence !== requestSeq.current) return;
      if (caught instanceof Error && caught.name === 'AbortError') return;
      const friendlyMessage =
        caught instanceof TutorRequestError
          ? caught.message
          : 'La vérification a échoué. Réessaie dans un instant.';
      setError(friendlyMessage);
      setReport(null);
    } finally {
      if (sequence === requestSeq.current) {
        setLoading(false);
        abortRef.current = null;
      }
    }
  }

  function handleVerify() {
    if (loading) return;
    const trimmed = text.trim();
    if (!trimmed) {
      setError('Écris d’abord un texte en français.');
      setReport(null);
      textareaRef.current?.focus();
      return;
    }
    if (!apiKey) {
      onOpenKeyDialog();
      return;
    }
    void requestCheck(trimmed);
  }

  function handleTextareaKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') {
      event.preventDefault();
      handleVerify();
    }
  }

  function handleClear() {
    if (text.trim().length > 0 && !window.confirm('Effacer ton texte et recommencer ?')) {
      return;
    }
    requestSeq.current += 1;
    abortRef.current?.abort();
    abortRef.current = null;
    setLoading(false);
    setText('');
    setReport(null);
    setError(null);

    const current = loadPlumeGoal(dateKey);
    if (current.dernierTexte) {
      const updated = { ...current, dernierTexte: '' };
      savePlumeGoal(updated);
      setGoal(updated);
    }
    textareaRef.current?.focus();
  }

  return (
    <main className="workspace">
      <section className="problem-panel plume-panel" aria-labelledby="plume-title">
        <span className="problem-watermark" aria-hidden="true">
          P
        </span>
        <div className="problem-inner">
          <div className="problem-topline">
            <span className="eyebrow">La Plume · Écriture</span>
            <span className="problem-count">
              Sujet {(subject.index + 1).toLocaleString('fr-FR')} /{' '}
              {subject.total.toLocaleString('fr-FR')}
            </span>
          </div>
          <p className="date-line">{dateLabel}</p>

          <h1 id="plume-title">Sujet du jour</h1>

          <div className="subject-card">
            <span className="equation-label">À écrire</span>
            <p className="subject-text">{subject.subject}</p>
          </div>

          <div className={`goal-card${remaining === 0 ? ' is-done' : ''}`}>
            <div className="goal-head">
              <span className="goal-title">Objectif du jour</span>
              <span className="goal-count">
                {goal.mots} / {PLUME_DAILY_GOAL} mots
              </span>
            </div>
            <div
              className="goal-bar"
              role="progressbar"
              aria-label="Progression de l’objectif quotidien"
              aria-valuemin={0}
              aria-valuemax={PLUME_DAILY_GOAL}
              aria-valuenow={Math.min(goal.mots, PLUME_DAILY_GOAL)}
            >
              <div className="goal-fill" style={{ width: `${percent}%` }} />
            </div>
            <p className="goal-msg">
              {remaining === 0
                ? 'Objectif atteint. Bravo !'
                : `Encore ${remaining} mot${remaining > 1 ? 's' : ''} aujourd’hui.`}
            </p>
          </div>

          <div className="coach-note">
            <span className="coach-mark" aria-hidden="true">
              <SparkIcon />
            </span>
            <p>
              <strong>La règle du jeu.</strong> L’IA repère tes erreurs et explique la règle,
              sans jamais écrire la correction. À toi de réécrire ton texte jusqu’à ce qu’il
              soit propre.
            </p>
          </div>

          <div className="problem-actions">
            <span className="problem-footnote">
              Sujet proposé · tu peux écrire sur autre chose
            </span>
          </div>
        </div>
      </section>

      <section className="chat-panel plume-workspace" aria-labelledby="plume-editor-title">
        <header className="chat-header">
          <div className="tutor-identity">
            <span className="tutor-avatar plume-avatar" aria-hidden="true">
              P
            </span>
            <div>
              <h2 id="plume-editor-title">Ton texte</h2>
              <p>
                {loading
                  ? 'Lecture de ton texte…'
                  : report
                    ? errorCount === 0
                      ? 'Aucune erreur repérée'
                      : `${errorCount} erreur${errorCount > 1 ? 's' : ''} repérée${errorCount > 1 ? 's' : ''}`
                    : 'Repère tes erreurs · sans correction toute faite'}
              </p>
            </div>
          </div>
          <span className="status-pill is-ready">
            {wordCount} mot{wordCount > 1 ? 's' : ''}
          </span>
        </header>

        <div className="plume-body">
          <label className="sr-only" htmlFor="plume-text">
            Ton texte en français
          </label>
          <textarea
            id="plume-text"
            ref={textareaRef}
            className="plume-textarea"
            value={text}
            onChange={(event) => setText(event.target.value)}
            onKeyDown={handleTextareaKeyDown}
            placeholder="Écris ou colle ton texte en français…"
            maxLength={PLUME_TEXT_MAX_LENGTH}
            spellCheck={false}
            autoComplete="off"
            autoCorrect="off"
            autoCapitalize="sentences"
            lang="fr"
            disabled={loading}
          />

          <div className="plume-actions">
            <span className="plume-shortcut">Ctrl + Entrée pour vérifier</span>
            <div className="plume-buttons">
              <button
                type="button"
                className="secondary-button"
                onClick={handleClear}
                disabled={loading || text.length === 0}
              >
                Effacer
              </button>
              <button
                type="button"
                className="primary-button"
                onClick={handleVerify}
                disabled={loading || text.trim().length === 0}
              >
                {loading ? 'Analyse en cours…' : 'Repérer mes erreurs'}
              </button>
            </div>
          </div>

          {!hasKey && (
            <p className="plume-key-hint">
              Ajoute ta clé API pour faire vérifier ton texte.{' '}
              <button type="button" className="text-link" onClick={onOpenKeyDialog}>
                Configurer la clé
              </button>
            </p>
          )}

          <div className="plume-results" aria-live="polite">
            {loading && (
              <div className="plume-state is-loading" role="status">
                <span className="plume-spinner" aria-hidden="true" />
                <p className="plume-state-text">Lecture de ton texte…</p>
              </div>
            )}

            {!loading && error && (
              <div className="plume-state is-error" role="alert">
                <p className="plume-state-title">La vérification a échoué.</p>
                <p className="plume-state-text">{error}</p>
              </div>
            )}

            {!loading && !error && !report && (
              <div className="plume-state">
                <span className="plume-state-icon" aria-hidden="true">
                  ✎
                </span>
                <p className="plume-state-title">Tes erreurs apparaîtront ici.</p>
                <p className="plume-state-text">
                  Repère les erreurs, corrige ton texte, puis vérifie-le à nouveau.
                </p>
              </div>
            )}

            {!loading && !error && report && (
              <>
                {report.erreurs.length === 0 ? (
                  <div className="plume-state is-success">
                    <span className="plume-state-icon" aria-hidden="true">
                      <CheckIcon />
                    </span>
                    <p className="plume-state-title">Aucune erreur repérée.</p>
                    <p className="plume-state-text">
                      Ton texte semble correct. Continue comme ça !
                    </p>
                  </div>
                ) : (
                  <>
                    <div className="plume-report-head">
                      <h3>Erreurs repérées</h3>
                      <span className="puce">
                        {errorCount} erreur{errorCount > 1 ? 's' : ''}
                      </span>
                    </div>
                    <ol className="plume-error-list">
                      {report.erreurs.map((item, itemIndex) => (
                        <li key={`${itemIndex}-${item.extrait}`} className="plume-error">
                          <div className="plume-error-head">
                            <span className="plume-error-num">{itemIndex + 1}</span>
                            <span className={`plume-badge type-${item.type}`}>
                              {typeLabel(item.type)}
                            </span>
                          </div>
                          {item.extrait && (
                            <blockquote className="plume-extract">{item.extrait}</blockquote>
                          )}
                          {item.probleme && (
                            <p className="plume-problem">
                              <strong>Le problème : </strong>
                              {item.probleme}
                            </p>
                          )}
                          {item.regle && (
                            <p className="plume-rule">
                              <strong>Règle à appliquer : </strong>
                              {item.regle}
                            </p>
                          )}
                        </li>
                      ))}
                    </ol>
                  </>
                )}

                {report.commentaire && (
                  <div className="plume-comment">
                    <strong>Remarque : </strong>
                    {report.commentaire}
                  </div>
                )}
              </>
            )}
          </div>
        </div>

        <footer className="plume-reminder">
          Les corrections ne sont pas affichées. Réécris ton texte, puis clique sur « Repérer
          mes erreurs » pour vérifier tes corrections.
        </footer>
      </section>
    </main>
  );
}
