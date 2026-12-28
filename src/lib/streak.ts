import type { ActivityId } from '../types';

export interface DayRecord {
  date: string;
  activities: ActivityId[];
}

export interface StreakSummary {
  /** Consecutive completed days up to today (or up to yesterday if today is not done yet). */
  current: number;
  /** Longest consecutive run in the history, including the current run. */
  best: number;
  /** Number of distinct days with at least one completed challenge. */
  totalDays: number;
  todayDone: boolean;
  lastDoneDate: string | null;
}

export const ACTIVITY_ORDER: readonly ActivityId[] = ['integrale', 'plume', 'enigme'];

export const ACTIVITY_LABELS: Record<ActivityId, string> = {
  integrale: 'L’intégrale du jour',
  plume: 'La Plume',
  enigme: 'L’énigme du jour',
};

export const ACTIVITY_SHORT_LABELS: Record<ActivityId, string> = {
  integrale: 'Intégrale',
  plume: 'La Plume',
  enigme: 'Énigme',
};

const DATE_KEY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

export function isValidDateKey(value: string): boolean {
  return DATE_KEY_PATTERN.test(value);
}

/** Shifts a YYYY-MM-DD key by a number of days (UTC arithmetic avoids DST issues). */
export function shiftDateKey(dateKey: string, days: number): string {
  const [year, month, day] = dateKey.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  date.setUTCDate(date.getUTCDate() + days);
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, '0')}-${String(date.getUTCDate()).padStart(2, '0')}`;
}

/** Date keys of the `count` days ending on `todayKey`, oldest first. */
export function recentDayKeys(todayKey: string, count: number): string[] {
  const keys: string[] = [];
  for (let offset = count - 1; offset >= 0; offset -= 1) {
    keys.push(shiftDateKey(todayKey, -offset));
  }
  return keys;
}

export function summarizeStreak(
  doneDates: readonly string[],
  todayKey: string,
): StreakSummary {
  const uniqueSorted = Array.from(new Set(doneDates.filter(isValidDateKey))).sort();
  const doneSet = new Set(uniqueSorted);
  const todayDone = doneSet.has(todayKey);

  // A streak stays alive during the day if yesterday was completed.
  let current = 0;
  let cursor = todayDone ? todayKey : shiftDateKey(todayKey, -1);
  while (doneSet.has(cursor)) {
    current += 1;
    cursor = shiftDateKey(cursor, -1);
  }

  let bestRun = 0;
  let run = 0;
  let previous: string | null = null;
  for (const date of uniqueSorted) {
    run = previous !== null && shiftDateKey(previous, 1) === date ? run + 1 : 1;
    bestRun = Math.max(bestRun, run);
    previous = date;
  }

  return {
    current,
    best: Math.max(bestRun, current),
    totalDays: uniqueSorted.length,
    todayDone,
    lastDoneDate: uniqueSorted.length > 0 ? uniqueSorted[uniqueSorted.length - 1] : null,
  };
}

/**
 * Picks which challenge to suggest. The choice favors what was done least
 * recently, then what was done least often. Challenges already completed today
 * are skipped while at least one challenge is still left for today.
 */
export function suggestActivity(
  todayKey: string,
  history: readonly DayRecord[],
): ActivityId {
  const todayActivities = history.find((day) => day.date === todayKey)?.activities ?? [];
  const remaining = ACTIVITY_ORDER.filter((id) => !todayActivities.includes(id));
  const pool = remaining.length > 0 ? remaining : ACTIVITY_ORDER;

  const stats = new Map<ActivityId, { lastDate: string; count: number }>();
  for (const id of ACTIVITY_ORDER) stats.set(id, { lastDate: '', count: 0 });

  for (const day of history) {
    if (!isValidDateKey(day.date)) continue;
    for (const id of new Set(day.activities)) {
      const entry = stats.get(id);
      if (!entry) continue;
      if (day.date > entry.lastDate) entry.lastDate = day.date;
      entry.count += 1;
    }
  }

  return [...pool].sort((a, b) => {
    const first = stats.get(a)!;
    const second = stats.get(b)!;
    if (first.lastDate !== second.lastDate) {
      return first.lastDate < second.lastDate ? -1 : 1;
    }
    if (first.count !== second.count) return first.count - second.count;
    return ACTIVITY_ORDER.indexOf(a) - ACTIVITY_ORDER.indexOf(b);
  })[0];
}
