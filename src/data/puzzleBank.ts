import { CURATED_PUZZLES, type MathPuzzle } from './puzzles';
import { GENERATED_PUZZLE_COUNT, getGeneratedPuzzle } from './generatedPuzzles';

export { CURATED_PUZZLES } from './puzzles';
export type { MathPuzzle, PuzzleDifficulty } from './puzzles';

export const CURATED_PUZZLE_COUNT = CURATED_PUZZLES.length;

/** Curated classics followed by the generated puzzles. */
export const TOTAL_PUZZLES = CURATED_PUZZLE_COUNT + GENERATED_PUZZLE_COUNT;

export function getBankPuzzle(index: number): MathPuzzle {
  if (!Number.isInteger(index) || index < 0 || index >= TOTAL_PUZZLES) {
    throw new RangeError(`Énigme introuvable à l’index ${index}`);
  }
  return index < CURATED_PUZZLE_COUNT
    ? CURATED_PUZZLES[index]
    : getGeneratedPuzzle(index - CURATED_PUZZLE_COUNT);
}
