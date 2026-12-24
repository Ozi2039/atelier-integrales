import type { Problem } from '../problems';
import {
  bigPow,
  buildGeneratedProblem,
  doubleFact,
  fact,
  rationalAnswer,
  sqrtPiAnswer,
  type GeneratedFamily,
} from './helpers';

/* ------------------------------------------------------------------ */
/* 5. ∫_0^∞ x^n e^{-a x} dx                                            */
/* ------------------------------------------------------------------ */

const laplaceParams: number[][] = [];
for (let n = 2; n <= 30; n += 1) {
  for (let a = 2; a <= 34; a += 1) {
    laplaceParams.push([n, a]);
  }
}

export const laplaceFamily: GeneratedFamily = {
  slug: 'laplace-polynome',
  quota: 900,
  params: laplaceParams,
  build: (params, localIndex): Problem => {
    const [n, a] = params;
    const answer = rationalAnswer(fact(n), bigPow(a, n + 1));
    const approx = answer.forbiddenForms.find((form) => /^\d/.test(form));

    return buildGeneratedProblem('laplace-polynome', localIndex, {
      title: `La factorielle sous l’exponentielle (${n} ; ${a})`,
      theme: 'Fonction gamma',
      difficulty: 2,
      statement: String.raw`\int_{0}^{\infty} x^{${n}}e^{-${a}x}\,\mathrm{d}x`,
      context: String.raw`Le facteur $e^{-${a}x}$ écrase la puissance $x^{${n}}$ quand $x$ devient grand, donc l’intégrale converge. Aucune primitive élémentaire n’est nécessaire : le changement de variable $u=${a}x$ fait apparaître la fonction gamma.`,
      tools: [
        String.raw`$u=${a}x$ transforme $x^{${n}}e^{-${a}x}\,\mathrm{d}x$ en $\frac{1}{${a}^{${n + 1}}}u^{${n}}e^{-u}\,\mathrm{d}u$ ; les bornes restent $0$ et $+\infty$.`,
        String.raw`$\int_0^{+\infty}u^{n}e^{-u}\,\mathrm{d}u=\Gamma(n+1)=n!$ pour un entier $n\ge0$.`,
        String.raw`Une intégration par parties répétée donne le même résultat : chaque passage fait baisser l’exposant de $x$ d’une unité.`,
      ],
      pitfalls: [
        String.raw`Ne pas oublier le facteur $\frac{1}{${a}^{${n + 1}}}$ du changement de variable.`,
        String.raw`Se tromper d’exposant : ici c’est $${n + 1}$, pas $${n}$, qui apparaît au dénominateur.`,
      ],
      firstMove: String.raw`Pose $u=${a}x$. Que deviennent $x^{${n}}$, $e^{-${a}x}$ et $\mathrm{d}x$ ?`,
      finalAnswer: answer.finalAnswer,
      forbiddenForms: answer.forbiddenForms,
      idea: String.raw`Le changement $u=ax$ extrait un facteur $a^{-(n+1)}$ et laisse $\int_0^\infty u^n e^{-u}\,du=\Gamma(n+1)=n!$.`,
      solutionOutline: [
        String.raw`Poser $u=${a}x$, donc $x=\frac{u}{${a}}$ et $\mathrm{d}x=\frac{\mathrm{d}u}{${a}}$ ; l’intégrale devient $I=\frac{1}{${a}^{${n + 1}}}\int_0^{+\infty}u^{${n}}e^{-u}\,\mathrm{d}u$.`,
        String.raw`Reconnaître la fonction gamma : $\int_0^{+\infty}u^{${n}}e^{-u}\,\mathrm{d}u=\Gamma(${n + 1})=${n}!$.`,
        String.raw`Ainsi $I=\frac{${n}!}{${a}^{${n + 1}}}=${answer.finalAnswer}$.`,
        ...(approx ? [String.raw`Contrôle numérique : $I\approx ${approx}$.`] : []),
      ],
      hints: [
        String.raw`Le facteur $e^{-${a}x}$ devient simple si tu poses $u=${a}x$. Écris $x^{${n}}\,\mathrm{d}x$ en fonction de $u$.`,
        String.raw`Tu obtiens un facteur $\frac{1}{${a}^{${n + 1}}}$ fois $\int_0^{+\infty}u^{${n}}e^{-u}\,\mathrm{d}u$. À quelle fonction spéciale cette dernière intégrale correspond-elle ?`,
        String.raw`$\Gamma(${n + 1})=${n}!$. Remplace, puis simplifie la fraction avec le facteur $\frac{1}{${a}^{${n + 1}}}$.`,
      ],
      safetyReply: String.raw`Je ne peux pas te donner la valeur finale. Avec $u=${a}x$, écris $I$ comme un multiple de $\int_0^{+\infty}u^{${n}}e^{-u}\,\mathrm{d}u$, puis utilise $\Gamma(${n + 1})=${n}!$.`,
    });
  },
};

/* ------------------------------------------------------------------ */
/* 6. Gaussian moments: ∫_0^∞ x^n e^{-c x^2} dx                        */
/* ------------------------------------------------------------------ */

