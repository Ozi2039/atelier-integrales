import type { Problem } from '../problems';
import {
  approxText,
  buildGeneratedProblem,
  isPerfectSquare,
  piOverRadicalAnswer,
  piRationalAnswer,
  squareFreeParts,
  type GeneratedFamily,
} from './helpers';

/* ------------------------------------------------------------------ */
/* 7. ∫_0^{2π} dx / (a + b cos x) = 2π / √(a²-b²)                      */
/* ------------------------------------------------------------------ */

const trigHalfPeriodParams: number[][] = [];
for (let a = 2; a <= 60; a += 1) {
  for (let b = 1; b < a; b += 1) {
    const difference = a * a - b * b;
    // (a ; b) = (2 ; 1) is already one of the 22 curated integrals.
    if (a === 2 && b === 1) continue;
    if (!isPerfectSquare(difference)) {
      trigHalfPeriodParams.push([a, b]);
    }
  }
}

export const trigHalfPeriodFamily: GeneratedFamily = {
  slug: 'cosinus-demi-angle',
  quota: 1099,
  params: trigHalfPeriodParams,
  build: (params, localIndex): Problem => {
    const [a, b] = params;
    const difference = a * a - b * b;
    const { square, radicand } = squareFreeParts(difference);
    const common = square % 2 === 0 ? 2 : 1;
    const coefficient = 2 / common;
    const rootFactor = square / common;
    const approximateValue = (2 * Math.PI) / Math.sqrt(difference);
    const answer = piOverRadicalAnswer(coefficient, rootFactor, radicand, approximateValue);
    const approx = approxText(approximateValue);
    const rootTex =
      square === 1 ? String.raw`\sqrt{${radicand}}` : String.raw`${square}\sqrt{${radicand}}`;
    const differenceFactor =
      square === 1
        ? `${radicand}`
        : String.raw`${square}^{2}\cdot ${radicand}`;
    const cosTerm = b === 1 ? String.raw`\cos x` : String.raw`${b}\cos x`;

    return buildGeneratedProblem('cosinus-demi-angle', localIndex, {
      title: `Le cosinus et le demi-angle (${a} ; ${b})`,
      theme: 'Changement de variable',
      difficulty: 2,
      statement: String.raw`\int_{0}^{2\pi} \frac{\mathrm{d}x}{${a}+${cosTerm}}`,
      context: String.raw`Le dénominateur $${a}+${cosTerm}$ ne s’annule jamais puisque $${a}>${b}>0$. Sur l’intervalle complet $[0,2\pi]$, la périodicité et la parité de $\cos$ permettent d’abord de travailler sur $[0,\pi]$, où le changement de variable $t=\tan(x/2)$ ne pose aucun problème.`,
      tools: [
        String.raw`$x\mapsto 2\pi-x$ laisse $\cos x$ inchangé : l’intégrale sur $[0,2\pi]$ est le double de celle sur $[0,\pi]$.`,
        String.raw`Sur $[0,\pi]$, poser $t=\tan(x/2)$ donne $\cos x=\frac{1-t^{2}}{1+t^{2}}$, $\mathrm{d}x=\frac{2\,\mathrm{d}t}{1+t^{2}}$ et $t$ parcourt $[0,+\infty]$.`,
        String.raw`Le dénominateur devient $\frac{${a + b}+${a - b}t^{2}}{1+t^{2}}$ ; il reste une intégrale de la forme $\int_0^{+\infty}\frac{\mathrm{d}t}{A+Bt^{2}}=\frac{\pi}{2\sqrt{AB}}$ pour $A,B>0$.`,
      ],
      pitfalls: [
        String.raw`Appliquer $t=\tan(x/2)$ directement sur $[0,2\pi]$ : la tangente explose en $x=\pi$.`,
        String.raw`Oublier le facteur $2$ lorsqu’on ramène l’intervalle à $[0,\pi]$.`,
      ],
      firstMove: String.raw`Le dénominateur est toujours positif. Quelle symétrie de $\cos x$ permet de remplacer l’intervalle $[0,2\pi]$ par $[0,\pi]$ ?`,
      finalAnswer: answer.finalAnswer,
      forbiddenForms: answer.forbiddenForms,
      idea: String.raw`La symétrie $x\mapsto 2\pi-x$ double l’intégrale sur $[0,\pi]$, puis $t=\tan(x/2)$ la ramène à $4\int_0^\infty\frac{dt}{(a+b)+(a-b)t^2}$.`,
      solutionOutline: [
        String.raw`Par symétrie, $I=2\int_0^\pi\frac{\mathrm{d}x}{${a}+${cosTerm}}$.`,
        String.raw`Poser $t=\tan(x/2)$ sur $[0,\pi]$ : $\cos x=\frac{1-t^{2}}{1+t^{2}}$, $\mathrm{d}x=\frac{2\,\mathrm{d}t}{1+t^{2}}$, donc $I=4\int_0^{+\infty}\frac{\mathrm{d}t}{(${a + b})+(${a - b})t^{2}}$.`,
        String.raw`Avec $\int_0^{+\infty}\frac{\mathrm{d}t}{A+Bt^{2}}=\frac{\pi}{2\sqrt{AB}}$, on obtient $I=4\cdot\frac{\pi}{2\sqrt{${a + b}\cdot ${a - b}}}=\frac{2\pi}{\sqrt{${difference}}}$.`,
        String.raw`Or $${difference}=${differenceFactor}$, donc $\sqrt{${difference}}=${rootTex}$ et $I=${answer.finalAnswer}$.`,
        ...(approx ? [String.raw`Contrôle numérique : $I\approx ${approx}$.`] : []),
      ],
      hints: [
        String.raw`La fonction $\cos$ est paire et périodique. Que donne le changement $x\mapsto 2\pi-x$ sur $[0,2\pi]$ ?`,
        String.raw`Après avoir ramené l’intervalle à $[0,\pi]$, pose $t=\tan(x/2)$. Exprime le dénominateur et $\mathrm{d}x$ en fonction de $t$.`,
        String.raw`Tu obtiens un multiple de $\int_0^{+\infty}\frac{\mathrm{d}t}{A+Bt^{2}}$, avec $A=${a + b}$ et $B=${a - b}$. Utilise la primitive $\frac{1}{\sqrt{AB}}\arctan\left(t\sqrt{\frac{B}{A}}\right)$, puis simplifie $\sqrt{${difference}}$.`,
      ],
      safetyReply: String.raw`Je ne peux pas te donner la valeur finale. Après la symétrie et $t=\tan(x/2)$, écris l’intégrale obtenue sous la forme $4\int_0^{+\infty}\frac{\mathrm{d}t}{(${a + b})+(${a - b})t^{2}}$. Que vaut cette intégrale de référence ?`,
    });
  },
};

