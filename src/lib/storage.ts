import type { ActivityId, ChatMessage } from '../types';
import {
  DEFAULT_REMINDER,
  isValidTime,
  type ReminderSettings,
} from './reminder';
import type { ProviderId } from './providers';
import { isValidDateKey, type DayRecord } from './streak';

/** Kept under the old name so existing saved keys are reused. */
const KEY_STORAGE = 'daily-integral:openrouter-key';
const PROVIDER_STORAGE = 'daily-integral:provider';
const REMINDER_STORAGE = 'daily-integral:rappel';
const CHAT_PREFIX = 'daily-integral:chat:';
const ACTIVITY_PREFIX = 'daily-integral:defi:';
const COMPLETED_PREFIX = 'daily-integral:fait:';
const DONE_ITEMS_PREFIX = 'daily-integral:termine:';
const FROZEN_ITEM_PREFIX = 'daily-integral:item:';
const ACTIVITY_IDS: readonly ActivityId[] = ['integrale', 'plume', 'enigme'];
const PLUME_GOAL_STORAGE = 'daily-integral:plume:objectif';
const PLUME_TEXT_PREFIX = 'daily-integral:plume:texte:';
const PUZZLE_PROGRESS_PREFIX = 'daily-integral:enigme:';
const LEGACY_KEY_STORAGE = 'atelier-integrales:openrouter-key';
const LEGACY_CHAT_PREFIX = 'atelier-integrales:chat:';
/** Old key from the standalone Plume app, served from the same GitHub Pages origin. */
const LEGACY_PLUME_KEY_STORAGE = 'plume.cle';
/** Old daily goal from the standalone Plume app. */
const LEGACY_PLUME_GOAL_STORAGE = 'plume.objectif';

export function getStoredKey(): string {
  try {
    const current = window.localStorage.getItem(KEY_STORAGE)?.trim() ?? '';
    if (current) return current;

    for (const legacyKey of [LEGACY_KEY_STORAGE, LEGACY_PLUME_KEY_STORAGE]) {
      const legacy = window.localStorage.getItem(legacyKey)?.trim() ?? '';
      if (!legacy) continue;
      try {
        window.localStorage.setItem(KEY_STORAGE, legacy);
      } catch {
        // The legacy key stays usable for this session even if migration fails.
      }
      return legacy;
    }
    return '';
  } catch {
    return '';
  }
}

/** Returns false when the browser refuses local storage (private mode, quota, etc.). */
export function saveStoredKey(key: string): boolean {
  try {
    window.localStorage.setItem(KEY_STORAGE, key);
    return true;
  } catch {
    return false;
  }
}

export function removeStoredKey(): void {
  try {
    window.localStorage.removeItem(KEY_STORAGE);
    window.localStorage.removeItem(LEGACY_KEY_STORAGE);
    window.localStorage.removeItem(LEGACY_PLUME_KEY_STORAGE);
  } catch {
    // Nothing to clean up if storage is unavailable.
  }
}

/* ---------- Provider (DeepSeek or OpenRouter) ---------- */

export function getStoredProvider(): ProviderId | null {
  try {
    const value = window.localStorage.getItem(PROVIDER_STORAGE);
    return value === 'deepseek' || value === 'openrouter' ? value : null;
  } catch {
    return null;
  }
}

export function saveStoredProvider(provider: ProviderId): void {
  try {
    window.localStorage.setItem(PROVIDER_STORAGE, provider);
  } catch {
    // The provider still works for this session when storage is unavailable.
  }
}

export function removeStoredProvider(): void {
  try {
    window.localStorage.removeItem(PROVIDER_STORAGE);
  } catch {
    // Nothing to clean up if storage is unavailable.
  }
}

/* ---------- Daily reminder ---------- */

