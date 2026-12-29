import type { ActivityId } from '../types';

export type AndroidNotificationState = 'granted' | 'denied' | 'default';

export interface AndroidHistoryDay {
  date: string;
  activities: readonly ActivityId[];
}

type Bridge = NonNullable<Window['AtelierAndroid']>;

function bridge(): Bridge | undefined {
  if (typeof window === 'undefined') return undefined;
  return window.AtelierAndroid;
}

/** True inside the Android app when the native notification bridge is available. */
export function hasAndroidNotifications(): boolean {
  const b = bridge();
  return !!b && typeof b.etatNotifications === 'function';
}

export function readAndroidNotificationState(): AndroidNotificationState {
  const b = bridge();
  if (!b || typeof b.etatNotifications !== 'function') return 'denied';
  const state = b.etatNotifications();
  if (state === 'granted' || state === 'denied' || state === 'default') return state;
  return 'default';
}

/** Asks Android for notification permission and waits for the user's answer. */
export function requestAndroidNotificationPermission(): Promise<'granted' | 'denied'> {
  const b = bridge();
  const demander = b?.demanderAutorisationNotifications;
  if (!b || typeof demander !== 'function') {
    return Promise.resolve('denied');
  }
  return new Promise((resolve) => {
    let settled = false;
    const finish = (state: string) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      if (window.AtelierNotifications) window.AtelierNotifications.onPermission = undefined;
      resolve(state === 'granted' ? 'granted' : 'denied');
    };
    const timer = setTimeout(() => finish(readAndroidNotificationState()), 120_000);
    window.AtelierNotifications = {
      ...(window.AtelierNotifications ?? {}),
      onPermission: finish,
    };
    demander.call(b);
  });
}

/** Sends the reminder switch and time to the Android alarm. */
export function syncAndroidReminder(active: boolean, time: string): void {
  const b = bridge();
  if (!b || typeof b.enregistrerRappel !== 'function') return;
  b.enregistrerRappel(active, time);
}

/**
 * Sends the completion history to Android. The native side picks the suggested
 * challenge when the notification fires, so it stays right even after days
 * without opening the app.
 */
export function syncAndroidHistory(history: readonly AndroidHistoryDay[]): void {
  const b = bridge();
  if (!b || typeof b.enregistrerHistorique !== 'function') return;
  const compact = history.map((day) => ({ date: day.date, activities: [...day.activities] }));
  b.enregistrerHistorique(JSON.stringify(compact));
}

export function openAndroidNotificationSettings(): void {
  const b = bridge();
  if (b && typeof b.ouvrirReglagesNotifications === 'function') {
    b.ouvrirReglagesNotifications();
  }
}
