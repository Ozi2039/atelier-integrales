import type { ActivityId } from '../types';
import { daysSinceAnchorForDateKey } from './daily';
import {
  loadActivityHistory,
  loadCompletedItems,
  loadFrozenIndex,
  markItemDone,
  saveFrozenIndex,
} from './storage';
import {
  TOTAL_PROBLEMS,
  findNextUndoneProblemIndex,
  getBankProblem,
  getProblemIdAt,
} from '../data/bank';
import {
  TOTAL_PUZZLES,
  findNextUndonePuzzleIndex,
  getBankPuzzle,
  getPuzzleIdAt,
} from '../data/puzzleBank';
import {
  TOTAL_WRITING_SUBJECTS,
  findNextUndoneSubjectIndex,
  getWritingSubject,
  legacySubjectIndexForDateKey,
} from '../data/plumeSubjects';
import type { Problem } from '../data/problems';
import type { MathPuzzle } from '../data/puzzles';

/** Size of each challenge bank: 500 integrals, 500 subjects, 500 puzzles. */
export const ACTIVITY_BANK_TOTALS: Record<ActivityId, number> = {
  integrale: TOTAL_PROBLEMS,
  plume: TOTAL_WRITING_SUBJECTS,
  enigme: TOTAL_PUZZLES,
};

/** Completed item keys per challenge: problem id, puzzle id, or subject index. */
export type CompletionMap = Record<ActivityId, string[]>;

export interface ActivityProgress {
  done: number;
  total: number;
}

export type ProgressSummary = Record<ActivityId, ActivityProgress>;

const MIGRATION_FLAG = 'daily-integral:termine:migre';

/**
 * Before item tracking existed, a day only recorded which challenges were
 * completed. The item shown on that date is known from the old date rotation,
 * so it can be marked as done once, when it still exists in the 500-item bank.
 */
function migrateLegacyCompletions(): void {
  try {
    if (window.localStorage.getItem(MIGRATION_FLAG)) return;
  } catch {
    return;
  }

  for (const day of loadActivityHistory()) {
    const offset = daysSinceAnchorForDateKey(day.date);
    if (day.activities.includes('integrale') && offset >= 0 && offset < TOTAL_PROBLEMS) {
      markItemDone('integrale', getProblemIdAt(offset));
    }
    if (day.activities.includes('enigme') && offset >= 0 && offset < TOTAL_PUZZLES) {
      markItemDone('enigme', getPuzzleIdAt(offset));
    }
    if (day.activities.includes('plume')) {
      markItemDone('plume', String(legacySubjectIndexForDateKey(day.date)));
    }
  }

  try {
    window.localStorage.setItem(MIGRATION_FLAG, '1');
  } catch {
    // The migration is idempotent: it can run again on the next load.
  }
}

/** Completed items for the three challenges, after the one-time migration. */
export function loadCompletions(): CompletionMap {
  migrateLegacyCompletions();
  return {
    integrale: loadCompletedItems('integrale'),
    plume: loadCompletedItems('plume'),
    enigme: loadCompletedItems('enigme'),
  };
}

/** Completed count out of the bank total for each challenge. */
export function summarizeCompletions(completions: CompletionMap): ProgressSummary {
  const summary = {} as ProgressSummary;
  for (const id of Object.keys(ACTIVITY_BANK_TOTALS) as ActivityId[]) {
    const total = ACTIVITY_BANK_TOTALS[id];
    const unique = new Set(completions[id]).size;
    summary[id] = { done: Math.min(unique, total), total };
  }
  return summary;
}

export interface DailyProblemEntry {
  problem: Problem;
  index: number;
  total: number;
}

export interface DailyPuzzleEntry {
  puzzle: MathPuzzle;
  index: number;
  total: number;
}

export interface DailySubjectEntry {
  subject: string;
  index: number;
  total: number;
}

/**
 * Today's integral: the item frozen for this date when it exists, otherwise
 * the first integral not completed yet. Returns null when all 500 are done.
 */
export function resolveDailyProblem(
  dateKey: string,
  doneIds: readonly string[],
): DailyProblemEntry | null {
  let index = loadFrozenIndex(dateKey, 'integrale');
  if (index === null || index >= TOTAL_PROBLEMS) {
    index = findNextUndoneProblemIndex(doneIds);
    if (index < 0) return null;
    saveFrozenIndex(dateKey, 'integrale', index);
  }
  return { problem: getBankProblem(index), index, total: TOTAL_PROBLEMS };
}

/** Today's puzzle: frozen for the date, otherwise the first not completed yet. */
export function resolveDailyPuzzle(
  dateKey: string,
  doneIds: readonly string[],
): DailyPuzzleEntry | null {
  let index = loadFrozenIndex(dateKey, 'enigme');
  if (index === null || index >= TOTAL_PUZZLES) {
    index = findNextUndonePuzzleIndex(doneIds);
    if (index < 0) return null;
    saveFrozenIndex(dateKey, 'enigme', index);
  }
  return { puzzle: getBankPuzzle(index), index, total: TOTAL_PUZZLES };
}

/** Today's writing subject: frozen for the date, otherwise the first undone one. */
export function resolveDailySubject(
  dateKey: string,
  doneIds: readonly string[],
): DailySubjectEntry | null {
  let index = loadFrozenIndex(dateKey, 'plume');
  if (index === null || getWritingSubject(index) === null) {
    index = findNextUndoneSubjectIndex(doneIds);
    if (index < 0) return null;
    saveFrozenIndex(dateKey, 'plume', index);
  }
  const subject = getWritingSubject(index);
  if (subject === null) return null;
  return { subject, index, total: TOTAL_WRITING_SUBJECTS };
}

/** Writing subject for a known index (used when today's goal credited it). */
export function subjectEntryAt(index: number): DailySubjectEntry | null {
  const subject = getWritingSubject(index);
  if (subject === null) return null;
  return { subject, index, total: TOTAL_WRITING_SUBJECTS };
}
