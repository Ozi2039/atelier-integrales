import type { ActivityId } from '../types';
import { toDateKey } from './daily';
import { ACTIVITY_LABELS } from './streak';

export interface ReminderSettings {
  enabled: boolean;
  /** Local time of day, "HH:MM". */
  time: string;
  /** Local date key (YYYY-MM-DD) of the last reminder shown. */
  lastNotifiedDate: string;
}

export const REMINDER_TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;

export const DEFAULT_REMINDER: ReminderSettings = {
  enabled: false,
  time: '18:00',
  lastNotifiedDate: '',
};

export const REMINDER_TITLE = 'L’Atelier du jour';

/** Notification body: suggests the challenge chosen from the completion history. */
export function buildReminderBody(activity: ActivityId): string {
  return `Ton défi du jour t’attend. Suggestion : ${ACTIVITY_LABELS[activity]}.`;
}

export function isValidTime(value: string): boolean {
  return REMINDER_TIME_PATTERN.test(value);
}

export function parseTime(value: string): { hours: number; minutes: number } | null {
  if (!isValidTime(value)) return null;
  const [hours, minutes] = value.split(':').map(Number);
  return { hours, minutes };
}

function minutesOfDay(date: Date): number {
  return date.getHours() * 60 + date.getMinutes();
}

function targetMinutes(time: string): number | null {
  const parsed = parseTime(time);
  return parsed ? parsed.hours * 60 + parsed.minutes : null;
}

/** True once today's chosen time has been reached (or passed). */
export function hasPassedToday(now: Date, time: string): boolean {
  const target = targetMinutes(time);
  if (target === null) return false;
  return minutesOfDay(now) >= target;
}

/**
 * True when the reminder must be shown now: it is enabled, its time has been
 * reached, and it has not been shown yet today.
 */
export function isReminderDue(now: Date, settings: ReminderSettings): boolean {
  if (!settings.enabled) return false;
  const target = targetMinutes(settings.time);
  if (target === null) return false;
  if (settings.lastNotifiedDate === toDateKey(now)) return false;
  return minutesOfDay(now) >= target;
}

/** Next date and time the reminder should fire, or null for an invalid time. */
export function nextReminderAt(now: Date, time: string): Date | null {
  const parsed = parseTime(time);
  if (!parsed) return null;
  const next = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate(),
    parsed.hours,
    parsed.minutes,
    0,
    0,
  );
  if (next.getTime() <= now.getTime()) next.setDate(next.getDate() + 1);
  return next;
}

/** Formats "18:05" as "18 h 05". */
export function formatReminderTime(time: string): string {
  const parsed = parseTime(time);
  if (!parsed) return time;
  return `${String(parsed.hours).padStart(2, '0')} h ${String(parsed.minutes).padStart(2, '0')}`;
}

/** Human readable next reminder, e.g. "aujourd’hui à 18 h 00" or "demain à 08 h 30". */
export function formatNextReminder(now: Date, time: string): string {
  const next = nextReminderAt(now, time);
  if (!next) return '';
  const day = toDateKey(next) === toDateKey(now) ? 'aujourd’hui' : 'demain';
  return `${day} à ${formatReminderTime(time)}`;
}
