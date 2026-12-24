import type { Problem } from '../data/problems';

/**
 * Second line of defence behind the tutor instructions. The model is told never
 * to reveal the final value; this screen catches the canonical exact forms and
 * decimal approximations before a reply is shown or saved.
 *
 * Both the text and each forbidden form are reduced to the same compact shape
 * (lowercase, no spaces, no \left/\right, \dfrac normalised to \frac, decimal
 * commas turned into dots), so "$\\dfrac{\\pi}{4}$" and "0,785" are caught.
 */
export function normalizeForGuard(text: string): string {
  return text
    .toLowerCase()
    .replace(/\\(?:left|right|displaystyle|textstyle)\b/g, '')
    .replace(/\\(?:dfrac|tfrac)\b/g, '\\frac')
    .replace(/\\(?:,|;|!|quad|qquad)\b/g, '')
    .replace(/\\[ ]/g, '')
    .replace(/\\(?:cdot|times)\b/g, '*')
    .replace(/[−–—]/g, '-')
    .replace(/(\d),(\d)/g, '$1.$2')
    .replace(/\s+/g, '');
}

export interface LeakVerdict {
  leak: boolean;
  matched?: string;
}

export function checkLeak(text: string, problem: Problem): LeakVerdict {
  const compact = normalizeForGuard(text);

  for (const form of problem.forbiddenForms) {
    const needle = normalizeForGuard(form);
    if (needle.length > 0 && compact.includes(needle)) {
      return { leak: true, matched: form };
    }
  }

  for (const pattern of problem.leakPatterns ?? []) {
    if (pattern.test(compact)) {
      return { leak: true, matched: String(pattern) };
    }
  }

  return { leak: false };
}

export function isLeak(text: string, problem: Problem): boolean {
  return checkLeak(text, problem).leak;
}
