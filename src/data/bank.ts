import { PROBLEMS as CURATED_PROBLEMS, type Problem } from './problems';
import { GENERATED_COUNT, getGeneratedProblem } from './generated';

export const CURATED_COUNT = CURATED_PROBLEMS.length;

/** 22 curated integrals followed by 10,000 generated ones. */
export const TOTAL_PROBLEMS = CURATED_COUNT + GENERATED_COUNT;

export function getBankProblem(index: number): Problem {
  if (!Number.isInteger(index) || index < 0 || index >= TOTAL_PROBLEMS) {
    throw new RangeError(`Intégrale introuvable à l’index ${index}`);
  }
  return index < CURATED_COUNT
    ? CURATED_PROBLEMS[index]
    : getGeneratedProblem(index - CURATED_COUNT);
}