/* ------------------------------------------------------------------ */
/* 8. ∫_0^{π/2} dx / (a² cos²x + b² sin²x) = π / (2ab)                 */
/* ------------------------------------------------------------------ */

const trigSquaredParams: number[][] = [];
for (let a = 3; a <= 50; a += 1) {
  for (let b = a + 1; b <= 50; b += 1) {
    trigSquaredParams.push([a, b]);
  }
}

export const trigSquaredFamily: GeneratedFamily = {
  slug: 'trinome-homogene',
  quota: 901,
  params: trigSquaredParams,
  build: (params, localIndex): Problem => {
    const [a, b] = params;
    const answer = piRationalAnswer(1n, BigInt(2 * a * b));
    const approx = answer.forbiddenForms.find((form) => /^\d/.test(form));

    return buildGeneratedProblem('trinome-homogene', localIndex, {
      title: `Le trinôme homogène (${a} ; ${b})`,
      theme: 'Changement de variable',
      difficulty: 2,
      statement: String.raw`\int_{0}^{\pi/2} \frac{\mathrm{d}x}{${a * a}\cos^{2}x+${b * b}\sin^{2}x}`,
      context: String.raw`Le dénominateur mélange $\cos^{2}x$ et $\sin^{2}x$ avec des coefficients positifs : il ne s’annule jamais sur $[0,\pi/2]$. Les coefficients sont les carrés de $${a}$ et de $${b}$. Diviser par $\cos^{2}x$ fait apparaître $\tan x$ et sa dérivée.`,
      tools: [
        String.raw`Poser $t=\tan x$ : $\mathrm{d}x=\frac{\mathrm{d}t}{1+t^{2}}$, $\cos^{2}x=\frac{1}{1+t^{2}}$, $\sin^{2}x=\frac{t^{2}}{1+t^{2}}$, et $t$ parcourt $[0,+\infty]$.`,
        String.raw`Le dénominateur devient $\frac{${a * a}+${b * b}t^{2}}{1+t^{2}}$, donc le facteur $1+t^{2}$ se simplifie.`,
        String.raw`$\int_0^{+\infty}\frac{\mathrm{d}u}{1+u^{2}}=\frac{\pi}{2}$.`,
      ],
      pitfalls: [
        String.raw`Oublier que le facteur $1+t^{2}$ du numérateur s’annule avec celui du dénominateur.`,
        String.raw`Laisser les bornes $0$ et $\pi/2$ après avoir posé $t=\tan x$ : elles deviennent $0$ et $+\infty$.`,
      ],
      firstMove: String.raw`Pose $t=\tan x$ et remplace $\cos^{2}x$, $\sin^{2}x$ et $\mathrm{d}x$. Que devient le dénominateur après simplification ?`,
      finalAnswer: answer.finalAnswer,
      forbiddenForms: answer.forbiddenForms,
      idea: String.raw`Le changement $t=\tan x$ transforme l’intégrande en $\frac{1}{a^{2}+b^{2}t^{2}}$ puis une homothétie ramène à $\int_0^\infty\frac{du}{1+u^{2}}$.`,
      solutionOutline: [
        String.raw`Poser $t=\tan x$ : $I=\int_0^{+\infty}\frac{\mathrm{d}t}{${a * a}+${b * b}t^{2}}$.`,
        String.raw`Poser $u=\frac{${b}}{${a}}t$, donc $\mathrm{d}t=\frac{${a}}{${b}}\mathrm{d}u$ : $I=\frac{1}{${a}\cdot ${b}}\int_0^{+\infty}\frac{\mathrm{d}u}{1+u^{2}}$.`,
        String.raw`Comme $\int_0^{+\infty}\frac{\mathrm{d}u}{1+u^{2}}=\frac{\pi}{2}$, on obtient $I=\frac{\pi}{2\cdot ${a}\cdot ${b}}=${answer.finalAnswer}$.`,
        ...(approx ? [String.raw`Contrôle numérique : $I\approx ${approx}$.`] : []),
      ],
      hints: [
        String.raw`Le dénominateur est homogène de degré $2$ en $\sin$ et $\cos$. Quel changement de variable fait apparaître $\tan x$ ?`,
        String.raw`Avec $t=\tan x$, simplifie le quotient : tu dois obtenir $\frac{1}{${a * a}+${b * b}t^{2}}$. Quelles sont les nouvelles bornes ?`,
        String.raw`Pose $u=\frac{${b}}{${a}}t$ pour te ramener à $\int_0^{+\infty}\frac{\mathrm{d}u}{1+u^{2}}$. N’oublie pas le facteur produit par le changement d’échelle.`,
      ],
      safetyReply: String.raw`Je ne peux pas te donner la valeur finale. Avec $t=\tan x$, l’intégrale devient $\int_0^{+\infty}\frac{\mathrm{d}t}{${a * a}+${b * b}t^{2}}$. Pose $u=\frac{${b}}{${a}}t$ et ramène-toi à $\int_0^{+\infty}\frac{\mathrm{d}u}{1+u^{2}}$.`,
    });
  },
};
