import type { MathPuzzle } from './puzzles';

export interface PuzzleFamily {
  slug: string;
  /** Number of cases kept from this family in the reduced bank. */
  quota: number;
  params: ReadonlyArray<readonly number[]>;
  build: (params: readonly number[], localIndex: number) => MathPuzzle;
}

function generated(
  slug: string,
  localIndex: number,
  fields: Omit<MathPuzzle, 'id'>,
): MathPuzzle {
  return {
    id: `gen-enigme-${slug}-${String(localIndex + 1).padStart(4, '0')}`,
    ...fields,
  };
}

/* ---------- Small math helpers ---------- */

function gcdInt(a: number, b: number): number {
  let x = Math.abs(a);
  let y = Math.abs(b);
  while (y !== 0) {
    [x, y] = [y, x % y];
  }
  return x;
}

/** Reduced exact fraction in LaTeX (or an integer when the denominator is 1). */
function fractionLatex(numerator: number, denominator: number): string {
  const g = gcdInt(numerator, denominator) || 1;
  const p = numerator / g;
  const q = denominator / g;
  if (q === 1) return String(p);
  if (p < 0) return `-\\frac{${-p}}{${q}}`;
  return `\\frac{${p}}{${q}}`;
}

function modPow(base: number, exponent: number, modulus: number): number {
  let result = 1 % modulus;
  let factor = ((base % modulus) + modulus) % modulus;
  let power = exponent;
  while (power > 0) {
    if (power % 2 === 1) result = (result * factor) % modulus;
    factor = (factor * factor) % modulus;
    power = Math.floor(power / 2);
  }
  return result;
}

function multiplicativeOrder(base: number, modulus: number): number {
  let value = base % modulus;
  let order = 1;
  while (value !== 1 && order <= modulus) {
    value = (value * base) % modulus;
    order += 1;
  }
  return order;
}

function binomial(n: number, k: number): number {
  if (k < 0 || k > n) return 0;
  let result = 1;
  for (let i = 1; i <= Math.min(k, n - k); i += 1) {
    result = (result * (n - i + 1)) / i;
  }
  return Math.round(result);
}

function vpFactorial(n: number, p: number): number {
  let total = 0;
  let power = p;
  while (power <= n) {
    total += Math.floor(n / power);
    power *= p;
  }
  return total;
}

function derangements(n: number): number {
  if (n === 0) return 1;
  if (n === 1) return 0;
  let dPrev = 0; // D_1
  let dCurr = 1; // D_2
  for (let k = 3; k <= n; k += 1) {
    const next = (k - 1) * (dCurr + dPrev);
    dPrev = dCurr;
    dCurr = next;
  }
  return dCurr;
}

function modInverse(a: number, m: number): number {
  let t = 0;
  let newT = 1;
  let r = m;
  let newR = a % m;
  while (newR !== 0) {
    const q = Math.floor(r / newR);
    [t, newT] = [newT, t - q * newT];
    [r, newR] = [newR, r - q * newR];
  }
  return ((t % m) + m) % m;
}

function latticePoints(radius: number): number {
  let count = 0;
  for (let x = -radius; x <= radius; x += 1) {
    for (let y = -radius; y <= radius; y += 1) {
      if (x * x + y * y <= radius * radius) count += 1;
    }
  }
  return count;
}

/** Renders integer polynomial terms such as "3x^2 - 2x + 1". */
function polyText(terms: ReadonlyArray<readonly [number, string]>): string {
  let out = '';
  for (const [coef, body] of terms) {
    if (coef === 0) continue;
    const abs = Math.abs(coef);
    const sign = coef < 0 ? ' - ' : out ? ' + ' : '';
    const num = body && abs === 1 ? '' : String(abs);
    out += `${sign}${num}${body}`;
  }
  return out || '0';
}

function countPositiveSolutions(a: number, b: number, n: number): number {
  let count = 0;
  for (let x = 1; a * x < n; x += 1) {
    const rest = n - a * x;
    if (rest > 0 && rest % b === 0) count += 1;
  }
  return count;
}

function firstPositiveX(a: number, b: number, n: number): number {
  for (let x = 1; x <= b; x += 1) {
    const rest = n - a * x;
    if (rest > 0 && rest % b === 0) return x;
  }
  return 1;
}

/* ---------- 1. Reste d'une grande puissance ---------- */

const moduloParams: number[][] = [];
for (const m of [7, 9, 11, 13, 17, 19]) {
  for (const a of [2, 3, 4, 5, 7, 8]) {
    if (gcdInt(a, m) !== 1) continue;
    for (const n of [100, 2026]) moduloParams.push([a, n, m]);
  }
}

const moduloFamily: PuzzleFamily = {
  slug: 'modulo-puissance',
  quota: 28,
  params: moduloParams,
  build: ([a, n, m], localIndex) => {
    const remainder = modPow(a, n, m);
    const order = multiplicativeOrder(a, m);
    const reduced = n % order;
    return generated('modulo-puissance', localIndex, {
      title: 'Le reste de la grande puissance',
      theme: 'Arithmétique',
      difficulty: 2,
      statement: `Quel est le reste de la division euclidienne de $${a}^{${n}}$ par $${m}$ ?`,
      hints: [
        `Les puissances de $${a}$ modulo $${m}$ forment un cycle : calcule-les jusqu’à retomber sur $1$.`,
        `Cherche le plus petit entier $T \\ge 1$ tel que $${a}^T \\equiv 1 \\pmod{${m}}$.`,
        `Écris $${n} = qT + r$ avec $0 \\le r < T$. Alors $${a}^{${n}} \\equiv ${a}^r \\pmod{${m}}$.`,
      ],
      answer: String(remainder),
      answerNote: `Donne un entier entre 0 et ${m - 1}.`,
      explanation: `L’ordre de $${a}$ modulo $${m}$ est $T = ${order}$ : $${a}^{${order}} \\equiv 1 \\pmod{${m}}$. Comme $${n} = ${Math.floor(n / order)} \\times ${order} + ${reduced}$, on a $${a}^{${n}} \\equiv ${a}^{${reduced}} \\equiv ${remainder} \\pmod{${m}}$.`,
    });
  },
};

/* ---------- 2. Équation diophantienne ---------- */

