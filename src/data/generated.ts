import type { Problem } from './problems';
import type { GeneratedFamily } from './generated/helpers';
import {
  betaInfinityFamily,
  betaPowerFamily,
  betaSegmentFamily,
  betaTrigFamily,
} from './generated/beta';
import { gaussianFamily, laplaceFamily } from './generated/gamma';
import { trigHalfPeriodFamily, trigSquaredFamily } from './generated/trig';
import { fourierCosFamily, fourierSinFamily } from './generated/fourier';
import {
  expCosFamily,
  expSinFamily,
  expSinOverXFamily,
} from './generated/exponential';

const FAMILIES: GeneratedFamily[] = [
  betaTrigFamily,
  betaSegmentFamily,
  betaPowerFamily,
  betaInfinityFamily,
  laplaceFamily,
  gaussianFamily,
  trigHalfPeriodFamily,
  trigSquaredFamily,
  fourierCosFamily,
  fourierSinFamily,
  expCosFamily,
  expSinFamily,
  expSinOverXFamily,
];

interface CatalogEntry {
  family: GeneratedFamily;
  params: readonly number[];
  /** Index of the case in the full family list, used to keep stable ids. */
  localIndex: number;
}

/**
 * Picks `count` indices spread evenly across `length` entries, keeping the
 * first and the last. This keeps the reduced bank varied across each family
 * instead of taking only the first cases.
 */
export function pickEvenlyIndices(length: number, count: number): number[] {
  if (count <= 0) return [];
  if (count >= length) return Array.from({ length }, (_, index) => index);
  if (count === 1) return [Math.floor((length - 1) / 2)];
  const indices: number[] = [];
  for (let step = 0; step < count; step += 1) {
    indices.push(Math.round((step * (length - 1)) / (count - 1)));
  }
  return indices;
}

const CATALOG: CatalogEntry[] = [];
for (const family of FAMILIES) {
  const indices = pickEvenlyIndices(family.params.length, family.quota);
  if (indices.length !== family.quota) {
    throw new Error(
      `Famille ${family.slug} : ${indices.length} cas disponibles pour un quota de ${family.quota}.`,
    );
  }
  for (const localIndex of indices) {
    CATALOG.push({ family, params: family.params[localIndex], localIndex });
  }
}

/** Number of generated integrals appended after the 22 curated ones. */
export const GENERATED_COUNT = CATALOG.length;

/** Stable id of a generated integral, without building its full dossier. */
export function getGeneratedProblemId(index: number): string {
  const entry = CATALOG[index];
  if (!entry) {
    throw new RangeError(`Intégrale générée introuvable : ${index}`);
  }
  return `gen-${entry.family.slug}-${String(entry.localIndex + 1).padStart(4, '0')}`;
}

/**
 * Builds one generated problem from compact parameters. Only the problem of
 * the day is built, so the full solution texts never sit in memory or in the
 * JavaScript bundle.
 */
export function getGeneratedProblem(index: number): Problem {
  const entry = CATALOG[index];
  if (!entry) {
    throw new RangeError(`Intégrale générée introuvable : ${index}`);
  }
  return entry.family.build(entry.params, entry.localIndex);
}
