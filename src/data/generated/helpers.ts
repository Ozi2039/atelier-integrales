import type { Problem } from '../problems';

export interface GeneratedFamily {
  slug: string;
  quota: number;
  params: ReadonlyArray<readonly number[]>;
  build: (params: readonly number[], localIndex: number) => Problem;
}

export function buildGeneratedProblem(
  slug: string,
  localIndex: number,
  fields: Omit<Problem, 'id'>,
): Problem {
  return {
    id: `gen-${slug}-${String(localIndex + 1).padStart(4, '0')}`,
    ...fields,
  };
}

export function gcdInt(a: number, b: number): number {
  let x = Math.abs(a);
  let y = Math.abs(b);
  while (y !== 0) {
    [x, y] = [y, x % y];
  }
  return x;
}

function gcdBig(a: bigint, b: bigint): bigint {
  let x = a < 0n ? -a : a;
  let y = b < 0n ? -b : b;
  while (y !== 0n) {
    [x, y] = [y, x % y];
  }
  return x;
}

export function reduceFraction(num: bigint, den: bigint): [bigint, bigint] {
  if (den === 0n) throw new Error('Dénominateur nul');
  const safeDen = den < 0n ? -den : den;
  const safeNum = den < 0n ? -num : num;
  const g = gcdBig(safeNum, safeDen);
  return [safeNum / g, safeDen / g];
}

export function texFrac(num: bigint, den: bigint): string {
  return den === 1n ? num.toString() : String.raw`\frac{${num.toString()}}{${den.toString()}}`;
}

const FACTORIALS: bigint[] = (() => {
  const values = [1n];
  for (let i = 1; i <= 120; i += 1) {
    values.push(values[i - 1] * BigInt(i));
  }
  return values;
})();

export function fact(n: number): bigint {
  return FACTORIALS[n];
}

export function doubleFact(n: number): bigint {
  if (n <= 1) return 1n;
  let result = 1n;
  for (let i = n; i >= 2; i -= 2) {
    result *= BigInt(i);
  }
  return result;
}

export function bigPow(base: number, exponent: number): bigint {
  let result = 1n;
  let current = BigInt(base);
  let power = exponent;
  while (power > 0) {
    if (power % 2 === 1) result *= current;
    current *= current;
    power = Math.floor(power / 2);
  }
  return result;
}

export function xPower(exp: number): string {
  return exp === 1 ? 'x' : String.raw`x^{${exp}}`;
}

export function trigPower(name: 'sin' | 'cos', exp: number): string {
  return exp === 1 ? `\\${name} x` : `\\${name}^{${exp}}x`;
}

export function halfTex(exp: number): string {
  const top = exp + 1;
  return top % 2 === 0 ? String(top / 2) : String.raw`\frac{${top}}{2}`;
}

export function approxText(value: number | null): string | null {
  if (value === null || !Number.isFinite(value)) return null;
  const abs = Math.abs(value);
  if (abs < 1e-4 || abs >= 1e7) return null;
  return value.toPrecision(5);
}

export function addApprox(forms: Set<string>, value: number | null): void {
  const text = approxText(value);
  if (text) forms.add(text);
}

function ratioAsNumber(num: bigint, den: bigint): number | null {
  const n = Number(num);
  const d = Number(den);
  if (!Number.isFinite(n) || !Number.isFinite(d) || d === 0) return null;
  return n / d;
}

export function rationalAnswer(
  numerator: bigint,
  denominator: bigint,
): { finalAnswer: string; forbiddenForms: string[] } {
  const [p, q] = reduceFraction(numerator, denominator);
  const finalAnswer = texFrac(p, q);
  const forms = new Set<string>([finalAnswer]);
  if (q !== 1n) forms.add(`${p}/${q}`);
  addApprox(forms, ratioAsNumber(p, q));
  return { finalAnswer, forbiddenForms: [...forms] };
}

export function piRationalAnswer(
  coeffNumerator: bigint,
  coeffDenominator: bigint,
): { finalAnswer: string; forbiddenForms: string[] } {
  const [a, b] = reduceFraction(coeffNumerator, coeffDenominator);
  let finalAnswer: string;

  if (b === 1n) {
    finalAnswer = a === 1n ? String.raw`\pi` : String.raw`${a}\pi`;
  } else if (a === 1n) {
    finalAnswer = String.raw`\frac{\pi}{${b}}`;
  } else {
    finalAnswer = String.raw`\frac{${a}\pi}{${b}}`;
  }

  const forms = new Set<string>([finalAnswer]);
  if (b === 1n) {
    forms.add(`${a === 1n ? '' : a.toString()}π`);
  } else if (a === 1n) {
    forms.add(String.raw`\frac{1}{${b}}\pi`);
    forms.add(String.raw`\frac{1}{${b}}π`);
    forms.add(String.raw`(1/${b})\pi`);
    forms.add(String.raw`(1/${b})π`);
    forms.add(String.raw`\pi/${b}`);
    forms.add(String.raw`π/${b}`);
  } else {
    forms.add(String.raw`\frac{${a}}{${b}}\pi`);
    forms.add(String.raw`\frac{${a}}{${b}}π`);
    forms.add(String.raw`(${a}/${b})\pi`);
    forms.add(String.raw`${a}\pi/${b}`);
    forms.add(String.raw`${a}π/${b}`);
  }
  addApprox(forms, ratioAsNumber(a, b) === null ? null : Math.PI * (ratioAsNumber(a, b) as number));
  return { finalAnswer, forbiddenForms: [...forms] };
}