const diophantienneParams: number[][] = [];
for (const [a, b] of [
  [2, 3],
  [2, 5],
  [3, 4],
  [3, 5],
  [3, 7],
  [4, 5],
  [2, 7],
  [5, 6],
]) {
  for (const n of [47, 60, 75, 84, 96, 105, 120, 135, 150, 168]) {
    if (countPositiveSolutions(a, b, n) >= 2) diophantienneParams.push([a, b, n]);
  }
}

const diophantienneFamily: PuzzleFamily = {
  slug: 'diophantienne',
  quota: 27,
  params: diophantienneParams,
  build: ([a, b, n], localIndex) => {
    const answer = countPositiveSolutions(a, b, n);
    const x0 = firstPositiveX(a, b, n);
    const y0 = (n - a * x0) / b;
    const kMax = Math.floor((y0 - 1) / a);
    return generated('diophantienne', localIndex, {
      title: 'L’équation diophantienne',
      theme: 'Arithmétique',
      difficulty: 3,
      statement: `Combien de couples $(x, y)$ d’entiers strictement positifs vérifient l’équation $${a}x + ${b}y = ${n}$ ?`,
      hints: [
        `Comme $${a}$ et $${b}$ sont premiers entre eux, la congruence $${a}x \\equiv ${n} \\pmod{${b}}$ détermine $x$ modulo $${b}$.`,
        `Trouve une première solution positive $(x_0, y_0)$. Toutes les solutions s’écrivent alors $x = x_0 + ${b}k$ et $y = y_0 - ${a}k$.`,
        `Compte les entiers $k \\ge 0$ pour lesquels $y_0 - ${a}k$ reste strictement positif.`,
      ],
      answer: String(answer),
      answerNote: 'Donne un nombre entier.',
      explanation: `En résolvant $${a}x \\equiv ${n} \\pmod{${b}}$, on trouve $x \\equiv ${x0} \\pmod{${b}}$, d’où la première solution positive $(x_0, y_0) = (${x0}, ${y0})$. Les solutions positives s’écrivent $x = ${x0} + ${b}k$ et $y = ${y0} - ${a}k$. La condition $y > 0$ donne $0 \\le k \\le ${kMax}$, soit ${answer} couples.`,
    });
  },
};

/* ---------- 3. Racines et inverses (relations de Viète) ---------- */

const vieteParams: number[][] = [];
for (let a = 1; a <= 7; a += 1) {
  for (let b = a; b <= 7; b += 1) {
    for (let c = b; c <= 7; c += 1) {
      vieteParams.push([a, b, c]);
    }
  }
}

const vieteFamily: PuzzleFamily = {
  slug: 'viete',
  quota: 28,
  params: vieteParams,
  build: ([a, b, c], localIndex) => {
    const sum = a + b + c;
    const pairSum = a * b + a * c + b * c;
    const product = a * b * c;
    const polynomial = polyText([
      [1, 'x^3'],
      [-sum, 'x^2'],
      [pairSum, 'x'],
      [-product, ''],
    ]);
    const answer = fractionLatex(pairSum, product);
    return generated('viete', localIndex, {
      title: 'Les racines et leurs inverses',
      theme: 'Algèbre',
      difficulty: 2,
      statement: `Les trois racines du polynôme $P(x) = ${polynomial}$ sont $r_1$, $r_2$ et $r_3$. Quelle est la valeur exacte de $\\frac{1}{r_1} + \\frac{1}{r_2} + \\frac{1}{r_3}$ ?`,
      hints: [
        'Développe $(x - r_1)(x - r_2)(x - r_3)$ et compare les coefficients avec ceux de $P(x)$.',
        'Tu lis ainsi $r_1 + r_2 + r_3$, $r_1r_2 + r_1r_3 + r_2r_3$ et $r_1r_2r_3$ dans les coefficients de $P$.',
        'Mets les trois inverses au même dénominateur : $\\frac{1}{r_1} + \\frac{1}{r_2} + \\frac{1}{r_3} = \\frac{r_1r_2 + r_1r_3 + r_2r_3}{r_1r_2r_3}$.',
      ],
      answer,
      answerNote: 'Donne la valeur exacte (fraction ou entier).',
      explanation: `Par les relations de Viète, $r_1 + r_2 + r_3 = ${sum}$, $r_1r_2 + r_1r_3 + r_2r_3 = ${pairSum}$ et $r_1r_2r_3 = ${product}$. Donc $\\frac{1}{r_1} + \\frac{1}{r_2} + \\frac{1}{r_3} = \\frac{${pairSum}}{${product}} = ${answer}$ (les racines sont ${a}, ${b} et ${c}).`,
    });
  },
};

/* ---------- 4. Équation exponentielle ---------- */

const expLogParams: number[][] = [];
for (const base of [2, 3, 5]) {
  for (let p = 0; p <= 5; p += 1) {
    for (let q = p + 1; q <= 6; q += 1) {
      expLogParams.push([base, p, q]);
    }
  }
}

const expLogFamily: PuzzleFamily = {
  slug: 'equation-exponentielle',
  quota: 28,
  params: expLogParams,
  build: ([base, p, q], localIndex) => {
    const root1 = base ** p;
    const root2 = base ** q;
    const sum = root1 + root2;
    const product = root1 * root2;
    return generated('equation-exponentielle', localIndex, {
      title: 'L’équation exponentielle',
      theme: 'Analyse',
      difficulty: 2,
      statement: `Quelle est la somme des solutions réelles de l’équation $${base * base}^x - ${sum} \\cdot ${base}^x + ${product} = 0$ ?`,
      hints: [
        `Pose $X = ${base}^x$. L’équation devient une équation du second degré en $X$.`,
        `Le trinôme $X^2 - ${sum}X + ${product}$ se factorise avec les racines $X = ${root1}$ et $X = ${root2}$.`,
        `Reviens à $x$ en résolvant $${base}^x = ${root1}$ puis $${base}^x = ${root2}$, et additionne les deux valeurs trouvées.`,
      ],
      answer: String(p + q),
      answerNote: 'Donne un nombre entier.',
      explanation: `Avec $X = ${base}^x$, on obtient $X^2 - ${sum}X + ${product} = (X - ${root1})(X - ${root2}) = 0$. Donc $${base}^x = ${root1} = ${base}^{${p}}$ ou $${base}^x = ${root2} = ${base}^{${q}}$, d’où $x = ${p}$ ou $x = ${q}$. Leur somme vaut $${p} + ${q} = ${p + q}$.`,
    });
  },
};