const gaussianParams: number[][] = [];
// Pair moments: exponent 2m, coefficient b^2 (stored as b).
for (let m = 1; m <= 15; m += 1) {
  for (let b = 2; b <= 16; b += 1) {
    gaussianParams.push([0, m, b]);
  }
}
// Odd moments: exponent 2m+1, coefficient a.
for (let m = 1; m <= 15; m += 1) {
  for (let a = 2; a <= 13; a += 1) {
    gaussianParams.push([1, m, a]);
  }
}

export const gaussianFamily: GeneratedFamily = {
  slug: 'moment-gaussien',
  quota: 400,
  params: gaussianParams,
  build: (params, localIndex): Problem => {
    const [kind, m, parameter] = params;

    if (kind === 0) {
      const exponent = 2 * m;
      const coefficient = parameter * parameter;
      const numerator = doubleFact(2 * m - 1);
      const denominator = bigPow(2, m + 1) * bigPow(parameter, 2 * m + 1);
      const answer = sqrtPiAnswer(numerator, denominator);
      const approx = answer.forbiddenForms.find((form) => /^\d/.test(form));

      return buildGeneratedProblem('moment-gaussien', localIndex, {
        title: `Le moment gaussien (${exponent} ; ${coefficient})`,
        theme: 'Fonction gamma',
        difficulty: 3,
        statement: String.raw`\int_{0}^{\infty} x^{${exponent}}e^{-${coefficient}x^{2}}\,\mathrm{d}x`,
        context: String.raw`C’est un moment pair d’une gaussienne : l’exposant $${exponent}$ est pair et le coefficient de $x^{2}$ vaut $${coefficient}=${parameter}^{2}$. Le changement de variable $u=${coefficient}x^{2}$ ramène l’intégrale à une valeur demi-entière de la fonction gamma, d’où un facteur $\sqrt{\pi}$.`,
        tools: [
          String.raw`Avec $u=${coefficient}x^{2}$, on obtient $x^{${exponent}}\,\mathrm{d}x=\frac{1}{2\cdot ${parameter}^{${2 * m + 1}}}u^{${m}-\frac12}\,\mathrm{d}u$.`,
          String.raw`$\int_0^{+\infty}u^{${m}-\frac12}e^{-u}\,\mathrm{d}u=\Gamma\left(${m}+\frac12\right)$.`,
          String.raw`$\Gamma\left(m+\frac12\right)=\frac{(2m-1)!!}{2^m}\sqrt{\pi}$.`,
        ],
        pitfalls: [
          String.raw`Ne pas oublier que le coefficient de $x^{2}$ est $${parameter}^{2}=${coefficient}$, pas $${parameter}$.`,
          String.raw`Le facteur $2$ du jacobien et la puissance de $${parameter}$ ne doivent pas être perdus.`,
        ],
        firstMove: String.raw`Pose $u=${coefficient}x^{2}$. Exprime $x^{${exponent}}\,\mathrm{d}x$ en fonction de $u$ et de $\mathrm{d}u$ : tu dois obtenir une puissance $u^{${m}-\frac12}$.`,
        finalAnswer: answer.finalAnswer,
        forbiddenForms: answer.forbiddenForms,
        idea: String.raw`Le changement $u=cx^{2}$ transforme l’intégrale en un multiple de $\Gamma(m+\frac12)=\frac{(2m-1)!!}{2^m}\sqrt{\pi}$.`,
        solutionOutline: [
          String.raw`Poser $u=${coefficient}x^{2}$. Alors $x=\frac{\sqrt{u}}{${parameter}}$ et $\mathrm{d}x=\frac{\mathrm{d}u}{2\,${parameter}\sqrt{u}}$, donc $x^{${exponent}}\,\mathrm{d}x=\frac{1}{2\,${parameter}^{${2 * m + 1}}}u^{${m}-\frac12}\,\mathrm{d}u$.`,
          String.raw`$I=\frac{1}{2\,${parameter}^{${2 * m + 1}}}\int_0^{+\infty}u^{${m}-\frac12}e^{-u}\,\mathrm{d}u=\frac{1}{2\,${parameter}^{${2 * m + 1}}}\Gamma\left(${m}+\frac12\right)$.`,
          String.raw`Avec $\Gamma(m+\frac12)=\frac{(2m-1)!!}{2^m}\sqrt{\pi}$, il reste $I=\frac{${numerator}\sqrt{\pi}}{2^{${m + 1}}\,${parameter}^{${2 * m + 1}}}=${answer.finalAnswer}$.`,
          ...(approx ? [String.raw`Contrôle numérique : $I\approx ${approx}$.`] : []),
        ],
        hints: [
          String.raw`Pose $u=${coefficient}x^{2}$. Exprime $x^{${m}}$ en fonction de $u$, puis remplace $x^{${exponent}}\,\mathrm{d}x$ par une puissance de $u$ fois $\mathrm{d}u$.`,
          String.raw`Tu obtiens un multiple de $\Gamma\left(${m}+\frac12\right)$. Utilise $\Gamma\left(m+\frac12\right)=\frac{(2m-1)!!}{2^m}\sqrt{\pi}$.`,
          String.raw`Regroupe les puissances de $2$ et de $${parameter}$, puis simplifie la fraction. Le résultat contient $\sqrt{\pi}$.`,
        ],
        safetyReply: String.raw`Je ne peux pas te donner la valeur finale. Avec $u=${coefficient}x^{2}$, écris $I$ comme un multiple de $\int_0^{+\infty}u^{${m}-\frac12}e^{-u}\,\mathrm{d}u$, puis remplace cette intégrale par $\Gamma\left(${m}+\frac12\right)$.`,
      });
    }

    const exponent = 2 * m + 1;
    const coefficient = parameter;
    const answer = rationalAnswer(fact(m), 2n * bigPow(coefficient, m + 1));
    const approx = answer.forbiddenForms.find((form) => /^\d/.test(form));

    return buildGeneratedProblem('moment-gaussien', localIndex, {
      title: `Le moment gaussien (${exponent} ; ${coefficient})`,
      theme: 'Fonction gamma',
      difficulty: 2,
      statement: String.raw`\int_{0}^{\infty} x^{${exponent}}e^{-${coefficient}x^{2}}\,\mathrm{d}x`,
      context: String.raw`C’est un moment impair d’une gaussienne : l’exposant $${exponent}$ est impair et le coefficient de $x^{2}$ vaut $${coefficient}$. Le changement de variable $u=${coefficient}x^{2}$ ramène l’intégrale à une valeur entière de la fonction gamma, donc à une fraction rationnelle.`,
      tools: [
        String.raw`Avec $u=${coefficient}x^{2}$, on obtient $x^{${exponent}}\,\mathrm{d}x=\frac{1}{2\cdot ${coefficient}^{${m + 1}}}u^{${m}}\,\mathrm{d}u$.`,
        String.raw`$\int_0^{+\infty}u^{${m}}e^{-u}\,\mathrm{d}u=\Gamma(${m + 1})=${m}!$.`,
        String.raw`N’oublie pas le facteur $\frac{1}{2}$ du changement de variable.`,
      ],
      pitfalls: [
        String.raw`Ne pas oublier que le coefficient de $x^{2}$ est $${coefficient}$, et que le jacobien apporte un facteur $\frac{1}{2\,${coefficient}}$.`,
        String.raw`Se tromper dans la puissance de $${coefficient}$ : elle vaut $${m + 1}$, pas $${m}$.`,
      ],
      firstMove: String.raw`Pose $u=${coefficient}x^{2}$. Que deviennent $x^{${exponent}}\,\mathrm{d}x$ et les bornes ?`,
      finalAnswer: answer.finalAnswer,
      forbiddenForms: answer.forbiddenForms,
      idea: String.raw`Le changement $u=ax^{2}$ transforme l’intégrale en $\frac{1}{2a^{m+1}}\int_0^\infty u^m e^{-u}\,du=\frac{m!}{2a^{m+1}}$.`,
      solutionOutline: [
        String.raw`Poser $u=${coefficient}x^{2}$, donc $x\,\mathrm{d}x=\frac{\mathrm{d}u}{2\,${coefficient}}$ et $x^{${exponent}}\,\mathrm{d}x=x^{${2 * m}}\cdot x\,\mathrm{d}x=\frac{1}{2\,${coefficient}^{${m + 1}}}u^{${m}}\,\mathrm{d}u$.`,
        String.raw`$I=\frac{1}{2\,${coefficient}^{${m + 1}}}\int_0^{+\infty}u^{${m}}e^{-u}\,\mathrm{d}u=\frac{1}{2\,${coefficient}^{${m + 1}}}\Gamma(${m + 1})$.`,
        String.raw`Ainsi $I=\frac{${m}!}{2\cdot ${coefficient}^{${m + 1}}}=${answer.finalAnswer}$.`,
        ...(approx ? [String.raw`Contrôle numérique : $I\approx ${approx}$.`] : []),
      ],
      hints: [
        String.raw`Le facteur $x^{${exponent}}$ est impair : écris-le comme $x^{${2 * m}}\cdot x$. Que devient $x\,\mathrm{d}x$ si tu poses $u=${coefficient}x^{2}$ ?`,
        String.raw`Tu obtiens un multiple de $\int_0^{+\infty}u^{${m}}e^{-u}\,\mathrm{d}u$. Que vaut cette intégrale avec la fonction gamma ?`,
        String.raw`$\Gamma(${m + 1})=${m}!$. Remplace, puis simplifie la fraction en tenant compte de $\frac{1}{2\cdot ${coefficient}^{${m + 1}}}$.`,
      ],
      safetyReply: String.raw`Je ne peux pas te donner la valeur finale. Avec $u=${coefficient}x^{2}$, écris $I$ comme un multiple de $\int_0^{+\infty}u^{${m}}e^{-u}\,\mathrm{d}u$, puis utilise $\Gamma(${m + 1})=${m}!$.`,
    });
  },
};
