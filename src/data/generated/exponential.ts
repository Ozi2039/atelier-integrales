import type { Problem } from '../problems';
import {
  approxText,
  arctanAnswer,
  buildGeneratedProblem,
  rationalAnswer,
  type GeneratedFamily,
} from './helpers';

/* ------------------------------------------------------------------ */
/* 11. ∫_0^∞ e^{-ax} cos(bx) dx = a/(a²+b²)                            */
/* ------------------------------------------------------------------ */

const expCosParams: number[][] = [];
for (let a = 2; a <= 40; a += 1) {
  for (let b = 2; b <= 40; b += 1) {
    if (a !== b) expCosParams.push([a, b]);
  }
}

export const expCosFamily: GeneratedFamily = {
  slug: 'exponentielle-cosinus',
  quota: 1000,
  params: expCosParams,
  build: (params, localIndex): Problem => {
    const [a, b] = params;
    const answer = rationalAnswer(BigInt(a), BigInt(a * a + b * b));
    const approx = answer.forbiddenForms.find((form) => /^\d/.test(form));

    return buildGeneratedProblem('exponentielle-cosinus', localIndex, {
      title: `Le cosinus amorti (${a} ; ${b})`,
      theme: 'Intégration par parties',
      difficulty: 2,
      statement: String.raw`\int_{0}^{\infty} e^{-${a}x}\cos(${b}x)\,\mathrm{d}x`,
      context: String.raw`L’exponentielle $e^{-${a}x}$ assure la convergence à l’infini. Deux méthodes classiques donnent le résultat : intégrer deux fois par parties pour obtenir une équation en $I$, ou écrire le cosinus comme la partie réelle d’une exponentielle complexe.`,
      tools: [
        String.raw`$e^{-${a}x}\cos(${b}x)=\operatorname{Re}\left(e^{(-${a}+i\,${b})x}\right)$.`,
        String.raw`Pour $\operatorname{Re}(z)<0$, $\int_0^{+\infty}e^{zx}\,\mathrm{d}x=-\frac{1}{z}$.`,
        String.raw`On peut aussi intégrer deux fois par parties et obtenir une équation pour $I$.`,
      ],
      pitfalls: [
        String.raw`Prendre la partie réelle de $-\frac{1}{-${a}+i\,${b}}$ sans simplifier d’abord en $\frac{${a}+i\,${b}}{${a * a + b * b}}$.`,
        String.raw`Oublier que la borne en $+\infty$ s’annule grâce à $e^{-${a}x}$, mais pas la borne en $0$.`,
      ],
      firstMove: String.raw`Écris $\cos(${b}x)$ comme la partie réelle de $e^{i\,${b}x}$, puis regroupe les deux exponentielles en une seule. Quelle intégrale de $e^{zx}$ sais-tu calculer ?`,
      finalAnswer: answer.finalAnswer,
      forbiddenForms: answer.forbiddenForms,
      idea: String.raw`Écrire $e^{-ax}\cos(bx)=\operatorname{Re}(e^{(-a+ib)x})$, intégrer l’exponentielle complexe, puis prendre la partie réelle de $-\frac{1}{-a+ib}=\frac{a+ib}{a^{2}+b^{2}}$.`,
      solutionOutline: [
        String.raw`Écrire $e^{-${a}x}\cos(${b}x)=\operatorname{Re}\left(e^{(-${a}+i\,${b})x}\right)$, donc $I=\operatorname{Re}\int_0^{+\infty}e^{(-${a}+i\,${b})x}\,\mathrm{d}x$.`,
        String.raw`$\int_0^{+\infty}e^{(-${a}+i\,${b})x}\,\mathrm{d}x=\left[\frac{e^{(-${a}+i\,${b})x}}{-${a}+i\,${b}}\right]_0^{+\infty}=-\frac{1}{-${a}+i\,${b}}=\frac{${a}+i\,${b}}{${a * a + b * b}}$.`,
        String.raw`La partie réelle vaut $${answer.finalAnswer}$, donc $I=${answer.finalAnswer}$.`,
        ...(approx ? [String.raw`Contrôle numérique : $I\approx ${approx}$.`] : []),
      ],
      hints: [
        String.raw`Regroupe $e^{-${a}x}\cos(${b}x)$ sous la forme de la partie réelle d’une seule exponentielle complexe.`,
        String.raw`Intègre $e^{(-${a}+i\,${b})x}$ entre $0$ et $+\infty$. Que vaut la borne en $+\infty$ ?`,
        String.raw`Simplifie $-\frac{1}{-${a}+i\,${b}}$ en multipliant par le conjugué, puis prends la partie réelle.`,
      ],
      safetyReply: String.raw`Je ne peux pas te donner la valeur finale. Écris $e^{-${a}x}\cos(${b}x)=\operatorname{Re}\left(e^{(-${a}+i\,${b})x}\right)$, puis calcule $\int_0^{+\infty}e^{(-${a}+i\,${b})x}\,\mathrm{d}x$. Quelle est la partie réelle du résultat ?`,
    });
  },
};