/* ---------- 5. Intégrale d'un polynôme ---------- */

const integraleParams: number[][] = [];
for (const a of [1, 2, 3]) {
  for (const p of [1, 2, 3, 4]) {
    for (const q of [0, 1, 2, -1, -2]) {
      for (const r of [0, 1, -1, 2, -2]) {
        const numerator = 2 * p * a ** 3 + 3 * q * a ** 2 + 6 * r * a;
        if (numerator > 0) integraleParams.push([a, p, q, r]);
      }
    }
  }
}

const integraleFamily: PuzzleFamily = {
  slug: 'integrale-polynome',
  quota: 28,
  params: integraleParams,
  build: ([a, p, q, r], localIndex) => {
    const numerator = 2 * p * a ** 3 + 3 * q * a ** 2 + 6 * r * a;
    const answer = fractionLatex(numerator, 6);
    const integrand = polyText([
      [p, 'x^2'],
      [q, 'x'],
      [r, ''],
    ]);
    const primParts = [`\\frac{${p}}{3}x^3`];
    if (q !== 0) primParts.push(`${q < 0 ? '-' : '+'} \\frac{${Math.abs(q)}}{2}x^2`);
    if (r !== 0) primParts.push(`${r < 0 ? '-' : '+'} ${Math.abs(r)}x`);
    const primitive = primParts.join(' ');
    return generated('integrale-polynome', localIndex, {
      title: 'L’intégrale du jour',
      theme: 'Analyse',
      difficulty: 2,
      statement: `Calcule la valeur exacte de l’intégrale $\\displaystyle\\int_0^{${a}} \\left(${integrand}\\right)\\,dx$.`,
      hints: [
        'Une primitive de $x^2$ est $\\frac{x^3}{3}$, une primitive de $x$ est $\\frac{x^2}{2}$ et une primitive de $1$ est $x$.',
        'Écris une primitive $F(x)$ du polynôme sous le signe intégral, terme par terme.',
        `L’intégrale vaut $F(${a}) - F(0)$. Ici $F(0) = 0$ : calcule $F(${a})$ et simplifie la fraction.`,
      ],
      answer,
      answerNote: 'Donne la valeur exacte (fraction ou entier).',
      explanation: `Une primitive est $F(x) = ${primitive}$. Donc $\\displaystyle\\int_0^{${a}} \\left(${integrand}\\right)\\,dx = F(${a}) - F(0) = ${answer}$.`,
    });
  },
};

/* ---------- 6. Probabilité conditionnelle ---------- */

const probaParams: number[][] = [];
for (const k of [4, 6, 8, 10, 12]) probaParams.push([0, k]);
for (const n of [3, 4, 5]) {
  for (let k = 1; k < n; k += 1) probaParams.push([1, n, k]);
}
for (const r of [3, 4, 5, 6, 7]) {
  for (const b of [2, 3, 4, 5, 6]) probaParams.push([2, r, b]);
}
for (const s of [2, 3, 4]) probaParams.push([3, s]);

const probaFamily: PuzzleFamily = {
  slug: 'probabilite-conditionnelle',
  quota: 26,
  params: probaParams,
  build: (params, localIndex) => {
    const kind = params[0];
    if (kind === 0) {
      const target = params[1];
      let favorable = 0;
      let evenSum = 0;
      for (let die1 = 1; die1 <= 6; die1 += 1) {
        for (let die2 = 1; die2 <= 6; die2 += 1) {
          if ((die1 + die2) % 2 === 0) {
            evenSum += 1;
            if (die1 + die2 === target) favorable += 1;
          }
        }
      }
      return generated('probabilite-conditionnelle', localIndex, {
        title: 'La somme conditionnelle',
        theme: 'Probabilités',
        difficulty: 2,
        statement: `On lance deux dés équilibrés à six faces. Sachant que la somme obtenue est paire, quelle est la probabilité qu’elle soit égale à $${target}$ ?`,
        hints: [
          'Il y a $36$ résultats équiprobables. Combien donnent une somme paire ?',
          `Compte les couples $(a, b)$ de $\\{1, \\ldots, 6\\}^2$ dont la somme vaut $${target}$.`,
          `La probabilité conditionnelle est le nombre de cas favorables divisé par le nombre de cas où la somme est paire (${evenSum}).`,
        ],
        answer: fractionLatex(favorable, evenSum),
        answerNote: 'Donne la valeur exacte (fraction simplifiée ou non).',
        explanation: `Parmi les $36$ résultats, $${evenSum}$ donnent une somme paire. $${favorable}$ d’entre eux donnent une somme égale à $${target}$. La probabilité conditionnelle vaut donc $\\frac{${favorable}}{${evenSum}} = ${fractionLatex(favorable, evenSum)}$.`,
      });
    }
    if (kind === 1) {
      const children = params[1];
      const boys = params[2];
      const total = 2 ** children - 1;
      const favorable = binomial(children, boys);
      const boyWord = boys > 1 ? 'garçons' : 'garçon';
      return generated('probabilite-conditionnelle', localIndex, {
        title: 'La famille conditionnelle',
        theme: 'Probabilités',
        difficulty: 2,
        statement: `Un couple a ${children} enfants. Sachant qu’au moins un enfant est un garçon, quelle est la probabilité que la famille contienne exactement ${boys} ${boyWord} ?`,
        hints: [
          `Modélise chaque naissance par G ou F : il y a $2^{${children}}$ issues équiprobables.`,
          `« Au moins un garçon » exclut une seule issue : il reste $2^{${children}} - 1 = ${total}$ issues possibles.`,
          `Parmi ces issues, le nombre de familles avec exactement ${boys} ${boyWord} vaut $\\binom{${children}}{${boys}}$.`,
        ],
        answer: fractionLatex(favorable, total),
        answerNote: 'Donne la valeur exacte (fraction simplifiée ou non).',
        explanation: `Les issues « au moins un garçon » sont au nombre de $2^{${children}} - 1 = ${total}$. Celles qui contiennent exactement ${boys} ${boyWord} sont au nombre de $\\binom{${children}}{${boys}} = ${favorable}$. La probabilité vaut $\\frac{${favorable}}{${total}} = ${fractionLatex(favorable, total)}$.`,
      });
    }
    if (kind === 2) {
      const red = params[1];
      const blue = params[2];
      const favorable = red - 1;
      const total = red + blue - 1;
      return generated('probabilite-conditionnelle', localIndex, {
        title: 'L’urne conditionnelle',
        theme: 'Probabilités',
        difficulty: 2,
        statement: `Une urne contient ${red} boules rouges et ${blue} boules bleues. On tire deux boules au hasard, sans remise. Sachant que la première boule tirée est rouge, quelle est la probabilité que la seconde soit aussi rouge ?`,
        hints: [
          'Conditionner sur le premier tirage revient à retirer une boule rouge de l’urne.',
          `Il reste alors ${favorable} boules rouges sur ${total} boules en tout.`,
          'Calcule $\\frac{\\text{boules rouges restantes}}{\\text{boules restantes}}$ et simplifie la fraction.',
        ],
        answer: fractionLatex(favorable, total),
        answerNote: 'Donne la valeur exacte (fraction simplifiée ou non).',
        explanation: `Après le premier tirage rouge, l’urne contient ${favorable} boules rouges et ${blue} boules bleues, soit ${total} boules. La probabilité conditionnelle vaut $\\frac{${favorable}}{${total}} = ${fractionLatex(favorable, total)}$.`,
      });
    }
    const minFace = params[1];
    let favorable = 0;
    for (let face = minFace; face <= 6; face += 1) {
      if (face % 2 === 0) favorable += 1;
    }
    const total = 7 - minFace;
    return generated('probabilite-conditionnelle', localIndex, {
      title: 'Le dé conditionnel',
      theme: 'Probabilités',
      difficulty: 2,
      statement: `On lance un dé équilibré à six faces. Sachant que le résultat obtenu est supérieur ou égal à $${minFace}$, quelle est la probabilité que ce résultat soit pair ?`,
      hints: [
        `Il ne reste que les issues $${minFace}, \\ldots, 6$, toutes équiprobables.`,
        `Compte combien de ces ${total} issues sont paires.`,
        'Divise le nombre d’issues paires par le nombre d’issues restantes, puis simplifie.',
      ],
      answer: fractionLatex(favorable, total),
      answerNote: 'Donne la valeur exacte (fraction simplifiée ou non).',
      explanation: `Sachant que le résultat est supérieur ou égal à $${minFace}$, il y a ${total} issues équiprobables : $${minFace}, \\ldots, 6$. Parmi elles, ${favorable} sont paires. La probabilité vaut $\\frac{${favorable}}{${total}} = ${fractionLatex(favorable, total)}$.`,
    });
  },
};

