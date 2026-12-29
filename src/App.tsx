import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
  type MouseEvent as ReactMouseEvent,
} from 'react';
import {
  hasAndroidNotifications,
  openAndroidNotificationSettings,
  readAndroidNotificationState,
  requestAndroidNotificationPermission,
  syncAndroidHistory,
  syncAndroidReminder,
} from './lib/android';
import { formatLongDate, toDateKey } from './lib/daily';
import {
  PROVIDER_ORDER,
  PROVIDERS,
  inferProviderFromKey,
  type ProviderId,
} from './lib/providers';
import {
  REMINDER_TITLE,
  buildReminderBody,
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
  loadActivityHistory,
  loadReminderSettings,
  markActivityDone,
  markItemDone,
  removeStoredKey,
  removeStoredProvider,
  saveReminderSettings,
  saveStoredActivity,
  saveStoredKey,
  saveStoredProvider,
} from './lib/storage';
import {
  ACTIVITY_LABELS,
  ACTIVITY_SHORT_LABELS,
  recentDayKeys,
  suggestActivity,
  summarizeStreak,
  type DayRecord,
} from './lib/streak';
import {
  loadCompletions,
  summarizeCompletions,
  type CompletionMap,
} from './lib/progress';
import type { ActivityId } from './types';
import { BellIcon, CloseIcon, FlameIcon, KeyIcon, LockIcon } from './components/Icons';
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
    meta: '500 intégrales · tuteur IA',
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
    meta: '500 sujets · objectif : 100 mots par jour',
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
    meta: '500 énigmes · indices · vérification IA binaire',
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
  if (typeof window === 'undefined') return 'unsupported';
  if (hasAndroidNotifications()) return readAndroidNotificationState();
  if (typeof window.Notification === 'undefined') return 'unsupported';
  return window.Notification.permission;
}