/* ------------------------------------------------------------------ */
/* 12. ∫_0^∞ e^{-ax} sin(bx) dx = b/(a²+b²)                            */
/* ------------------------------------------------------------------ */

const expSinParams: number[][] = [];
for (let a = 2; a <= 40; a += 1) {
  for (let b = 2; b <= 40; b += 1) {
    if (a !== b) expSinParams.push([a, b]);
  }
}

export const expSinFamily: GeneratedFamily = {
  slug: 'exponentielle-sinus',
  quota: 1000,
  params: expSinParams,
  build: (params, localIndex): Problem => {
    const [a, b] = params;
    const answer = rationalAnswer(BigInt(b), BigInt(a * a + b * b));
    const approx = answer.forbiddenForms.find((form) => /^\d/.test(form));

    return buildGeneratedProblem('exponentielle-sinus', localIndex, {
      title: `Le sinus amorti (${a} ; ${b})`,
      theme: 'Intégration par parties',
      difficulty: 2,
      statement: String.raw`\int_{0}^{\infty} e^{-${a}x}\sin(${b}x)\,\mathrm{d}x`,
      context: String.raw`Comme pour le cosinus amorti, l’exponentielle $e^{-${a}x}$ rend l’intégrale convergente à l’infini. Le sinus peut s’écrire comme la partie imaginaire d’une exponentielle complexe, ou s’intégrer deux fois par parties pour obtenir une équation en $I$.`,
      tools: [
        String.raw`$e^{-${a}x}\sin(${b}x)=\operatorname{Im}\left(e^{(-${a}+i\,${b})x}\right)$.`,
        String.raw`Pour $\operatorname{Re}(z)<0$, $\int_0^{+\infty}e^{zx}\,\mathrm{d}x=-\frac{1}{z}$.`,
        String.raw`On peut aussi intégrer deux fois par parties et obtenir une équation pour $I$.`,
      ],
      pitfalls: [
        String.raw`Prendre la partie imaginaire de $-\frac{1}{-${a}+i\,${b}}$ sans simplifier d’abord en $\frac{${a}+i\,${b}}{${a * a + b * b}}$.`,
        String.raw`Confondre avec le cas du cosinus : ici c’est la partie imaginaire qui compte, et elle fait intervenir $b$, pas $a$.`,
      ],
      firstMove: String.raw`Écris $\sin(${b}x)$ comme la partie imaginaire de $e^{i\,${b}x}$, puis regroupe les deux exponentielles en une seule. Quelle intégrale de $e^{zx}$ sais-tu calculer ?`,
      finalAnswer: answer.finalAnswer,
      forbiddenForms: answer.forbiddenForms,
      idea: String.raw`Écrire $e^{-ax}\sin(bx)=\operatorname{Im}(e^{(-a+ib)x})$, intégrer l’exponentielle complexe, puis prendre la partie imaginaire de $-\frac{1}{-a+ib}=\frac{a+ib}{a^{2}+b^{2}}$.`,
      solutionOutline: [
        String.raw`Écrire $e^{-${a}x}\sin(${b}x)=\operatorname{Im}\left(e^{(-${a}+i\,${b})x}\right)$, donc $I=\operatorname{Im}\int_0^{+\infty}e^{(-${a}+i\,${b})x}\,\mathrm{d}x$.`,
        String.raw`$\int_0^{+\infty}e^{(-${a}+i\,${b})x}\,\mathrm{d}x=\left[\frac{e^{(-${a}+i\,${b})x}}{-${a}+i\,${b}}\right]_0^{+\infty}=-\frac{1}{-${a}+i\,${b}}=\frac{${a}+i\,${b}}{${a * a + b * b}}$.`,
        String.raw`La partie imaginaire vaut $${answer.finalAnswer}$, donc $I=${answer.finalAnswer}$.`,
        ...(approx ? [String.raw`Contrôle numérique : $I\approx ${approx}$.`] : []),
      ],
      hints: [
        String.raw`Regroupe $e^{-${a}x}\sin(${b}x)$ sous la forme de la partie imaginaire d’une seule exponentielle complexe.`,
        String.raw`Intègre $e^{(-${a}+i\,${b})x}$ entre $0$ et $+\infty$. Que vaut la borne en $+\infty$ ?`,
        String.raw`Simplifie $-\frac{1}{-${a}+i\,${b}}$ en multipliant par le conjugué, puis prends la partie imaginaire.`,
      ],
      safetyReply: String.raw`Je ne peux pas te donner la valeur finale. Écris $e^{-${a}x}\sin(${b}x)=\operatorname{Im}\left(e^{(-${a}+i\,${b})x}\right)$, puis calcule $\int_0^{+\infty}e^{(-${a}+i\,${b})x}\,\mathrm{d}x$. Quelle est la partie imaginaire du résultat ?`,
    });
  },
};