/* ---------- 7. Chemins sur une grille ---------- */

const cheminsParams: number[][] = [];
for (let m = 1; m <= 8; m += 1) {
  for (let n = m; n <= 9; n += 1) cheminsParams.push([m, n]);
}

const cheminsFamily: PuzzleFamily = {
  slug: 'chemins-grille',
  quota: 26,
  params: cheminsParams,
  build: ([m, n], localIndex) => {
    const answer = binomial(m + n, m);
    return generated('chemins-grille', localIndex, {
      title: 'Les chemins sur la grille',
      theme: 'Combinatoire',
      difficulty: 2,
      statement: `Un robot part du point $(0 ; 0)$ et doit atteindre le point $(${m} ; ${n})$ en se déplaçant uniquement vers la droite ou vers le haut, une unité à la fois. Combien de chemins différents peut-il emprunter ?`,
      hints: [
        `Chaque chemin comporte exactement $${m + n}$ étapes : $${m}$ vers la droite et $${n}$ vers le haut.`,
        `Choisir un chemin revient à choisir les positions des $${m}$ étapes vers la droite parmi les $${m + n}$ étapes.`,
        `Calcule $\\binom{${m + n}}{${m}}$.`,
      ],
      answer: String(answer),
      answerNote: 'Donne un nombre entier.',
      explanation: `Un chemin est entièrement déterminé par la position des $${m}$ déplacements vers la droite parmi $${m + n}$ déplacements. Il y en a donc $\\binom{${m + n}}{${m}} = ${answer}$.`,
    });
  },
};

/* ---------- 8. Suite récurrente affine ---------- */

const recurrenceParams: number[][] = [];
for (const a of [2, 3]) {
  for (const b of [1, 2, 3, 4, 5, 6]) {
    for (const c of [0, 1, 2, 3]) {
      for (const rank of [6, 7, 8]) {
        recurrenceParams.push([a, b, c, rank]);
      }
    }
  }
}

const recurrenceFamily: PuzzleFamily = {
  slug: 'recurrence-affine',
  quota: 27,
  params: recurrenceParams,
  build: ([a, b, c, rank], localIndex) => {
    let value = c;
    for (let step = 0; step < rank; step += 1) value = a * value + b;
    const firstPart = a ** rank * c;
    const secondPart = (b * (a ** rank - 1)) / (a - 1);
    return generated('recurrence-affine', localIndex, {
      title: 'La suite récurrente',
      theme: 'Suites',
      difficulty: 2,
      statement: `Une suite est définie par $u_0 = ${c}$ et $u_{n+1} = ${a}u_n + ${b}$ pour tout entier $n \\ge 0$. Quelle est la valeur de $u_{${rank}}$ ?`,
      hints: [
        'Calcule les premiers termes et observe la forme de la suite.',
        `Cherche le point fixe $\\ell$ tel que $\\ell = ${a}\\ell + ${b}$, puis pose $v_n = u_n - \\ell$ : la suite $(v_n)$ est géométrique de raison $${a}$.`,
        `Déduis-en la formule $u_n = u_0 \\times ${a}^n + ${b} \\times \\frac{${a}^n - 1}{${a} - 1}$, puis applique-la avec $n = ${rank}$.`,
      ],
      answer: String(value),
      answerNote: 'Donne un nombre entier.',
      explanation: `Le point fixe est $\\ell = \\frac{${b}}{1 - ${a}}$. La suite $(u_n - \\ell)$ est géométrique de raison $${a}$, d’où $u_{${rank}} = ${a}^{${rank}} \\times ${c} + ${b} \\times \\frac{${a}^{${rank}} - 1}{${a} - 1} = ${firstPart} + ${secondPart} = ${value}$.`,
    });
  },
};

/* ---------- 9. Distance d'un point à une droite ---------- */

