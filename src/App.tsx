import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
  type MouseEvent as ReactMouseEvent,
} from 'react';
import { formatLongDate, toDateKey } from './lib/daily';
import {
  PROVIDER_ORDER,
  PROVIDERS,
  inferProviderFromKey,
  type ProviderId,
} from './lib/providers';
import {
  REMINDER_BODY,
  REMINDER_TITLE,
  formatNextReminder,
  formatReminderTime,
  hasPassedToday,
  isReminderDue,
  isValidTime,
  nextReminderAt,
  type ReminderSettings,
} from './lib/reminder';
import {
  getStoredActivity,
  getStoredKey,
  getStoredProvider,
  loadReminderSettings,
  removeStoredKey,
  removeStoredProvider,
  saveReminderSettings,
  saveStoredActivity,
  saveStoredKey,
  saveStoredProvider,
} from './lib/storage';
import type { ActivityId } from './types';
import { BellIcon, CloseIcon, KeyIcon, LockIcon } from './components/Icons';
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
    kicker: 'Maths · Raisonnement',
    title: 'L’énigme du jour',
    description:
      'Un problème de maths à résoudre seul : arithmétique, algèbre, analyse, combinatoire, probabilités. Indices progressifs et vérification de ta réponse.',
    meta: '750 problèmes · indices · vérification IA binaire',
    cta: 'Résoudre l’énigme',
    tone: 'gold',
    tabLabel: 'Énigme',
  },
];

const ACTIVITY_ORDER: readonly ActivityId[] = ['integrale', 'plume', 'enigme'];

function activityById(id: ActivityId): ActivityCard {
  return ACTIVITIES.find((item) => item.id === id) ?? ACTIVITIES[0];
}

function initialProvider(key: string): ProviderId {
  const stored = getStoredProvider();
  if (key.trim().startsWith('sk-or-')) return 'openrouter';
  return stored ?? inferProviderFromKey(key);
}

type PermissionState = NotificationPermission | 'unsupported';

function readNotificationPermission(): PermissionState {
  if (typeof window === 'undefined' || typeof window.Notification === 'undefined') {
    return 'unsupported';
  }
  return window.Notification.permission;
}