/* ------------------------------------------------------------------ */
/* 13. ∫_0^∞ e^{-ax} sin(bx)/x dx = arctan(b/a)                        */
/* ------------------------------------------------------------------ */

const expSinOverXParams: number[][] = [];
for (let a = 2; a <= 40; a += 1) {
  for (let b = 2; b <= 40; b += 1) {
    if (a !== b) expSinOverXParams.push([a, b]);
  }
}

export const expSinOverXFamily: GeneratedFamily = {
  slug: 'sinus-sur-x',
  quota: 700,
  params: expSinOverXParams,
  build: (params, localIndex): Problem => {
    const [a, b] = params;
    const answer = arctanAnswer(b, a);
    const approx = approxText(Math.atan(b / a));

    return buildGeneratedProblem('sinus-sur-x', localIndex, {
      title: `Le sinus divisé par x (${a} ; ${b})`,
      theme: 'Paramètre et dérivée',
      difficulty: 3,
      statement: String.raw`\int_{0}^{\infty} e^{-${a}x}\frac{\sin(${b}x)}{x}\,\mathrm{d}x`,
      context: String.raw`En $0$, le quotient $\frac{\sin(${b}x)}{x}$ tend vers $${b}$ : la singularité est effaçable. En $+\infty$, le facteur $e^{-${a}x}$ assure la convergence. Le facteur $\frac{1}{x}$ gêne pour une primitive directe ; l’idée est d’introduire un paramètre qui disparaît quand on dérive.`,
      tools: [
        String.raw`Pour $t>0$, poser $F(t)=\int_0^{+\infty}e^{-tx}\frac{\sin(${b}x)}{x}\,\mathrm{d}x$. L’intégrale demandée est $F(${a})$.`,
        String.raw`Dériver sous le signe intégral : le facteur $x$ au dénominateur disparaît et $F'(t)=-\int_0^{+\infty}e^{-tx}\sin(${b}x)\,\mathrm{d}x$.`,
        String.raw`$\int_0^{+\infty}e^{-tx}\sin(${b}x)\,\mathrm{d}x=\frac{${b}}{t^{2}+${b}^{2}}$, et $F(t)\to0$ quand $t\to+\infty$.`,
      ],
      pitfalls: [
        String.raw`Oublier le signe moins en dérivant $e^{-tx}$ par rapport à $t$.`,
        String.raw`Ne pas vérifier la convergence en $0$ : $\frac{\sin(${b}x)}{x}\to${b}$, la singularité est effaçable.`,
        String.raw`Oublier que $F(+\infty)=0$ fixe la constante d’intégration.`,
      ],
      firstMove: String.raw`Pourquoi l’intégrale converge-t-elle en $0$ et en $+\infty$ ? Pose $F(t)$ et calcule $F'(t)$ : que devient le facteur $\frac{1}{x}$ ?`,
      finalAnswer: answer.finalAnswer,
      forbiddenForms: answer.forbiddenForms,
      idea: String.raw`La famille $F(t)=\int_0^\infty e^{-tx}\frac{\sin(bx)}{x}\,\mathrm{d}x$ vérifie $F'(t)=-\frac{b}{t^{2}+b^{2}}$ et $F(+\infty)=0$ ; on intègre alors $F'$ de $a$ à $+\infty$.`,
      solutionOutline: [
        String.raw`La convergence est acquise en $0$ (prolongement par $${b}$) et en $+\infty$ (majoration par $e^{-tx}$). Poser $F(t)=\int_0^{+\infty}e^{-tx}\frac{\sin(${b}x)}{x}\,\mathrm{d}x$ pour $t>0$ ; alors $I=F(${a})$ et $F(t)\to0$ quand $t\to+\infty$.`,
        String.raw`Dériver sous l’intégrale : $F'(t)=-\int_0^{+\infty}e^{-tx}\sin(${b}x)\,\mathrm{d}x=-\frac{${b}}{t^{2}+${b}^{2}}$.`,
        String.raw`Intégrer de $t$ à $+\infty$ avec $F(+\infty)=0$ : $F(t)=\int_t^{+\infty}\frac{${b}}{s^{2}+${b}^{2}}\,\mathrm{d}s=\left[\arctan\left(\frac{s}{${b}}\right)\right]_t^{+\infty}=\frac{\pi}{2}-\arctan\left(\frac{t}{${b}}\right)=\arctan\left(\frac{${b}}{t}\right)$.`,
        String.raw`Pour $t=${a}>0$, on obtient $I=\arctan\left(\frac{${b}}{${a}}\right)=${answer.finalAnswer}$.`,
        ...(approx ? [String.raw`Contrôle numérique : $I\approx ${approx}$.`] : []),
      ],
      hints: [
        String.raw`Le facteur $\frac{1}{x}$ gêne. Introduis $F(t)=\int_0^{+\infty}e^{-tx}\frac{\sin(${b}x)}{x}\,\mathrm{d}x$ : quelle opération sur $F$ fait disparaître ce facteur ?`,
        String.raw`Calcule $F'(t)$, puis utilise $\int_0^{+\infty}e^{-tx}\sin(${b}x)\,\mathrm{d}x=\frac{${b}}{t^{2}+${b}^{2}}$. Que vaut $F(t)$ quand $t\to+\infty$ ?`,
        String.raw`Intègre $F'$ de $t$ à $+\infty$ pour exprimer $F(t)$ avec une arctangente, puis évalue en $t=${a}$.`,
      ],
      safetyReply: String.raw`Je ne peux pas te donner la valeur finale. Définis $F(t)=\int_0^{+\infty}e^{-tx}\frac{\sin(${b}x)}{x}\,\mathrm{d}x$, calcule $F'(t)$, puis intègre $F'$ entre $t$ et $+\infty$ en utilisant $F(+\infty)=0$. Que vaut $F(${a})$ ?`,
    });
  },
};