function parseReminder(raw: string | null): ReminderSettings | null {
  if (!raw) return null;
  try {
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== 'object' || parsed === null) return null;
    const candidate = parsed as Record<string, unknown>;
    const time =
      typeof candidate.time === 'string' && isValidTime(candidate.time)
        ? candidate.time
        : DEFAULT_REMINDER.time;
    const lastNotifiedDate =
      typeof candidate.lastNotifiedDate === 'string' &&
      /^\d{4}-\d{2}-\d{2}$/.test(candidate.lastNotifiedDate)
        ? candidate.lastNotifiedDate
        : '';
    return { enabled: candidate.enabled === true, time, lastNotifiedDate };
  } catch {
    return null;
  }
}

export function loadReminderSettings(): ReminderSettings {
  try {
    return parseReminder(window.localStorage.getItem(REMINDER_STORAGE)) ?? {
      ...DEFAULT_REMINDER,
    };
  } catch {
    return { ...DEFAULT_REMINDER };
  }
}

/** Returns false when the browser refuses local storage. */
export function saveReminderSettings(settings: ReminderSettings): boolean {
  try {
    window.localStorage.setItem(REMINDER_STORAGE, JSON.stringify(settings));
    return true;
  } catch {
    return false;
  }
}

/* ---------- Daily activity choice ---------- */

export function getStoredActivity(dateKey: string): ActivityId | null {
  try {
    const value = window.localStorage.getItem(`${ACTIVITY_PREFIX}${dateKey}`);
    return value === 'integrale' || value === 'plume' || value === 'enigme' ? value : null;
  } catch {
    return null;
  }
}

export function saveStoredActivity(dateKey: string, activity: ActivityId): void {
  try {
    window.localStorage.setItem(`${ACTIVITY_PREFIX}${dateKey}`, activity);
  } catch {
    // The choice still works for this session when storage is unavailable.
  }
}

/* ---------- Integral conversation ---------- */

export function chatStorageKey(dateKey: string, problemId: string): string {
  return `${CHAT_PREFIX}${dateKey}:${problemId}`;
}

function legacyChatKey(key: string): string | null {
  if (!key.startsWith(CHAT_PREFIX)) return null;
  return `${LEGACY_CHAT_PREFIX}${key.slice(CHAT_PREFIX.length)}`;
}

export function loadStoredChat(key: string): ChatMessage[] {
  try {
    let raw = window.localStorage.getItem(key);
    let fromLegacy = false;
    if (!raw) {
      const legacyKey = legacyChatKey(key);
      if (legacyKey) {
        raw = window.localStorage.getItem(legacyKey);
        fromLegacy = Boolean(raw);
      }
    }
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const messages = parsed.filter(isChatMessage);
    if (fromLegacy && messages.length > 0) {
      try {
        window.localStorage.setItem(key, JSON.stringify(messages));
      } catch {
        // The legacy conversation stays readable even if migration fails.
      }
    }
    return messages;
  } catch {
    return [];
  }
}

export function saveStoredChat(key: string, messages: ChatMessage[]): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(messages));
  } catch {
    // The conversation still works in memory when storage is unavailable.
  }
}

export function removeStoredChat(key: string): void {
  try {
    window.localStorage.removeItem(key);
    const legacyKey = legacyChatKey(key);
    if (legacyKey) window.localStorage.removeItem(legacyKey);
  } catch {
    // Nothing to clean up if storage is unavailable.
  }
}

/* ---------- Plume: daily word goal ---------- */

export interface PlumeGoal {
  date: string;
  mots: number;
  textes: string[];
  /** Last text counted for the goal, used to avoid counting corrections twice. */
  dernierTexte: string;
  /** Subject index credited when the daily goal was reached, or null. */
  sujet: number | null;
}

function parsePlumeGoal(raw: string | null): PlumeGoal | null {
  if (!raw) return null;
  try {
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== 'object' || parsed === null) return null;
    const candidate = parsed as Record<string, unknown>;
    if (typeof candidate.date !== 'string') return null;
    const mots =
      typeof candidate.mots === 'number' && Number.isFinite(candidate.mots) && candidate.mots > 0
        ? Math.floor(candidate.mots)
        : 0;
    const textes = Array.isArray(candidate.textes)
      ? candidate.textes.filter((item): item is string => typeof item === 'string').slice(-200)
      : [];
    const dernierTexte = typeof candidate.dernierTexte === 'string' ? candidate.dernierTexte : '';
    const sujet =
      typeof candidate.sujet === 'number' && Number.isInteger(candidate.sujet) && candidate.sujet >= 0
        ? candidate.sujet
        : null;
    return { date: candidate.date, mots, textes, dernierTexte, sujet };
  } catch {
    return null;
  }
}