const distanceParams: number[][] = [];
const distancePoints: ReadonlyArray<readonly [number, number]> = [
  [0, 0],
  [1, 1],
  [-2, 3],
  [3, -1],
  [4, 2],
  [-3, -2],
];
for (const c of [-11, -8, -6, -4, -3, -2, -1, 1, 2, 3, 4, 5, 6, 7, 9, 10, 12, 13]) {
  for (const [x0, y0] of distancePoints) {
    if (Math.abs(3 * x0 + 4 * y0 + c) > 0) distanceParams.push([x0, y0, c]);
  }
}

const distanceFamily: PuzzleFamily = {
  slug: 'distance-droite',
  quota: 28,
  params: distanceParams,
  build: ([x0, y0, c], localIndex) => {
    const numerator = Math.abs(3 * x0 + 4 * y0 + c);
    const answer = fractionLatex(numerator, 5);
    const lineSign = c >= 0 ? '+' : '-';
    return generated('distance-droite', localIndex, {
      title: 'La distance à la droite',
      theme: 'Géométrie analytique',
      difficulty: 2,
      statement: `Dans le plan muni d’un repère orthonormé, quelle est la distance exacte du point $A(${x0} ; ${y0})$ à la droite d’équation $3x + 4y ${lineSign} ${Math.abs(c)} = 0$ ?`,
      hints: [
        'La distance d’un point $A(x_0 ; y_0)$ à une droite $ax + by + c = 0$ vaut $\\frac{|ax_0 + by_0 + c|}{\\sqrt{a^2 + b^2}}$.',
        `Calcule le numérateur $|3 \\times (${x0}) + 4 \\times (${y0}) + (${c})|$ et le dénominateur $\\sqrt{3^2 + 4^2}$.`,
        'Le dénominateur vaut $5$. Divise le numérateur par $5$, puis simplifie la fraction.',
      ],
      answer,
      answerNote: 'Donne la valeur exacte (fraction ou entier).',
      explanation: `La distance vaut $\\frac{|3 \\times (${x0}) + 4 \\times (${y0}) + (${c})|}{\\sqrt{3^2 + 4^2}} = \\frac{${numerator}}{5} = ${answer}$.`,
    });
  },
};

/* ---------- 10. Angle double en trigonométrie ---------- */

const TRIGO_TRIPLES: ReadonlyArray<readonly [number, number, number]> = [
  [3, 4, 5],
  [5, 12, 13],
  [8, 15, 17],
  [7, 24, 25],
  [20, 21, 29],
  [9, 40, 41],
  [12, 35, 37],
  [11, 60, 61],
  [28, 45, 53],
  [33, 56, 65],
  [16, 63, 65],
  [48, 55, 73],
];

const trigoParams: number[][] = [];
for (const [legA, legB, hyp] of TRIGO_TRIPLES) {
  for (const [opposite, adjacent] of [
    [legA, legB],
    [legB, legA],
  ] as const) {
    trigoParams.push([opposite, adjacent, hyp, 0]);
    trigoParams.push([opposite, adjacent, hyp, 1]);
  }
}

const trigoFamily: PuzzleFamily = {
  slug: 'angle-double',
  quota: 26,
  params: trigoParams,
  build: ([s, o, c, fn], localIndex) => {
    return generated('angle-double', localIndex, {
      title: 'L’angle double',
      theme: 'Trigonométrie',
      difficulty: 2,
      statement: `Sachant que $\\sin\\theta = \\frac{${s}}{${c}}$ avec $0 < \\theta < \\frac{\\pi}{2}$, quelle est la valeur exacte de $\\${fn === 0 ? 'cos' : 'sin'}(2\\theta)$ ?`,
      hints:
        fn === 0
          ? [
              'Utilise l’identité $\\cos(2\\theta) = 1 - 2\\sin^2\\theta$.',
              `Calcule $\\sin^2\\theta = \\left(\\frac{${s}}{${c}}\\right)^2$, puis $1 - 2\\sin^2\\theta$.`,
              'Mets le résultat au même dénominateur et simplifie la fraction.',
            ]
          : [
              'Utilise l’identité $\\sin(2\\theta) = 2\\sin\\theta\\cos\\theta$.',
              'Calcule d’abord $\\cos\\theta$ grâce à $\\cos^2\\theta = 1 - \\sin^2\\theta$ (l’angle est aigu, donc le cosinus est positif).',
              'Remplace $\\sin\\theta$ et $\\cos\\theta$ dans la formule, puis simplifie la fraction.',
            ],
      answer:
        fn === 0
          ? fractionLatex(c * c - 2 * s * s, c * c)
          : fractionLatex(2 * s * o, c * c),
      answerNote: 'Donne la valeur exacte (fraction ou entier).',
      explanation:
        fn === 0
          ? `On a $\\cos(2\\theta) = 1 - 2\\sin^2\\theta = 1 - 2\\left(\\frac{${s}}{${c}}\\right)^2 = 1 - ${fractionLatex(2 * s * s, c * c)} = ${fractionLatex(c * c - 2 * s * s, c * c)}$.`
          : `Comme $\\theta$ est aigu, $\\cos\\theta = \\frac{${o}}{${c}}$. Donc $\\sin(2\\theta) = 2\\sin\\theta\\cos\\theta = 2 \\times \\frac{${s}}{${c}} \\times \\frac{${o}}{${c}} = ${fractionLatex(2 * s * o, c * c)}$.`,
    });
  },
};

/* ---------- 11. Quotient de nombres complexes ---------- */

const complexeParams: number[][] = [];
for (let a = 1; a <= 5 && complexeParams.length < 60; a += 1) {
  for (let b = 1; b <= 5 && complexeParams.length < 60; b += 1) {
    for (let c = 1; c <= 5 && complexeParams.length < 60; c += 1) {
      for (let d = 1; d <= 5 && complexeParams.length < 60; d += 1) {
        if (b * c - a * d === 0) continue;
        complexeParams.push([a, b, c, d]);
      }
    }
  }
}

