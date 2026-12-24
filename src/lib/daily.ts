import type { Problem } from '../data/problems';
import { TOTAL_PROBLEMS, getBankProblem } from '../data/bank';

/**
 * The daily cycle starts on 24 December 2026. It advances by one problem per
 * local calendar day through the curated entries and then through the
 * generated bank, so everyone sees the same integral on the same date and no
 * integral repeats until the whole catalogue is done.
 */
export const CYCLE_ANCHOR = { year: 2026, month: 12, day: 24 } as const;
const DAY_MS = 86_400_000;

export interface DailyProblem {
  problem: Problem;
  index: number;
  total: number;
}

function positiveMod(value: number, modulus: number): number {
  return ((value % modulus) + modulus) % modulus;
}

/** UTC calendar day number, built from local calendar parts to avoid DST shifts. */
function calendarDayNumber(date: Date): number {
  return Math.floor(
    Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / DAY_MS,
  );
}

export function getCycleIndex(date: Date, total: number = TOTAL_PROBLEMS): number {
  if (total <= 0) return 0;
  const anchorDay = Math.floor(
    Date.UTC(CYCLE_ANCHOR.year, CYCLE_ANCHOR.month - 1, CYCLE_ANCHOR.day) / DAY_MS,
  );
  return positiveMod(calendarDayNumber(date) - anchorDay, total);
}

export function getDailyProblem(date: Date): DailyProblem {
  const index = getCycleIndex(date);
  return { problem: getBankProblem(index), index, total: TOTAL_PROBLEMS };
}

export function toDateKey(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function formatLongDate(date: Date): string {
  const formatted = new Intl.DateTimeFormat('fr-FR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(date);
  return formatted.charAt(0).toUpperCase() + formatted.slice(1);
}