export function loadPlumeGoal(dateKey: string): PlumeGoal {
  try {
    const current = parsePlumeGoal(window.localStorage.getItem(PLUME_GOAL_STORAGE));
    if (current && current.date === dateKey) return current;

    const legacy = parsePlumeGoal(window.localStorage.getItem(LEGACY_PLUME_GOAL_STORAGE));
    if (legacy && legacy.date === dateKey) {
      try {
        window.localStorage.setItem(PLUME_GOAL_STORAGE, JSON.stringify(legacy));
      } catch {
        // Keep using the migrated goal even if saving fails.
      }
      return legacy;
    }
  } catch {
    // Fall through to a fresh goal.
  }
  return { date: dateKey, mots: 0, textes: [], dernierTexte: '', sujet: null };
}

export function savePlumeGoal(goal: PlumeGoal): void {
  try {
    window.localStorage.setItem(PLUME_GOAL_STORAGE, JSON.stringify(goal));
  } catch {
    // The goal stays usable in memory when storage is unavailable.
  }
}

export function plumeTextStorageKey(dateKey: string): string {
  return `${PLUME_TEXT_PREFIX}${dateKey}`;
}

export function loadStoredText(key: string): string {
  try {
    return window.localStorage.getItem(key) ?? '';
  } catch {
    return '';
  }
}

export function saveStoredText(key: string, text: string): void {
  try {
    window.localStorage.setItem(key, text);
  } catch {
    // The text still works in memory when storage is unavailable.
  }
}

export function removeStoredText(key: string): void {
  try {
    window.localStorage.removeItem(key);
  } catch {
    // Nothing to clean up if storage is unavailable.
  }
}

/* ---------- Math puzzle progress ---------- */

export type StoredPuzzleVerdict = 'correct' | 'incorrect' | null;

export interface PuzzleProgress {
  answer: string;
  hintsShown: number;
  verdict: StoredPuzzleVerdict;
}

export function puzzleProgressKey(dateKey: string, puzzleId: string): string {
  return `${PUZZLE_PROGRESS_PREFIX}${dateKey}:${puzzleId}`;
}

export function loadPuzzleProgress(dateKey: string, puzzleId: string): PuzzleProgress {
  const fallback: PuzzleProgress = { answer: '', hintsShown: 0, verdict: null };
  try {
    const raw = window.localStorage.getItem(puzzleProgressKey(dateKey, puzzleId));
    if (!raw) return fallback;
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== 'object' || parsed === null) return fallback;
    const candidate = parsed as Record<string, unknown>;
    const answer = typeof candidate.answer === 'string' ? candidate.answer.slice(0, 500) : '';
    const hintsShown =
      typeof candidate.hintsShown === 'number' && Number.isInteger(candidate.hintsShown)
        ? Math.min(3, Math.max(0, candidate.hintsShown))
        : 0;
    const verdict =
      candidate.verdict === 'correct' || candidate.verdict === 'incorrect'
        ? candidate.verdict
        : null;
    return { answer, hintsShown, verdict };
  } catch {
    return fallback;
  }
}

export function savePuzzleProgress(
  dateKey: string,
  puzzleId: string,
  progress: PuzzleProgress,
): void {
  try {
    window.localStorage.setItem(puzzleProgressKey(dateKey, puzzleId), JSON.stringify(progress));
  } catch {
    // Progress still works in memory when storage is unavailable.
  }
}

export function removePuzzleProgress(dateKey: string, puzzleId: string): void {
  try {
    window.localStorage.removeItem(puzzleProgressKey(dateKey, puzzleId));
  } catch {
    // Nothing to clean up if storage is unavailable.
  }
}