const complexeFamily: PuzzleFamily = {
  slug: 'quotient-complexe',
  quota: 28,
  params: complexeParams,
  build: ([a, b, c, d], localIndex) => {
    const numerator = b * c - a * d;
    const denominator = c * c + d * d;
    const answer = fractionLatex(numerator, denominator);
    const bPart = b === 1 ? 'i' : `${b}i`;
    const dPart = d === 1 ? 'i' : `${d}i`;
    return generated('quotient-complexe', localIndex, {
      title: 'Le quotient complexe',
      theme: 'Nombres complexes',
      difficulty: 2,
      statement: `Quelle est la partie imaginaire du nombre complexe $z = \\frac{${a} + ${bPart}}{${c} + ${dPart}}$ ?`,
      hints: [
        'Multiplie le numérateur et le dénominateur par le conjugué du dénominateur.',
        `Le dénominateur devient $${c}^2 + ${d}^2$. Dans $( ${a} + ${bPart} )(${c} - ${dPart})$, la partie imaginaire vaut $bc - ad$.`,
        `Écris $\\frac{${b} \\times ${c} - ${a} \\times ${d}}{${c}^2 + ${d}^2}$ et simplifie la fraction.`,
      ],
      answer,
      answerNote: 'Donne la valeur exacte (fraction ou entier).',
      explanation: `En multipliant par le conjugué : $\\frac{${a} + ${bPart}}{${c} + ${dPart}} = \\frac{(${a} + ${bPart})(${c} - ${dPart})}{${c}^2 + ${d}^2}$. La partie imaginaire du numérateur développé est $${b} \\times ${c} - ${a} \\times ${d} = ${numerator}$. Donc $\\operatorname{Im}(z) = \\frac{${numerator}}{${denominator}} = ${answer}$.`,
    });
  },
};

/* ---------- 12. Inégalité des moyennes (AM-GM) ---------- */

const amgmParams: number[][] = [];
for (let a = 1; a <= 12; a += 1) {
  for (let b = 1; b <= 25; b += 1) {
    if (Number.isInteger(Math.sqrt(a * b))) amgmParams.push([a, b]);
  }
}

const amgmFamily: PuzzleFamily = {
  slug: 'minimum-amgm',
  quota: 22,
  params: amgmParams,
  build: ([a, b], localIndex) => {
    const root = Math.round(Math.sqrt(a * b));
    const minimum = 2 * root;
    const xEquality = fractionLatex(b, root);
    const firstTerm = a === 1 ? 'x' : `${a}x`;
    return generated('minimum-amgm', localIndex, {
      title: 'Le minimum de la somme',
      theme: 'Inégalités',
      difficulty: 2,
      statement: `Pour $x > 0$, quelle est la valeur minimale de $f(x) = ${firstTerm} + \\frac{${b}}{x}$ ?`,
      hints: [
        'Pour $x > 0$, la moyenne arithmétique de $ax$ et de $b/x$ est au moins leur moyenne géométrique.',
        `Applique l’inégalité $ax + \\frac{b}{x} \\ge 2\\sqrt{ab}$ avec $a = ${a}$ et $b = ${b}$.`,
        'Calcule $2\\sqrt{ab}$. L’égalité est atteinte lorsque $ax = \\frac{b}{x}$.',
      ],
      answer: String(minimum),
      answerNote: 'Donne un nombre entier.',
      explanation: `Pour $x > 0$, l’inégalité entre moyennes arithmétique et géométrique donne $${firstTerm} + \\frac{${b}}{x} \\ge 2\\sqrt{${a} \\times ${b}} = ${minimum}$. L’égalité est atteinte pour $x = \\sqrt{\\frac{${b}}{${a}}} = ${xEquality}$.`,
    });
  },
};

/* ---------- 13. Dérangements ---------- */

const derangementsFamily: PuzzleFamily = {
  slug: 'derangements',
  quota: 7,
  params: [[4], [5], [6], [7], [8], [9], [10]],
  build: ([n], localIndex) => {
    const answer = derangements(n);
    return generated('derangements', localIndex, {
      title: 'Les enveloppes mélangées',
      theme: 'Combinatoire',
      difficulty: 3,
      statement: `Combien de façons de placer $${n}$ lettres dans $${n}$ enveloppes numérotées, une par enveloppe, sans qu’aucune lettre ne soit dans l’enveloppe portant son numéro ?`,
      hints: [
        `Note $D_n$ le nombre de dérangements de $${n}$ objets.`,
        'Les dérangements vérifient la récurrence $D_n = (n-1)(D_{n-1} + D_{n-2})$, avec $D_1 = 0$ et $D_2 = 1$.',
        `Calcule successivement $D_3, D_4, \\ldots$ jusqu’à $D_{${n}}$.`,
      ],
      answer: String(answer),
      answerNote: 'Donne un nombre entier.',
      explanation: `Avec $D_1 = 0$, $D_2 = 1$ et $D_n = (n-1)(D_{n-1} + D_{n-2})$, on obtient $D_{${n}} = ${answer}$.`,
    });
  },
};

/* ---------- 14. Inverse modulaire ---------- */

const inverseParams: number[][] = [];
for (let m = 7; m <= 30 && inverseParams.length < 80; m += 1) {
  for (let a = 2; a < m && inverseParams.length < 80; a += 1) {
    if (gcdInt(a, m) === 1) inverseParams.push([a, m]);
  }
}

const inverseFamily: PuzzleFamily = {
  slug: 'inverse-modulaire',
  quota: 26,
  params: inverseParams,
  build: ([a, m], localIndex) => {
    const inverse = modInverse(a, m);
    const k = (a * inverse - 1) / m;
    return generated('inverse-modulaire', localIndex, {
      title: 'L’inverse modulo',
      theme: 'Arithmétique',
      difficulty: 3,
      statement: `Quel entier $x$, compris entre $1$ et $${m - 1}$, vérifie la congruence $${a}x \\equiv 1 \\pmod{${m}}$ ?`,
      hints: [
        `Cherche un entier $k \\ge 0$ tel que $${a}x = 1 + ${m}k$.`,
        `Alors $x = \\frac{1 + ${m}k}{${a}}$ : teste les valeurs de $k$ jusqu’à obtenir un entier.`,
        `Vérifie enfin que $1 \\le x \\le ${m - 1}$ ; c’est le seul entier possible dans cet intervalle.`,
      ],
      answer: String(inverse),
      answerNote: `Donne un entier entre 1 et ${m - 1}.`,
      explanation: `On a $${a} \\times ${inverse} = 1 + ${m} \\times ${k}$. Donc $${a}x \\equiv 1 \\pmod{${m}}$ pour $x = ${inverse}$, et c’est le seul entier compris entre $1$ et $${m - 1}$.`,
    });
  },
};

/* ---------- 15. Aire d'un triangle (Héron) ---------- */