function showDailyNotification(activity: ActivityId) {
  if (typeof window === 'undefined' || typeof window.Notification === 'undefined') return;
  try {
    const notification = new window.Notification(REMINDER_TITLE, {
      body: buildReminderBody(activity),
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

function formatShortDay(dateKey: string): string {
  const [year, month, day] = dateKey.split('-').map(Number);
  return new Intl.DateTimeFormat('fr-FR', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  }).format(new Date(year, month - 1, day));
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
  const streakDialogRef = useRef<HTMLDialogElement>(null);
  const [history, setHistory] = useState<DayRecord[]>(() => loadActivityHistory());
  const [completions, setCompletions] = useState<CompletionMap>(() => loadCompletions());

  const hasKey = apiKey.length > 0;
  const androidApp = typeof window !== 'undefined' ? window.AtelierAndroid : undefined;
  const nativeNotifications = hasAndroidNotifications();
  const providerInfo = PROVIDERS[provider];
  const reminderActive = reminder.enabled && permission === 'granted';

  const streak = useMemo(
    () => summarizeStreak(history.map((day) => day.date), dateKey),
    [history, dateKey],
  );
  const todaySuggestion = useMemo(
    () => suggestActivity(dateKey, history),
    [dateKey, history],
  );
  const recentDays = useMemo(() => recentDayKeys(dateKey, 7).reverse(), [dateKey]);
  const progress = useMemo(() => summarizeCompletions(completions), [completions]);

  // Fire the daily reminder while the app is open in a tab. A timer targets
  // the next chosen time; a visibility check catches timers throttled in the
  // background, and each reminder is shown at most once per day.
  useEffect(() => {
    if (!reminder.enabled || permission !== 'granted' || nativeNotifications) return;

    let timer: number | undefined;

    const check = (): boolean => {
      const now = new Date();
      const current = loadReminderSettings();
      if (!isReminderDue(now, current)) return false;
      showDailyNotification(suggestActivity(toDateKey(now), loadActivityHistory()));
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
  }, [reminder.enabled, reminder.time, reminder.lastNotifiedDate, permission, nativeNotifications]);

  // In the Android app, the native side owns the alarm and the notification.
  useEffect(() => {
    if (!nativeNotifications) return;
    syncAndroidReminder(reminder.enabled && permission === 'granted', reminder.time);
  }, [nativeNotifications, reminder.enabled, reminder.time, permission]);

  // Keep the completion history on the Android side so the notification can pick
  // the suggested challenge even after several days without opening the app.
  useEffect(() => {
    if (!nativeNotifications) return;
    syncAndroidHistory(history);
  }, [nativeNotifications, history]);

  // Refresh the Android notification permission when the app comes back to front.
  useEffect(() => {
    if (!nativeNotifications) return;
    const onNativeResume = () => setPermission(readNotificationPermission());
    window.AtelierNotifications = {
      ...(window.AtelierNotifications ?? {}),
      onResume: onNativeResume,
    };
    return () => {
      if (window.AtelierNotifications) window.AtelierNotifications.onResume = undefined;
    };
  }, [nativeNotifications]);

  function chooseActivity(id: ActivityId) {
    setActivity(id);
    saveStoredActivity(dateKey, id);
  }

  function completeActivity(id: ActivityId, itemId: string) {
    markItemDone(id, itemId);
    markActivityDone(dateKey, id);
    setCompletions(loadCompletions());
    setHistory(loadActivityHistory());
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
          currentPermission = nativeNotifications
            ? await requestAndroidNotificationPermission()
            : await window.Notification.requestPermission();
        } catch {
          currentPermission = readNotificationPermission();
        }
      }
      setPermission(currentPermission);
      if (currentPermission !== 'granted') {
        setReminderError(
          nativeNotifications
            ? 'Les notifications sont bloquées pour L’Atelier du jour. Autorise-les dans les réglages Android de l’application, puis réessaie.'
            : 'Les notifications ne sont pas autorisées. Autorise-les pour ce site dans ton navigateur, puis réessaie.',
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

  function openStreakDialog() {
    if (streakDialogRef.current && !streakDialogRef.current.open) {
      streakDialogRef.current.showModal();
    }
  }

  function closeStreakDialog() {
    streakDialogRef.current?.close();
  }

  function handleStreakDialogClick(event: ReactMouseEvent<HTMLDialogElement>) {
    if (event.target === event.currentTarget) closeStreakDialog();
  }

  return (
    <div className="app">
      <header className="site-header">
        <a className="site-title" href="./" aria-label="L’Atelier du jour, accueil">
          L’Atelier du jour
        </a>
        <div className="header-actions">
          <button
            type="button"
            className={`streak-button${streak.current > 0 ? ' is-on' : ''}`}
            onClick={openStreakDialog}
            aria-label={`Ta série : ${streak.current} jour${streak.current > 1 ? 's' : ''}`}
            title="Ta série"
          >
            <FlameIcon />
            <span className="streak-value">{streak.current}</span>
            <span className="btn-label-full">jour{streak.current > 1 ? 's' : ''}</span>
          </button>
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
              completedIds={completions.integrale}
              onOpenKeyDialog={openKeyDialog}
              onActivityCompleted={(itemId) => completeActivity('integrale', itemId)}
            />
          )}
          {activity === 'plume' && (
            <PlumeChallenge
              apiKey={apiKey}
              provider={provider}
              completedIds={completions.plume}
              onOpenKeyDialog={openKeyDialog}
              onActivityCompleted={(itemId) => completeActivity('plume', itemId)}
            />
          )}
          {activity === 'enigme' && (
            <PuzzleChallenge
              apiKey={apiKey}
              provider={provider}
              completedIds={completions.enigme}
              onOpenKeyDialog={openKeyDialog}
              onActivityCompleted={(itemId) => completeActivity('enigme', itemId)}
            />
          )}
        </>
      )}

      <footer className="site-footer">
        <span className="site-footer-left">
          <span>Ta clé reste dans ce navigateur.</span>
          {androidApp ? (
            <button
              type="button"
              className="footer-link-button"
              onClick={() => androidApp.verifierMiseAJour()}
            >
              Vérifier les mises à jour
            </button>
          ) : (
            <a className="footer-link" href="./atelier-du-jour.apk" download>
              Application Android (APK)
            </a>
          )}
        </span>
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

          <p className="reminder-suggestion">
            <strong>Suggestion du jour :</strong> {ACTIVITY_LABELS[todaySuggestion]}.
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
              {nativeNotifications
                ? 'Les notifications sont bloquées pour L’Atelier du jour. Autorise-les dans les réglages Android de l’application, puis rouvre cette fenêtre.'
                : 'Les notifications sont bloquées pour ce site. Autorise-les dans les réglages du navigateur (icône à gauche de l’adresse), puis rouvre cette fenêtre.'}
            </p>
          )}
          {permission === 'denied' && nativeNotifications && (
            <button
              type="button"
              className="secondary-button reminder-settings-button"
              onClick={openAndroidNotificationSettings}
            >
              Ouvrir les réglages Android
            </button>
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
              {nativeNotifications
                ? 'Le rappel s’affiche en notification Android à l’heure choisie, même si l’application est fermée. La notification suggère le défi que tu n’as pas fait depuis le plus longtemps.'
                : 'Le rappel s’affiche seulement quand L’Atelier du jour est ouvert dans un onglet de ce navigateur, même en arrière-plan. Le navigateur peut le retarder si l’onglet est resté longtemps inactif. La notification suggère le défi que tu n’as pas fait depuis le plus longtemps.'}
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
        ref={streakDialogRef}
        className="key-dialog"
        aria-labelledby="streak-dialog-title"
        onClick={handleStreakDialogClick}
      >
        <div className="key-card">
          <div className="key-card-head">
            <span className="dialog-icon streak-icon" aria-hidden="true">
              <FlameIcon />
            </span>
            <div>
              <h2 id="streak-dialog-title">Ta série</h2>
              <p>
                Un jour compte quand tu termines au moins un défi : bonne réponse à
                l’intégrale ou à l’énigme, ou objectif de 100 mots atteint avec La Plume.
              </p>
            </div>
            <button
              type="button"
              className="icon-button"
              onClick={closeStreakDialog}
              aria-label="Fermer"
            >
              <CloseIcon />
            </button>
          </div>

          <div className="streak-stats">
            <div className="streak-stat is-main">
              <span>Série actuelle</span>
              <strong>
                {streak.current} jour{streak.current > 1 ? 's' : ''}
              </strong>
            </div>
            <div className="streak-stat">
              <span>Meilleure série</span>
              <strong>
                {streak.best} jour{streak.best > 1 ? 's' : ''}
              </strong>
            </div>
            <div className="streak-stat">
              <span>Jours terminés</span>
              <strong>{streak.totalDays}</strong>
            </div>
          </div>

          <p className={`streak-today${streak.todayDone ? ' is-done' : ''}`}>
            {streak.todayDone
              ? 'Aujourd’hui : défi terminé.'
              : streak.current > 0
                ? 'Aujourd’hui : pas encore terminé. Ta série reste active jusqu’à la fin de la journée.'
                : 'Aujourd’hui : termine un défi pour commencer une série.'}
          </p>

          <div className="streak-progress">
            <span className="field-label">Ta progression depuis le début</span>
            <ul className="progress-list">
              {ACTIVITY_ORDER.map((id) => {
                const entry = progress[id];
                const percent = entry.total > 0 ? Math.round((entry.done / entry.total) * 100) : 0;
                return (
                  <li key={id} className="progress-row" data-progress={id}>
                    <div className="progress-head">
                      <span className="progress-label">{ACTIVITY_LABELS[id]}</span>
                      <span className="progress-count">
                        {entry.done} / {entry.total}
                      </span>
                    </div>
                    <div
                      className="progress-bar"
                      role="progressbar"
                      aria-label={`${ACTIVITY_LABELS[id]} : ${entry.done} sur ${entry.total} terminés`}
                      aria-valuemin={0}
                      aria-valuemax={entry.total}
                      aria-valuenow={entry.done}
                    >
                      <div className="progress-fill" style={{ width: `${percent}%` }} />
                    </div>
                  </li>
                );
              })}
            </ul>
            <p className="progress-note">
              Un défi terminé ne revient plus. Un défi commencé sans bonne réponse n’est pas
              terminé : il revient un autre jour.
            </p>
          </div>

          <div className="streak-days">
            <span className="field-label">7 derniers jours</span>
            <ul className="streak-day-list">
              {recentDays.map((day) => {
                const activities = history.find((entry) => entry.date === day)?.activities ?? [];
                return (
                  <li
                    key={day}
                    className={`streak-day${day === dateKey ? ' is-today' : ''}${activities.length > 0 ? ' is-done' : ''}`}
                    data-date={day}
                  >
                    <span className="streak-day-date">
                      {day === dateKey ? 'Aujourd’hui' : formatShortDay(day)}
                    </span>
                    <span className="streak-day-tags">
                      {activities.length > 0 ? (
                        activities.map((id) => (
                          <span key={id} className="streak-tag">
                            {ACTIVITY_SHORT_LABELS[id]}
                          </span>
                        ))
                      ) : (
                        <span className="streak-day-empty">—</span>
                      )}
                    </span>
                  </li>
                );
              })}
            </ul>
          </div>

          <p className="reminder-suggestion streak-suggestion">
            <strong>Suggestion du jour :</strong> {ACTIVITY_LABELS[todaySuggestion]}. Le
            rappel quotidien suggère le défi que tu n’as pas fait depuis le plus longtemps.
          </p>

          <div className="dialog-actions">
            <span />
            <div className="dialog-actions-right">
              <button type="button" className="secondary-button" onClick={closeStreakDialog}>
                Fermer
              </button>
            </div>
          </div>
        </div>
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
