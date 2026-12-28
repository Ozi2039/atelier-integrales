/**
 * The old daily cycle started on 24 December 2026 and advanced by one item per
 * calendar day. The date helpers below are still used to anchor the legacy
 * history migration; today's challenge is picked from what the user has not
 * completed yet (see progress.ts).
 */
export const CYCLE_ANCHOR = { year: 2026, month: 12, day: 24 } as const;
const DAY_MS = 86_400_000;

/** UTC calendar day number, built from local calendar parts to avoid DST shifts. */
function calendarDayNumber(year: number, month: number, day: number): number {
  return Math.floor(Date.UTC(year, month - 1, day) / DAY_MS);
}

/** Number of calendar days between the cycle anchor and a local date key. */
export function daysSinceAnchorForDateKey(dateKey: string): number {
  const [year, month, day] = dateKey.split('-').map(Number);
  const anchorDay = calendarDayNumber(CYCLE_ANCHOR.year, CYCLE_ANCHOR.month, CYCLE_ANCHOR.day);
  return calendarDayNumber(year, month, day) - anchorDay;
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
