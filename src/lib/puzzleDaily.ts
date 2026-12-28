import type { MathPuzzle } from '../data/puzzles';
import { TOTAL_PUZZLES, getBankPuzzle } from '../data/puzzleBank';
import { CYCLE_ANCHOR } from './daily';

const DAY_MS = 86_400_000;

export interface DailyPuzzle {
  puzzle: MathPuzzle;
  index: number;
  total: number;
}

function positiveMod(value: number, modulus: number): number {
  return ((value % modulus) + modulus) % modulus;
}

function calendarDayNumber(date: Date): number {
  return Math.floor(
    Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / DAY_MS,
  );
}

/** Daily puzzle index, like the integral: one new puzzle per local calendar day. */
export function getPuzzleCycleIndex(date: Date, total: number = TOTAL_PUZZLES): number {
  if (total <= 0) return 0;
  const anchorDay = Math.floor(
    Date.UTC(CYCLE_ANCHOR.year, CYCLE_ANCHOR.month - 1, CYCLE_ANCHOR.day) / DAY_MS,
  );
  return positiveMod(calendarDayNumber(date) - anchorDay, total);
}

export function getDailyPuzzle(date: Date): DailyPuzzle {
  const index = getPuzzleCycleIndex(date);
  return { puzzle: getBankPuzzle(index), index, total: TOTAL_PUZZLES };
}