const HERON_TRIANGLES: ReadonlyArray<readonly [number, number, number]> = [
  [13, 14, 15],
  [4, 13, 15],
  [5, 5, 6],
  [5, 5, 8],
  [6, 25, 29],
  [17, 25, 28],
  [7, 15, 20],
  [9, 10, 17],
  [3, 25, 26],
  [17, 25, 26],
  [25, 25, 14],
  [13, 13, 10],
  [10, 10, 12],
  [15, 15, 18],
  [13, 20, 21],
  [29, 29, 42],
];

const heronFamily: PuzzleFamily = {
  slug: 'heron',
  quota: 16,
  params: HERON_TRIANGLES.map(([a, b, c]) => [a, b, c]),
  build: ([a, b, c], localIndex) => {
    const semi = (a + b + c) / 2;
    const square = semi * (semi - a) * (semi - b) * (semi - c);
    const area = Math.round(Math.sqrt(square));
    return generated('heron', localIndex, {
      title: 'L’aire par Héron',
      theme: 'Géométrie',
      difficulty: 2,
      statement: `Un triangle a des côtés de longueurs $${a}$, $${b}$ et $${c}$. Quelle est son aire exacte, en unités d’aire ?`,
      hints: [
        'Calcule d’abord le demi-périmètre $s = \\frac{a+b+c}{2}$.',
        'Utilise la formule de Héron : $\\mathcal{A} = \\sqrt{s(s-a)(s-b)(s-c)}$.',
        `Calcule le produit sous la racine avec $s = ${semi}$, puis prends sa racine carrée.`,
      ],
      answer: String(area),
      answerNote: 'Donne un nombre entier.',
      explanation: `Le demi-périmètre vaut $s = ${semi}$. La formule de Héron donne $\\mathcal{A} = \\sqrt{${semi} \\times ${semi - a} \\times ${semi - b} \\times ${semi - c}} = \\sqrt{${square}} = ${area}$.`,
    });
  },
};

/* ---------- 16. Série géométrique ---------- */

const serieParams: number[][] = [];
for (let q = 2; q <= 9; q += 1) {
  for (let p = 1; p < q; p += 1) {
    if (gcdInt(p, q) !== 1) continue;
    serieParams.push([p, q, 0]);
    serieParams.push([p, q, 1]);
  }
}

const serieFamily: PuzzleFamily = {
  slug: 'serie-geometrique',
  quota: 26,
  params: serieParams,
  build: ([p, q, start], localIndex) => {
    const answer = start === 0 ? fractionLatex(q, q - p) : fractionLatex(p, q - p);
    const startLabel = start === 0 ? 'n=0' : 'n=1';
    return generated('serie-geometrique', localIndex, {
      title: 'La série géométrique',
      theme: 'Analyse',
      difficulty: 2,
      statement: `Quelle est la valeur exacte de la somme infinie $\\displaystyle\\sum_{${startLabel}}^{+\\infty} \\left(\\frac{${p}}{${q}}\\right)^n$ ?`,
      hints: [
        `C’est une série géométrique de raison $r = \\frac{${p}}{${q}}$, et $|r| < 1$.`,
        'Pour $|r| < 1$, on a $\\sum_{n=0}^{+\\infty} r^n = \\frac{1}{1-r}$.',
        start === 0
          ? 'Remplace $r$ par la fraction de l’énoncé et simplifie.'
          : 'La somme commence à $n = 1$ : utilise $\\sum_{n=1}^{+\\infty} r^n = \\frac{r}{1-r}$, puis simplifie.',
      ],
      answer,
      answerNote: 'Donne la valeur exacte (fraction ou entier).',
      explanation:
        start === 0
          ? `Avec $r = \\frac{${p}}{${q}}$, la somme vaut $\\frac{1}{1 - r} = \\frac{${q}}{${q - p}} = ${answer}$.`
          : `Avec $r = \\frac{${p}}{${q}}$, la somme vaut $\\frac{r}{1 - r} = \\frac{${p}}{${q - p}} = ${answer}$.`,
    });
  },
};

/* ---------- 17. Coefficient binominal ---------- */

const binomeParams: number[][] = [];
for (let n = 4; n <= 9; n += 1) {
  for (let k = 1; k < n; k += 1) {
    for (const a of [1, 2]) {
      for (const b of [2, 3]) binomeParams.push([n, k, a, b]);
    }
  }
}

const binomeFamily: PuzzleFamily = {
  slug: 'coefficient-binome',
  quota: 26,
  params: binomeParams,
  build: ([n, k, a, b], localIndex) => {
    const choose = binomial(n, k);
    const answer = choose * a ** (n - k) * b ** k;
    return generated('coefficient-binome', localIndex, {
      title: 'Le coefficient du binôme',
      theme: 'Algèbre',
      difficulty: 2,
      statement: `Quel est le coefficient de $x^{${k}}$ dans le développement de $(${a} + ${b}x)^{${n}}$ ?`,
      hints: [
        `Le terme en $x^k$ du binôme $(a + bx)^{${n}}$ vaut $\\binom{${n}}{k} a^{${n}-k} (bx)^k$.`,
        `Calcule $\\binom{${n}}{${k}}$, puis ${a}^{${n - k}} et ${b}^{${k}}.`,
        'Multiplie les trois facteurs obtenus.',
      ],
      answer: String(answer),
      answerNote: 'Donne un nombre entier.',
      explanation: `Le terme en $x^{${k}}$ vaut $\\binom{${n}}{${k}} \\times ${a}^{${n - k}} \\times ${b}^{${k}} = ${choose} \\times ${a ** (n - k)} \\times ${b ** k} = ${answer}$.`,
    });
  },
};

/* ---------- 18. Valuation d'une factorielle (Legendre) ---------- */

const valuationNs = [
  25, 30, 40, 50, 60, 75, 100, 120, 150, 180, 200, 240, 300, 360, 400, 500, 600, 720,
  1000, 1200,
];
const valuationParams: number[][] = [];
for (const n of valuationNs) {
  for (const p of [2, 3, 5, 7, 11]) valuationParams.push([n, p]);
}