export function completedStorageKey(dateKey: string): string {
  return `${COMPLETED_PREFIX}${dateKey}`;
}

function parseCompletedActivities(raw: string | null): ActivityId[] {
  if (!raw) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return ACTIVITY_IDS.filter((id) => parsed.includes(id));
  } catch {
    return [];
  }
}

/** Challenges completed on a given day (empty when nothing is recorded). */
export function loadCompletedActivities(dateKey: string): ActivityId[] {
  try {
    return parseCompletedActivities(window.localStorage.getItem(completedStorageKey(dateKey)));
  } catch {
    return [];
  }
}

/** Records a completed challenge for the day and returns the day's completed list. */
export function markActivityDone(dateKey: string, activity: ActivityId): ActivityId[] {
  const current = loadCompletedActivities(dateKey);
  if (current.includes(activity)) return current;
  const updated = ACTIVITY_IDS.filter((id) => id === activity || current.includes(id));
  try {
    window.localStorage.setItem(completedStorageKey(dateKey), JSON.stringify(updated));
  } catch {
    // Completion stays usable for this session even if storage is unavailable.
  }
  return updated;
}

/** Completed item keys for one challenge (problem id, puzzle id or subject index). */
export function loadCompletedItems(activity: ActivityId): string[] {
  try {
    const raw = window.localStorage.getItem(`${DONE_ITEMS_PREFIX}${activity}`);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return Array.from(
      new Set(parsed.filter((item): item is string => typeof item === 'string' && item.length > 0)),
    );
  } catch {
    return [];
  }
}

/** Records an item as completed and returns the challenge's completed list. */
export function markItemDone(activity: ActivityId, itemId: string): string[] {
  const current = loadCompletedItems(activity);
  if (current.includes(itemId)) return current;
  const updated = [...current, itemId];
  try {
    window.localStorage.setItem(`${DONE_ITEMS_PREFIX}${activity}`, JSON.stringify(updated));
  } catch {
    // Completion stays usable for this session even if storage is unavailable.
  }
  return updated;
}

/** Bank index frozen as today's item for a challenge, or null. */
export function loadFrozenIndex(dateKey: string, activity: ActivityId): number | null {
  try {
    const raw = window.localStorage.getItem(`${FROZEN_ITEM_PREFIX}${dateKey}:${activity}`);
    if (raw === null) return null;
    const value = Number(raw);
    return Number.isInteger(value) && value >= 0 ? value : null;
  } catch {
    return null;
  }
}

/** Keeps the same item for the whole day, even after a reload. */
export function saveFrozenIndex(dateKey: string, activity: ActivityId, index: number): void {
  try {
    window.localStorage.setItem(`${FROZEN_ITEM_PREFIX}${dateKey}:${activity}`, String(index));
  } catch {
    // The item still shows for this session when storage is unavailable.
  }
}

/** Completed challenges for every recorded day, sorted from oldest to newest. */
export function loadActivityHistory(): DayRecord[] {
  const days: DayRecord[] = [];
  try {
    for (let index = 0; index < window.localStorage.length; index += 1) {
      const key = window.localStorage.key(index);
      if (!key || !key.startsWith(COMPLETED_PREFIX)) continue;
      const date = key.slice(COMPLETED_PREFIX.length);
      if (!isValidDateKey(date)) continue;
      const activities = loadCompletedActivities(date);
      if (activities.length > 0) days.push({ date, activities });
    }
  } catch {
    return [];
  }
  return days.sort((a, b) => a.date.localeCompare(b.date));
}

function isChatMessage(value: unknown): value is ChatMessage {
  if (typeof value !== 'object' || value === null) return false;
  const candidate = value as Partial<ChatMessage>;
  return (
    (candidate.role === 'user' || candidate.role === 'assistant') &&
    typeof candidate.content === 'string' &&
    candidate.content.length > 0 &&
    typeof candidate.id === 'string' &&
    typeof candidate.createdAt === 'number'
  );
}
