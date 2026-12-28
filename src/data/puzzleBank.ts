import { CURATED_PUZZLES, type MathPuzzle } from './puzzles';
import {
  GENERATED_PUZZLE_COUNT,
  getGeneratedPuzzle,
  getGeneratedPuzzleId,
} from './generatedPuzzles';

export { CURATED_PUZZLES } from './puzzles';
export type { MathPuzzle, PuzzleDifficulty } from './puzzles';

export const CURATED_PUZZLE_COUNT = CURATED_PUZZLES.length;

/** 23 curated classics followed by 477 generated puzzles: 500 in total. */
export const TOTAL_PUZZLES = CURATED_PUZZLE_COUNT + GENERATED_PUZZLE_COUNT;

export function getBankPuzzle(index: number): MathPuzzle {
  if (!Number.isInteger(index) || index < 0 || index >= TOTAL_PUZZLES) {
    throw new RangeError(`Énigme introuvable à l’index ${index}`);
  }
  return index < CURATED_PUZZLE_COUNT
    ? CURATED_PUZZLES[index]
    : getGeneratedPuzzle(index - CURATED_PUZZLE_COUNT);
}

/** Stable id of the puzzle at `index`, without building its full dossier. */
export function getPuzzleIdAt(index: number): string {
  if (!Number.isInteger(index) || index < 0 || index >= TOTAL_PUZZLES) {
    throw new RangeError(`Énigme introuvable à l’index ${index}`);
  }
  return index < CURATED_PUZZLE_COUNT
    ? CURATED_PUZZLES[index].id
    : getGeneratedPuzzleId(index - CURATED_PUZZLE_COUNT);
}

/** First puzzle, in bank order, that the user has not completed yet. */
export function findNextUndonePuzzleIndex(doneIds: readonly string[]): number {
  const done = new Set(doneIds);
  for (let index = 0; index < TOTAL_PUZZLES; index += 1) {
    if (!done.has(getPuzzleIdAt(index))) return index;
  }
  return -1;
}
