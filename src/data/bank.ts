import { PROBLEMS as CURATED_PROBLEMS, type Problem } from './problems';
import { GENERATED_COUNT, getGeneratedProblem, getGeneratedProblemId } from './generated';

export const CURATED_COUNT = CURATED_PROBLEMS.length;

/** 22 curated integrals followed by 478 generated ones: 500 in total. */
export const TOTAL_PROBLEMS = CURATED_COUNT + GENERATED_COUNT;

export function getBankProblem(index: number): Problem {
  if (!Number.isInteger(index) || index < 0 || index >= TOTAL_PROBLEMS) {
    throw new RangeError(`Intégrale introuvable à l’index ${index}`);
  }
  return index < CURATED_COUNT
    ? CURATED_PROBLEMS[index]
    : getGeneratedProblem(index - CURATED_COUNT);
}

/** Stable id of the integral at `index`, without building its full dossier. */
export function getProblemIdAt(index: number): string {
  if (!Number.isInteger(index) || index < 0 || index >= TOTAL_PROBLEMS) {
    throw new RangeError(`Intégrale introuvable à l’index ${index}`);
  }
  return index < CURATED_COUNT
    ? CURATED_PROBLEMS[index].id
    : getGeneratedProblemId(index - CURATED_COUNT);
}

/** First integral, in bank order, that the user has not completed yet. */
export function findNextUndoneProblemIndex(doneIds: readonly string[]): number {
  const done = new Set(doneIds);
  for (let index = 0; index < TOTAL_PROBLEMS; index += 1) {
    if (!done.has(getProblemIdAt(index))) return index;
  }
  return -1;
}
