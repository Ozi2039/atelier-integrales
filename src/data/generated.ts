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
  localIndex: number;
}

const CATALOG: CatalogEntry[] = [];
for (const family of FAMILIES) {
  const selected = family.params.slice(0, family.quota);
  if (selected.length !== family.quota) {
    throw new Error(
      `Famille ${family.slug} : ${selected.length} cas disponibles pour un quota de ${family.quota}.`,
    );
  }
  selected.forEach((params, localIndex) => {
    CATALOG.push({ family, params, localIndex });
  });
}

/** Number of generated integrals appended after the 22 curated ones. */
export const GENERATED_COUNT = CATALOG.length;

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
