import {
  useMemo,
  useRef,
  useState,
  type FormEvent,
  type MouseEvent as ReactMouseEvent,
} from 'react';
import { formatLongDate, toDateKey } from './lib/daily';
import {
  getStoredActivity,
  getStoredKey,
  removeStoredKey,
  saveStoredActivity,
  saveStoredKey,
} from './lib/storage';
import { OPENROUTER_MODEL } from './lib/tutor';
import type { ActivityId } from './types';
import { CloseIcon, KeyIcon, LockIcon } from './components/Icons';
import IntegralChallenge from './features/integral/IntegralChallenge';
import PlumeChallenge from './features/plume/PlumeChallenge';
import PuzzleChallenge from './features/puzzle/PuzzleChallenge';

interface ActivityCard {
  id: ActivityId;
  icon: string;
  kicker: string;
  title: string;
  description: string;
  meta: string;
  cta: string;
  tone: 'forest' | 'terracotta' | 'gold';
  tabLabel: string;
}

const ACTIVITIES: readonly ActivityCard[] = [
  {
    id: 'integrale',
    icon: '∫',
    kicker: 'Maths · Analyse',
    title: 'L’intégrale du jour',
    description:
      'Une intégrale définie avancée, avec un tuteur socratique qui ne donne jamais la valeur finale.',
    meta: '10 022 intégrales · tuteur IA',
    cta: 'Faire l’intégrale',
    tone: 'forest',
    tabLabel: 'Intégrale',
  },
  {
    id: 'plume',
    icon: 'P',
    kicker: 'Français · Écriture',
    title: 'La Plume',
    description:
      'Un sujet d’écriture en français. L’IA repère tes erreurs et explique les règles, sans jamais les corriger.',
    meta: 'Objectif : 100 mots par jour',
    cta: 'Écrire avec La Plume',
    tone: 'terracotta',
    tabLabel: 'La Plume',
  },
  {
    id: 'enigme',
    icon: '?',
    kicker: 'Maths · Logique',
    title: 'L’énigme du jour',
    description:
      'Une énigme mathématique à résoudre seul, avec des indices progressifs et une vérification de ta réponse.',
    meta: 'Indices · vérification IA binaire',
    cta: 'Résoudre l’énigme',
    tone: 'gold',
    tabLabel: 'Énigme',
  },
];

const ACTIVITY_ORDER: readonly ActivityId[] = ['integrale', 'plume', 'enigme'];

function activityById(id: ActivityId): ActivityCard {
  return ACTIVITIES.find((item) => item.id === id) ?? ACTIVITIES[0];
}

function DailyChooser({
  dateLabel,
  onChoose,
}: {
  dateLabel: string;
  onChoose: (id: ActivityId) => void;
}) {
  return (
    <main className="chooser">
      <div className="chooser-head">
        <span className="chooser-kicker">Défi du jour</span>
        <p className="chooser-date">{dateLabel}</p>
        <h1>Choisis ton défi du jour</h1>
        <p className="chooser-intro">
          Un seul défi par jour suffit pour garder l’esprit en mouvement. Intégrale, écriture
          ou énigme : à toi de choisir.
        </p>
      </div>

      <div className="chooser-grid">
        {ACTIVITIES.map((item) => (
          <button
            key={item.id}
            type="button"
            className={`choice-card tone-${item.tone}`}
            onClick={() => onChoose(item.id)}
            data-activity={item.id}
          >
            <span className="choice-icon" aria-hidden="true">
              {item.icon}
            </span>
            <span className="choice-kicker">{item.kicker}</span>
            <span className="choice-title">{item.title}</span>
            <span className="choice-desc">{item.description}</span>
            <span className="choice-meta">{item.meta}</span>
            <span className="choice-cta">
              {item.cta} <span aria-hidden="true">→</span>
            </span>
          </button>
        ))}
      </div>

      <p className="chooser-foot">
        Ton choix est gardé pour aujourd’hui. Tu peux passer d’un défi à l’autre avec les
        onglets.
      </p>
    </main>
  );
}

export default function App() {
  const [today] = useState(() => new Date());
  const dateKey = useMemo(() => toDateKey(today), [today]);
  const dateLabel = useMemo(() => formatLongDate(today), [today]);

  const [activity, setActivity] = useState<ActivityId | null>(() =>
    getStoredActivity(dateKey),
  );
  const [apiKey, setApiKey] = useState(() => getStoredKey());
  const [draftKey, setDraftKey] = useState('');
  const [showKey, setShowKey] = useState(false);
  const [modalError, setModalError] = useState<string | null>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);

  const hasKey = apiKey.length > 0;

  function chooseActivity(id: ActivityId) {
    setActivity(id);
    saveStoredActivity(dateKey, id);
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
            <span className="brand-sub">Intégrale · Plume · Énigme</span>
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

      {activity === null ? (
        <DailyChooser dateLabel={dateLabel} onChoose={chooseActivity} />
      ) : (
        <>
          <nav className="activity-tabs" aria-label="Défi du jour">
            <span className="activity-tabs-label">Défi du jour</span>
            <div className="activity-tab-list">
              {ACTIVITY_ORDER.map((id) => {
                const item = activityById(id);
                const active = activity === id;
                return (
                  <button
                    key={id}
                    type="button"
                    className={`activity-tab tone-${item.tone}${active ? ' is-active' : ''}`}
                    onClick={() => chooseActivity(id)}
                    aria-pressed={active}
                    data-activity={id}
                  >
                    <span className="activity-tab-icon" aria-hidden="true">
                      {item.icon}
                    </span>
                    {item.tabLabel}
                  </button>
                );
              })}
            </div>
          </nav>

          {activity === 'integrale' && (
            <IntegralChallenge apiKey={apiKey} onOpenKeyDialog={openKeyDialog} />
          )}
          {activity === 'plume' && (
            <PlumeChallenge apiKey={apiKey} onOpenKeyDialog={openKeyDialog} />
          )}
          {activity === 'enigme' && (
            <PuzzleChallenge apiKey={apiKey} onOpenKeyDialog={openKeyDialog} />
          )}
        </>
      )}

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
              <p>
                Elle débloque le tuteur, la vérification de tes réponses et la correction de
                tes textes.
              </p>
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
              n’est envoyée qu’à OpenRouter pour le tuteur, la vérification des réponses et la
              correction des textes.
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