const valuationFamily: PuzzleFamily = {
  slug: 'valuation-factorielle',
  quota: 22,
  params: valuationParams,
  build: ([n, p], localIndex) => {
    const exponent = vpFactorial(n, p);
    const floors: number[] = [];
    let power = p;
    while (power <= n) {
      floors.push(Math.floor(n / power));
      power *= p;
    }
    return generated('valuation-factorielle', localIndex, {
      title: 'L’exposant dans la factorielle',
      theme: 'Arithmétique',
      difficulty: 3,
      statement: `Quel est l’exposant de $${p}$ dans la décomposition en facteurs premiers de $${n}!$ ?`,
      hints: [
        'Utilise la formule de Legendre : $v_p(n!) = \\lfloor n/p \\rfloor + \\lfloor n/p^2 \\rfloor + \\lfloor n/p^3 \\rfloor + \\cdots$.',
        `Calcule les puissances successives de $${p}$ inférieures ou égales à $${n}$.`,
        `Additionne les parties entières $\\lfloor ${n}/${p} \\rfloor$, $\\lfloor ${n}/${p * p} \\rfloor$, et ainsi de suite jusqu’à obtenir $0$.`,
      ],
      answer: String(exponent),
      answerNote: 'Donne un nombre entier.',
      explanation: `D’après la formule de Legendre, $v_{${p}}(${n}!) = ${floors.join(' + ')} = ${exponent}$.`,
    });
  },
};

/* ---------- 19. Points du réseau dans un disque ---------- */

const reseauParams: number[][] = [];
for (let radius = 3; radius <= 12; radius += 1) reseauParams.push([radius]);

const reseauFamily: PuzzleFamily = {
  slug: 'points-reseau',
  quota: 10,
  params: reseauParams,
  build: ([radius], localIndex) => {
    const answer = latticePoints(radius);
    return generated('points-reseau', localIndex, {
      title: 'Les points du réseau',
      theme: 'Géométrie arithmétique',
      difficulty: 3,
      statement: `Combien de points $(x ; y)$ à coordonnées entières vérifient $x^2 + y^2 \\le ${radius}^2$ ?`,
      hints: [
        `Pour chaque entier $x$ compris entre $-${radius}$ et $${radius}$, compte les entiers $y$ tels que $y^2 \\le ${radius * radius} - x^2$.`,
        `Pour un $x$ fixé, $y$ peut aller de $-\\lfloor\\sqrt{${radius * radius} - x^2}\\rfloor$ à $+\\lfloor\\sqrt{${radius * radius} - x^2}\\rfloor$, ce qui donne $2\\lfloor\\sqrt{${radius * radius} - x^2}\\rfloor + 1$ valeurs.`,
        `Additionne ces nombres pour tous les $x$ de $-${radius}$ à $${radius}$.`,
      ],
      answer: String(answer),
      answerNote: 'Donne un nombre entier.',
      explanation: `Pour chaque $x$ de $-${radius}$ à $${radius}$, le nombre de valeurs entières de $y$ est $2\\lfloor\\sqrt{${radius * radius} - x^2}\\rfloor + 1$. La somme sur tous ces $x$ donne ${answer} points.`,
    });
  },
};

/* ---------- 20. Espérance d'un gain net ---------- */

const esperanceParams: number[][] = [];
for (const faces of [4, 6, 8, 10, 12, 20]) {
  for (const price of [1, 2, 3, 4, 5]) esperanceParams.push([faces, price]);
}

const esperanceFamily: PuzzleFamily = {
  slug: 'esperance-gain',
  quota: 22,
  params: esperanceParams,
  build: ([faces, price], localIndex) => {
    const average = fractionLatex(faces + 1, 2);
    const answer = fractionLatex(faces + 1 - 2 * price, 2);
    const priceWord = price > 1 ? 'euros' : 'euro';
    return generated('esperance-gain', localIndex, {
      title: 'L’espérance du gain',
      theme: 'Probabilités',
      difficulty: 2,
      statement: `On lance un dé équilibré à ${faces} faces numérotées de $1$ à $${faces}$. On reçoit en euros le résultat obtenu et on paie $${price}$ ${priceWord} pour jouer. Quelle est l’espérance exacte du gain net, en euros ?`,
      hints: [
        `L’espérance du résultat est la moyenne des $${faces}$ entiers de $1$ à $${faces}$, chacun avec la probabilité $\\frac{1}{${faces}}$.`,
        `La moyenne des entiers de $1$ à $n$ vaut $\\frac{n+1}{2}$. Ici elle vaut $\\frac{${faces + 1}}{2}$.`,
        `Le gain net retire $${price}$ ${priceWord} du résultat : soustrais $${price}$ à l’espérance du résultat.`,
      ],
      answer,
      answerNote: 'Donne la valeur exacte en euros (fraction ou entier).',
      explanation: `L’espérance du résultat est $\\frac{1 + ${faces}}{2} = ${average}$. Le gain net retire $${price}$ ${priceWord} : $${average} - ${price} = ${answer}$ euro${answer === '1' || answer === '-1' ? '' : 's'} d’espérance.`,
    });
  },
};

/* ---------- Catalogue ---------- */

const FAMILIES: PuzzleFamily[] = [
  moduloFamily,
  diophantienneFamily,
  vieteFamily,
  expLogFamily,
  integraleFamily,
  probaFamily,
  cheminsFamily,
  recurrenceFamily,
  distanceFamily,
  trigoFamily,
  complexeFamily,
  amgmFamily,
  derangementsFamily,
  inverseFamily,
  heronFamily,
  serieFamily,
  binomeFamily,
  valuationFamily,
  reseauFamily,
  esperanceFamily,
];

interface PuzzleCatalogEntry {
  family: PuzzleFamily;
  params: readonly number[];
  /** Index of the case in the full family list, used to keep stable ids. */
  localIndex: number;
}

/** Picks indices spread evenly across a family, keeping the first and the last. */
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

const CATALOG: PuzzleCatalogEntry[] = [];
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

export const GENERATED_PUZZLE_COUNT = CATALOG.length;

export function getGeneratedPuzzle(index: number): MathPuzzle {
  const entry = CATALOG[index];
  if (!entry) {
    throw new RangeError(`Énigme générée introuvable : ${index}`);
  }
  return entry.family.build(entry.params, entry.localIndex);
}

/** Stable id of a generated puzzle, without building its full dossier. */
export function getGeneratedPuzzleId(index: number): string {
  const entry = CATALOG[index];
  if (!entry) {
    throw new RangeError(`Énigme générée introuvable : ${index}`);
  }
  return `gen-enigme-${entry.family.slug}-${String(entry.localIndex + 1).padStart(4, '0')}`;
}