export function sqrtPiAnswer(
  coeffNumerator: bigint,
  coeffDenominator: bigint,
): { finalAnswer: string; forbiddenForms: string[] } {
  const [a, b] = reduceFraction(coeffNumerator, coeffDenominator);
  let finalAnswer: string;

  if (b === 1n) {
    finalAnswer = a === 1n ? String.raw`\sqrt{\pi}` : String.raw`${a}\sqrt{\pi}`;
  } else if (a === 1n) {
    finalAnswer = String.raw`\frac{\sqrt{\pi}}{${b}}`;
  } else {
    finalAnswer = String.raw`\frac{${a}\sqrt{\pi}}{${b}}`;
  }

  const forms = new Set<string>([finalAnswer]);
  if (b === 1n) {
    forms.add(`${a === 1n ? '' : a.toString()}√π`);
  } else if (a === 1n) {
    forms.add(String.raw`\frac{1}{${b}}\sqrt{\pi}`);
    forms.add(String.raw`(1/${b})\sqrt{\pi}`);
    forms.add(String.raw`\sqrt{\pi}/${b}`);
    forms.add(String.raw`√π/${b}`);
  } else {
    forms.add(String.raw`\frac{${a}}{${b}}\sqrt{\pi}`);
    forms.add(String.raw`(${a}/${b})\sqrt{\pi}`);
    forms.add(String.raw`${a}\sqrt{\pi}/${b}`);
    forms.add(String.raw`${a}√π/${b}`);
  }
  const ratio = ratioAsNumber(a, b);
  addApprox(forms, ratio === null ? null : Math.sqrt(Math.PI) * ratio);
  return { finalAnswer, forbiddenForms: [...forms] };
}

export function isPerfectSquare(n: number): boolean {
  const root = Math.round(Math.sqrt(n));
  return root * root === n;
}

export function squareFreeParts(n: number): { square: number; radicand: number } {
  let square = 1;
  let radicand = n;
  for (let prime = 2; prime * prime <= radicand; prime += 1) {
    while (radicand % (prime * prime) === 0) {
      radicand /= prime * prime;
      square *= prime;
    }
  }
  return { square, radicand };
}

export function piOverRadicalAnswer(
  coeffNumerator: number,
  rootFactor: number,
  radicand: number,
  approxValue: number,
): { finalAnswer: string; forbiddenForms: string[] } {
  const [a, b] = reduceFraction(BigInt(coeffNumerator), BigInt(rootFactor));
  const numeratorTex = a === 1n ? String.raw`\pi` : String.raw`${a}\pi`;
  const denominatorTex =
    b === 1n ? String.raw`\sqrt{${radicand}}` : String.raw`${b}\sqrt{${radicand}}`;
  const finalAnswer = String.raw`\frac{${numeratorTex}}{${denominatorTex}}`;

  const forms = new Set<string>([finalAnswer]);
  const plainCoeff = a === 1n ? '' : a.toString();
  if (b === 1n) {
    forms.add(`${plainCoeff}π/√${radicand}`);
    forms.add(`${plainCoeff}π/\\sqrt{${radicand}}`);
  } else {
    forms.add(`${plainCoeff}π/(${b}√${radicand})`);
    forms.add(`${plainCoeff}π/${b}√${radicand}`);
    forms.add(String.raw`(${a}/${b})\pi/\sqrt{${radicand}}`);
  }

  // Rationalised equivalent: (a / (b * radicand)) * pi * sqrt(radicand).
  const [radNum, radDen] = reduceFraction(a, b * BigInt(radicand));
  const radTex =
    radNum === 1n
      ? String.raw`\pi\sqrt{${radicand}}`
      : String.raw`${radNum}\pi\sqrt{${radicand}}`;
  forms.add(radDen === 1n ? radTex : String.raw`\frac{${radTex}}{${radDen}}`);
  addApprox(forms, approxValue);
  return { finalAnswer, forbiddenForms: [...forms] };
}

export function arctanAnswer(
  y: number,
  x: number,
): { finalAnswer: string; forbiddenForms: string[] } {
  const g = gcdInt(y, x);
  const p = y / g;
  const q = x / g;
  const arg = q === 1 ? String(p) : String.raw`\frac{${p}}{${q}}`;
  const finalAnswer = String.raw`\arctan\left(${arg}\right)`;
  const forms = new Set<string>([finalAnswer]);
  forms.add(q === 1 ? String.raw`\arctan(${p})` : String.raw`\arctan(${p}/${q})`);
  forms.add(String.raw`\tan^{-1}\left(${arg}\right)`);
  forms.add(String.raw`\tan^{-1}(${p}/${q})`);
  forms.add(q === 1 ? `arctan(${p})` : `arctan(${p}/${q})`);

  const complementArg = p === 1 ? String(q) : String.raw`\frac{${q}}{${p}}`;
  forms.add(String.raw`\frac{\pi}{2}-\arctan\left(${complementArg}\right)`);
  forms.add(String.raw`\frac{\pi}{2}-\arctan(${q}/${p})`);
  addApprox(forms, Math.atan(y / x));
  return { finalAnswer, forbiddenForms: [...forms] };
}