function showDailyNotification() {
  if (typeof window === 'undefined' || typeof window.Notification === 'undefined') return;
  try {
    const notification = new window.Notification(REMINDER_TITLE, {
      body: REMINDER_BODY,
      tag: 'daily-integral-rappel',
      icon: './favicon.svg',
      lang: 'fr',
    });
    notification.onclick = () => {
      window.focus();
      notification.close();
    };
  } catch {
    // Some browsers only allow notifications from a service worker.
  }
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
  const [provider, setProvider] = useState<ProviderId>(() => initialProvider(getStoredKey()));
  const [draftKey, setDraftKey] = useState('');
  const [draftProvider, setDraftProvider] = useState<ProviderId>('deepseek');
  const [showKey, setShowKey] = useState(false);
  const [modalError, setModalError] = useState<string | null>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);

  const [reminder, setReminder] = useState<ReminderSettings>(() => loadReminderSettings());
  const [permission, setPermission] = useState<PermissionState>(() =>
    readNotificationPermission(),
  );
  const [draftTime, setDraftTime] = useState('18:00');
  const [draftReminderEnabled, setDraftReminderEnabled] = useState(false);
  const [reminderError, setReminderError] = useState<string | null>(null);
  const reminderDialogRef = useRef<HTMLDialogElement>(null);

  const hasKey = apiKey.length > 0;
  const providerInfo = PROVIDERS[provider];
  const reminderActive = reminder.enabled && permission === 'granted';

  // Fire the daily reminder while the app is open in a tab. A timer targets
  // the next chosen time; a visibility check catches timers throttled in the
  // background, and each reminder is shown at most once per day.
  useEffect(() => {
    if (!reminder.enabled || permission !== 'granted') return;

    let timer: number | undefined;

    const check = (): boolean => {
      const now = new Date();
      const current = loadReminderSettings();
      if (!isReminderDue(now, current)) return false;
      showDailyNotification();
      const updated = { ...current, lastNotifiedDate: toDateKey(now) };
      saveReminderSettings(updated);
      setReminder(updated);
      return true;
    };

    const schedule = () => {
      window.clearTimeout(timer);
      const next = nextReminderAt(new Date(), reminder.time);
      if (!next) return;
      const delay = Math.min(Math.max(next.getTime() - Date.now(), 1000), 2_147_000_000);
      timer = window.setTimeout(() => {
        if (!check()) schedule();
      }, delay + 500);
    };

    const onVisible = () => {
      if (document.visibilityState === 'visible') {
        setPermission(readNotificationPermission());
        if (!check()) schedule();
      }
    };

    if (!check()) schedule();
    document.addEventListener('visibilitychange', onVisible);
    window.addEventListener('focus', onVisible);

    return () => {
      window.clearTimeout(timer);
      document.removeEventListener('visibilitychange', onVisible);
      window.removeEventListener('focus', onVisible);
    };
  }, [reminder.enabled, reminder.time, reminder.lastNotifiedDate, permission]);

  function chooseActivity(id: ActivityId) {
    setActivity(id);
    saveStoredActivity(dateKey, id);
  }

  function openKeyDialog() {
    const currentProvider = initialProvider(apiKey);
    setDraftKey(apiKey);
    setDraftProvider(currentProvider);
    setShowKey(false);
    setModalError(null);
    if (dialogRef.current && !dialogRef.current.open) dialogRef.current.showModal();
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
      setModalError('Entre une clé API.');
      return;
    }
    if (!saveStoredKey(trimmed)) {
      setModalError(
        'Ce navigateur n’a pas permis d’enregistrer la clé (stockage local indisponible).',
      );
      return;
    }
    saveStoredProvider(draftProvider);
    setApiKey(trimmed);
    setProvider(draftProvider);
    closeKeyDialog();
  }

  function handleRemoveKey() {
    removeStoredKey();
    removeStoredProvider();
    setApiKey('');
    setProvider('deepseek');
    closeKeyDialog();
  }

  function openReminderDialog() {
    const currentPermission = readNotificationPermission();
    setPermission(currentPermission);
    setDraftTime(reminder.time);
    setDraftReminderEnabled(reminder.enabled);
    setReminderError(null);
    if (reminderDialogRef.current && !reminderDialogRef.current.open) {
      reminderDialogRef.current.showModal();
    }
  }

  function closeReminderDialog() {
    reminderDialogRef.current?.close();
  }

  function handleReminderDialogClose() {
    setReminderError(null);
  }

  function handleReminderDialogClick(event: ReactMouseEvent<HTMLDialogElement>) {
    if (event.target === event.currentTarget) closeReminderDialog();
  }

  async function handleSaveReminder(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!isValidTime(draftTime)) {
      setReminderError('Choisis une heure valide (heures et minutes).');
      return;
    }

    const enabled = draftReminderEnabled;
    let currentPermission = readNotificationPermission();

    if (enabled) {
      if (currentPermission === 'unsupported') {
        setReminderError('Ce navigateur ne gère pas les notifications.');
        return;
      }
      if (currentPermission === 'default') {
        try {
          currentPermission = await window.Notification.requestPermission();
        } catch {
          currentPermission = readNotificationPermission();
        }
      }
      setPermission(currentPermission);
      if (currentPermission !== 'granted') {
        setReminderError(
          'Les notifications ne sont pas autorisées. Autorise-les pour ce site dans ton navigateur, puis réessaie.',
        );
        return;
      }
    }

    const now = new Date();
    const todayKey = toDateKey(now);
    let lastNotifiedDate = reminder.lastNotifiedDate;
    if (!enabled) {
      lastNotifiedDate = '';
    } else if (lastNotifiedDate !== todayKey && hasPassedToday(now, draftTime)) {
      // The chosen time already passed today: the first reminder is tomorrow.
      lastNotifiedDate = todayKey;
    }

    const updated: ReminderSettings = { enabled, time: draftTime, lastNotifiedDate };
    if (!saveReminderSettings(updated)) {
      setReminderError(
        'Ce navigateur n’a pas permis d’enregistrer le rappel (stockage local indisponible).',
      );
      return;
    }
    setReminder(updated);
    closeReminderDialog();
  }

  function handleDisableReminder() {
    const time = isValidTime(draftTime) ? draftTime : reminder.time;
    const updated: ReminderSettings = { enabled: false, time, lastNotifiedDate: '' };
    saveReminderSettings(updated);
    setReminder(updated);
    closeReminderDialog();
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
        <div className="header-actions">
          <button
            type="button"
            className={`reminder-button${reminderActive ? ' is-ready' : ''}`}
            onClick={openReminderDialog}
            aria-label="Configurer le rappel quotidien"
          >
            <BellIcon />
            <span className="btn-label-full">Rappel</span>
            <span className="btn-label-short">Rappel</span>
            {reminderActive && <span className="status-dot" aria-hidden="true" />}
          </button>
          <button
            type="button"
            className={`key-button${hasKey ? ' is-ready' : ''}`}
            onClick={openKeyDialog}
          >
            <KeyIcon />
            <span className="btn-label-full">{hasKey ? 'Gérer la clé' : 'Configurer la clé'}</span>
            <span className="btn-label-short">Clé</span>
            {hasKey && <span className="status-dot" aria-hidden="true" />}
          </button>
        </div>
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
            <IntegralChallenge
              apiKey={apiKey}
              provider={provider}
              onOpenKeyDialog={openKeyDialog}
            />
          )}
          {activity === 'plume' && (
            <PlumeChallenge
              apiKey={apiKey}
              provider={provider}
              onOpenKeyDialog={openKeyDialog}
            />
          )}
          {activity === 'enigme' && (
            <PuzzleChallenge
              apiKey={apiKey}
              provider={provider}
              onOpenKeyDialog={openKeyDialog}
            />
          )}
        </>
      )}

      <footer className="site-footer">
        <span>Ta clé reste dans ce navigateur.</span>
        <span className="site-footer-model">
          {providerInfo.label} · {providerInfo.model}
        </span>
      </footer>

      <dialog
        ref={reminderDialogRef}
        className="key-dialog"
        aria-labelledby="reminder-dialog-title"
        onClose={handleReminderDialogClose}
        onClick={handleReminderDialogClick}
      >
        <form className="key-card" onSubmit={handleSaveReminder} noValidate>
          <div className="key-card-head">
            <span className="dialog-icon reminder-icon" aria-hidden="true">
              <BellIcon />
            </span>
            <div>
              <h2 id="reminder-dialog-title">Rappel quotidien</h2>
              <p>
                Reçois une notification à l’heure de ton choix pour penser à ton défi du
                jour.
              </p>
            </div>
            <button
              type="button"
              className="icon-button"
              onClick={closeReminderDialog}
              aria-label="Fermer"
            >
              <CloseIcon />
            </button>
          </div>

          <p className={`reminder-status${reminderActive ? ' is-on' : ''}`}>
            {reminderActive
              ? `Rappel actif · chaque jour à ${formatReminderTime(reminder.time)}`
              : 'Rappel désactivé'}
          </p>

          <label className="field-label" htmlFor="reminder-time">
            Heure du rappel
          </label>
          <div className="time-field">
            <input
              id="reminder-time"
              type="time"
              value={draftTime}
              onChange={(event) => {
                setDraftTime(event.target.value);
                if (reminderError) setReminderError(null);
              }}
              step={60}
              disabled={permission === 'unsupported'}
              required
            />
          </div>

          <label className="reminder-check" htmlFor="reminder-enabled">
            <input
              id="reminder-enabled"
              type="checkbox"
              checked={draftReminderEnabled}
              onChange={(event) => {
                setDraftReminderEnabled(event.target.checked);
                if (reminderError) setReminderError(null);
              }}
              disabled={permission === 'unsupported'}
            />
            <span>Recevoir un rappel chaque jour</span>
          </label>

          {permission === 'unsupported' && (
            <p className="reminder-warning" role="status">
              Ce navigateur ne gère pas les notifications.
            </p>
          )}
          {permission === 'denied' && (
            <p className="reminder-warning" role="status">
              Les notifications sont bloquées pour ce site. Autorise-les dans les réglages
              du navigateur (icône à gauche de l’adresse), puis rouvre cette fenêtre.
            </p>
          )}

          {reminderError && (
            <p className="modal-error" role="alert">
              {reminderError}
            </p>
          )}

          {draftReminderEnabled && permission === 'granted' && isValidTime(draftTime) && (
            <p className="reminder-next">
              Prochain rappel : {formatNextReminder(new Date(), draftTime)}.
            </p>
          )}

          <p className="privacy-note">
            <BellIcon />
            <span>
              Le rappel s’affiche seulement quand Daily Integral est ouvert dans un onglet
              de ce navigateur, même en arrière-plan. Le navigateur peut le retarder si
              l’onglet est resté longtemps inactif.
            </span>
          </p>

          <div className="dialog-actions">
            {reminder.enabled ? (
              <button type="button" className="danger-button" onClick={handleDisableReminder}>
                Désactiver le rappel
              </button>
            ) : (
              <span />
            )}
            <div className="dialog-actions-right">
              <button type="button" className="secondary-button" onClick={closeReminderDialog}>
                Annuler
              </button>
              <button
                type="submit"
                className="primary-button"
                disabled={permission === 'unsupported'}
              >
                Enregistrer
              </button>
            </div>
          </div>
        </form>
      </dialog>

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
              <h2 id="key-dialog-title">Ta clé API</h2>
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

          <span className="field-label" id="provider-label">
            Fournisseur
          </span>
          <div
            className="provider-toggle"
            role="radiogroup"
            aria-labelledby="provider-label"
          >
            {PROVIDER_ORDER.map((id) => {
              const info = PROVIDERS[id];
              const selected = draftProvider === id;
              return (
                <button
                  key={id}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  className={`provider-option${selected ? ' is-active' : ''}`}
                  onClick={() => {
                    setDraftProvider(id);
                    if (modalError) setModalError(null);
                  }}
                  data-provider={id}
                >
                  <strong>{info.label}</strong>
                  <span>{info.description}</span>
                </button>
              );
            })}
          </div>

          <label className="field-label" htmlFor="api-key-input">
            Clé API {PROVIDERS[draftProvider].label}
          </label>
          <div className="key-field">
            <input
              id="api-key-input"
              type={showKey ? 'text' : 'password'}
              value={draftKey}
              onChange={(event) => {
                const value = event.target.value;
                setDraftKey(value);
                if (value.trim()) setDraftProvider(inferProviderFromKey(value));
                if (modalError) setModalError(null);
              }}
              placeholder={PROVIDERS[draftProvider].keyPlaceholder}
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
              n’est envoyée qu’à {PROVIDERS[draftProvider].label} pour le tuteur, la
              vérification des réponses et la correction des textes.
            </span>
          </p>

          <p className="key-help">
            Pas encore de clé ?{' '}
            <a
              href={PROVIDERS[draftProvider].keyUrl}
              target="_blank"
              rel="noopener noreferrer"
            >
              {PROVIDERS[draftProvider].keyUrlLabel}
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
