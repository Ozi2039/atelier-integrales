import type { Problem } from '../problems';
import {
  buildGeneratedProblem,
  doubleFact,
  fact,
  halfTex,
  piRationalAnswer,
  rationalAnswer,
  trigPower,
  xPower,
  type GeneratedFamily,
} from './helpers';

/* ------------------------------------------------------------------ */
/* 1. ∫_0^{π/2} sin^m x cos^n x dx                                     */
/* ------------------------------------------------------------------ */

const betaTrigParams: number[][] = [];
for (let m = 1; m <= 30; m += 1) {
  for (let n = 1; n <= 30; n += 1) {
    if (m === 1 && n === 1) continue;
    betaTrigParams.push([m, n]);
  }
}

export const betaTrigFamily: GeneratedFamily = {
  slug: 'beta-trig',
  quota: 800,
  params: betaTrigParams,
  build: (params, localIndex): Problem => {
    const [m, n] = params;
    const bothEven = m % 2 === 0 && n % 2 === 0;
    const numerator = doubleFact(m - 1) * doubleFact(n - 1);
    const denominator = doubleFact(m + n);
    const answer = bothEven
      ? piRationalAnswer(numerator, 2n * denominator)
      : rationalAnswer(numerator, denominator);
    const p = halfTex(m);
    const q = halfTex(n);
    const parityLine = bothEven
      ? String.raw`Ici $p$ et $q$ sont des demi-entiers. On peut écrire $I=\frac{\pi}{2}\cdot\frac{(m-1)!!(n-1)!!}{(m+n)!!}$ avec $m=${m}$ et $n=${n}$, puis simplifier.`
      : String.raw`Ici au moins l’un des deux exposants est impair, donc $p$ ou $q$ est entier : les racines de $\pi$ s’éliminent. On peut écrire $I=\frac{(m-1)!!(n-1)!!}{(m+n)!!}$ avec $m=${m}$ et $n=${n}$.`;
    const thirdHint = bothEven
      ? String.raw`Utilise $\Gamma(k+\frac12)=\frac{(2k)!\sqrt{\pi}}{4^k k!}$ : les $\sqrt{\pi}$ se simplifient et un facteur $\pi$ apparaît. Simplifie la fraction restante.`
      : String.raw`Utilise $\Gamma(k+1)=k!$ : les racines de $\pi$ disparaissent. Simplifie la fraction de factorielles restante.`;
    const approx = answer.forbiddenForms.find((form) => /^\d/.test(form));

    return buildGeneratedProblem('beta-trig', localIndex, {
      title: `Le quart de tour en puissances (${m} ; ${n})`,
      theme: 'Fonctions bêta et gamma',
      difficulty: m + n <= 5 ? 1 : m + n <= 12 ? 2 : 3,
      statement: String.raw`\int_{0}^{\pi/2} ${trigPower('sin', m)}${trigPower('cos', n)}\,\mathrm{d}x`,
      context: String.raw`L’intégrale porte sur le quart de tour $[0,\pi/2]$ et mélange deux puissances pures : $${trigPower('sin', m)}$ et $${trigPower('cos', n)}$. L’intégrande reste continu sur tout l’intervalle : aucune difficulté de convergence. La forme est exactement celle de la fonction bêta, qui traite ces puissances en une seule formule.`,
      tools: [
        String.raw`Écrire $${trigPower('sin', m)}${trigPower('cos', n)}=\sin^{2p-1}x\cos^{2q-1}x$ avec $p=${p}$ et $q=${q}$.`,
        String.raw`$\int_0^{\pi/2}\sin^{2p-1}x\cos^{2q-1}x\,dx=\frac12 B(p,q)$.`,
        String.raw`$B(p,q)=\frac{\Gamma(p)\Gamma(q)}{\Gamma(p+q)}$, avec $\Gamma(k+1)=k!$ et, pour un entier $k\ge0$, $\Gamma(k+\frac12)=\frac{(2k)!\sqrt{\pi}}{4^k k!}$.`,
      ],
      pitfalls: [
        String.raw`Ne pas chercher une primitive terme à terme : c’est la formule bêta qui fait tout le travail.`,
        String.raw`Le facteur $\frac12$ de la formule bêta ne doit pas être oublié.`,
      ],
      firstMove: String.raw`Pose $p=${p}$ et $q=${q}$ pour écrire l’intégrande sous la forme $\sin^{2p-1}x\cos^{2q-1}x$. Quelle formule bêta peux-tu alors appliquer ?`,
      finalAnswer: answer.finalAnswer,
      forbiddenForms: answer.forbiddenForms,
      idea: String.raw`Écrire les exposants comme $2p-1$ et $2q-1$ ramène l’intégrale à $\frac12 B(p,q)$ ; les formules de $\Gamma$ donnent ensuite le résultat exact.`,
      solutionOutline: [
        String.raw`Poser $p=${p}$ et $q=${q}$ : $I=\frac12 B(p,q)=\frac{\Gamma(p)\Gamma(q)}{2\Gamma(p+q)}$.`,
        parityLine,
        String.raw`Après simplification, on obtient $${answer.finalAnswer}$.`,
        ...(approx ? [String.raw`Contrôle numérique : $I\approx ${approx}$.`] : []),
      ],
      hints: [
        String.raw`Compare l’intégrande à la forme bêta $\sin^{2p-1}x\cos^{2q-1}x$. Quels $p$ et $q$ donnent les exposants ${m} et ${n}$ ?`,
        String.raw`Avec ces $p$ et $q$, écris $I=\frac12 B(p,q)$, puis remplace $B$ par $\frac{\Gamma(p)\Gamma(q)}{\Gamma(p+q)}$. Les arguments sont-ils entiers ou demi-entiers ?`,
        thirdHint,
      ],
      safetyReply: String.raw`Je ne peux pas te donner la valeur finale. Écris $I=\frac12 B(p,q)$ avec $p=${p}$ et $q=${q}$, puis remplace $B(p,q)$ par $\frac{\Gamma(p)\Gamma(q)}{\Gamma(p+q)}$. Que vaut ce quotient selon la parité de $p$ et $q$ ?`,
    });
  },
};

/* ------------------------------------------------------------------ */
/* 2. ∫_0^1 x^{a-1} (1-x)^{b-1} dx                                     */
/* ------------------------------------------------------------------ */

const betaSegmentParams: number[][] = [];
for (let a = 2; a <= 41; a += 1) {
  for (let b = a + 1; b <= 41; b += 1) {
    betaSegmentParams.push([a, b]);
  }
}

export const betaSegmentFamily: GeneratedFamily = {
  slug: 'beta-segment',
  quota: 650,
  params: betaSegmentParams,
  build: (params, localIndex): Problem => {
    const [a, b] = params;
    const answer = rationalAnswer(fact(a - 1) * fact(b - 1), fact(a + b - 1));
    const approx = answer.forbiddenForms.find((form) => /^\d/.test(form));

    return buildGeneratedProblem('beta-segment', localIndex, {
      title: `La bêta du segment (${a} ; ${b})`,
      theme: 'Fonctions bêta et gamma',
      difficulty: 2,
      statement: String.raw`\int_{0}^{1} ${xPower(a - 1)}(1-x)${b - 1 === 1 ? '' : `^{${b - 1}}`}\,\mathrm{d}x`,
      context: String.raw`Sur le segment $[0,1]$, l’intégrande combine $${xPower(a - 1)}$ et $(1-x)^{${b - 1}}$. Les deux exposants sont des entiers positifs, donc l’intégrande est continu et l’intégrale converge. La forme est exactement celle de la fonction bêta.`,
      tools: [
        String.raw`$\int_0^1 x^{u-1}(1-x)^{v-1}\,dx=B(u,v)$.`,
        String.raw`$B(u,v)=\frac{\Gamma(u)\Gamma(v)}{\Gamma(u+v)}$.`,
        String.raw`Pour un entier $n\ge0$, $\Gamma(n+1)=n!$.`,
      ],
      pitfalls: [
        String.raw`Les factorielles portent sur $a-1$ et $b-1$, pas sur $a$ et $b$.`,
        String.raw`Ne pas oublier que $\Gamma(a+b)=(a+b-1)!$.`,
      ],
      firstMove: String.raw`Reconnais la forme $\int_0^1 x^{u-1}(1-x)^{v-1}\,dx$. Quels $u$ et $v$ choisis-tu ici ?`,
      finalAnswer: answer.finalAnswer,
      forbiddenForms: answer.forbiddenForms,
      idea: String.raw`Reconnaître $B(a,b)$ puis remplacer $B$ par $\frac{\Gamma(a)\Gamma(b)}{\Gamma(a+b)}$ et utiliser $\Gamma(n+1)=n!$.`,
      solutionOutline: [
        String.raw`Reconnaître la forme bêta avec $u=${a}$ et $v=${b}$.`,
        String.raw`$I=B(${a},${b})=\frac{\Gamma(${a})\Gamma(${b})}{\Gamma(${a + b})}$.`,
        String.raw`Comme les arguments sont des entiers, $\Gamma(n+1)=n!$ donne $I=\frac{${a - 1}!\,${b - 1}!}{${a + b - 1}!}=${answer.finalAnswer}$.`,
        ...(approx ? [String.raw`Contrôle numérique : $I\approx ${approx}$.`] : []),
      ],
      hints: [
        String.raw`Compare les exposants de l’intégrande à $u-1$ et $v-1$. Que valent $u$ et $v$ ?`,
        String.raw`Écris $I=B(${a},${b})$, puis remplace $B$ par $\frac{\Gamma(${a})\Gamma(${b})}{\Gamma(${a + b})}$.`,
        String.raw`Utilise $\Gamma(n+1)=n!$ pour transformer chaque terme en factorielle, puis simplifie la fraction.`,
      ],
      safetyReply: String.raw`Je ne peux pas te donner la valeur finale. Écris $I=B(${a},${b})$, puis remplace $B$ par $\frac{\Gamma(${a})\Gamma(${b})}{\Gamma(${a + b})}$. Que vaut chaque terme avec la relation $\Gamma(n+1)=n!$ ?`,
    });
  },
};

/* ------------------------------------------------------------------ */
/* 3. ∫_0^1 x^{kb-1} (1-x^b)^c dx                                      */
/* ------------------------------------------------------------------ */

const betaPowerParams: number[][] = [];
for (let k = 2; k <= 14; k += 1) {
  for (let c = 2; c <= 14; c += 1) {
    for (let b = 2; b <= 8; b += 1) {
      betaPowerParams.push([k, c, b]);
    }
  }
}

export const betaPowerFamily: GeneratedFamily = {
  slug: 'beta-power',
  quota: 950,
  params: betaPowerParams,
  build: (params, localIndex): Problem => {
    const [k, c, b] = params;
    const exponent = k * b - 1;
    const answer = rationalAnswer(
      fact(k - 1) * fact(c),
      BigInt(b) * fact(k + c),
    );
    const approx = answer.forbiddenForms.find((form) => /^\d/.test(form));

    return buildGeneratedProblem('beta-power', localIndex, {
      title: `La puissance cachée (${k} ; ${c} ; ${b})`,
      theme: 'Changement de variable',
      difficulty: 2,
      statement: String.raw`\int_{0}^{1} x^{${exponent}}\left(1-x^{${b}}\right)^{${c}}\,\mathrm{d}x`,
      context: String.raw`La borne supérieure vaut $1$ et le facteur $(1-x^{${b}})$ invite à poser $u=x^{${b}}$. L’exposant $x^{${exponent}}$ est choisi pour que $x^{${b}-1}\,\mathrm{d}x$ se transforme sans effort.`,
      tools: [
        String.raw`$u=x^{${b}}$ donne $x^{${b}-1}\,\mathrm{d}x=\frac{1}{${b}}\,\mathrm{d}u$ et $x^{${exponent}}\,\mathrm{d}x=\frac{1}{${b}}u^{${k - 1}}\,\mathrm{d}u$.`,
        String.raw`Les bornes restent $0$ et $1$ ; l’intégrale devient $\frac{1}{${b}}\int_0^1 u^{${k - 1}}(1-u)^{${c}}\,\mathrm{d}u$.`,
        String.raw`Reconnaître $B(${k},${c + 1})=\frac{(${k - 1})!\,${c}!}{(${k + c})!}$.`,
      ],
      pitfalls: [
        String.raw`Ne pas oublier le facteur $\frac{1}{${b}}$ venant de $\mathrm{d}u=${b}x^{${b}-1}\,\mathrm{d}x$.`,
        String.raw`L’exposant de $u$ est $${k - 1}$, pas $${k}$ : vérifie que $x^{${exponent}}=x^{${b}-1}\cdot (x^{${b}})^{${k - 1}}$.`,
      ],
      firstMove: String.raw`Pose $u=x^{${b}}$. Réécris $x^{${exponent}}$ comme $x^{${b}-1}(x^{${b}})^{${k - 1}}$, puis remplace tout par $u$.`,
      finalAnswer: answer.finalAnswer,
      forbiddenForms: answer.forbiddenForms,
      idea: String.raw`Le changement $u=x^b$ ramène l’intégrale à $\frac1b\int_0^1 u^{k-1}(1-u)^c\,du=\frac1b B(k,c+1)$.`,
      solutionOutline: [
        String.raw`Poser $u=x^{${b}}$, donc $\mathrm{d}u=${b}x^{${b}-1}\,\mathrm{d}x$ ; les bornes restent $0$ et $1$.`,
        String.raw`$x^{${exponent}}\,\mathrm{d}x=x^{${b}-1}(x^{${b}})^{${k - 1}}\,\mathrm{d}x=\frac{1}{${b}}u^{${k - 1}}\,\mathrm{d}u$, d’où $I=\frac{1}{${b}}\int_0^1 u^{${k - 1}}(1-u)^{${c}}\,\mathrm{d}u$.`,
        String.raw`Reconnaître $I=\frac{1}{${b}}B(${k},${c + 1})=\frac{(${k - 1})!\,${c}!}{${b}\cdot ${k + c}!}=${answer.finalAnswer}$.`,
        ...(approx ? [String.raw`Contrôle numérique : $I\approx ${approx}$.`] : []),
      ],
      hints: [
        String.raw`Le facteur $(1-x^{${b}})$ suggère $u=x^{${b}}$. Que devient $x^{${b}-1}\,\mathrm{d}x$, et que devient $x^{${exponent}}$ ?`,
        String.raw`Après substitution, tu obtiens $\frac{1}{${b}}\int_0^1 u^{${k - 1}}(1-u)^{${c}}\,\mathrm{d}u$. À quelle fonction spéciale cela te fait-il penser ?`,
        String.raw`Écris $\frac{1}{${b}}B(${k},${c + 1})$ avec des factorielles, puis simplifie sans oublier le facteur $\frac{1}{${b}}$.`,
      ],
      safetyReply: String.raw`Je ne peux pas te donner la valeur finale. Avec $u=x^{${b}}$, écris $x^{${exponent}}\,\mathrm{d}x$ en fonction de $u$ et de $\mathrm{d}u$. Quelle intégrale bêta reste-t-il, sans oublier le facteur $\frac{1}{${b}}$ ?`,
    });
  },
};

/* ------------------------------------------------------------------ */
/* 4. ∫_0^∞ x^{kb-1} / (1+x^b)^{k+m} dx                                */
/* ------------------------------------------------------------------ */

const betaInfinityParams: number[][] = [];
for (let k = 2; k <= 12; k += 1) {
  for (let m = 2; m <= 12; m += 1) {
    for (let b = 2; b <= 8; b += 1) {
      betaInfinityParams.push([k, m, b]);
    }
  }
}

export const betaInfinityFamily: GeneratedFamily = {
  slug: 'beta-infinity',
  quota: 300,
  params: betaInfinityParams,
  build: (params, localIndex): Problem => {
    const [k, m, b] = params;
    const exponent = k * b - 1;
    const answer = rationalAnswer(
      fact(k - 1) * fact(m - 1),
      BigInt(b) * fact(k + m - 1),
    );
    const approx = answer.forbiddenForms.find((form) => /^\d/.test(form));

    return buildGeneratedProblem('beta-infinity', localIndex, {
      title: `La bêta à l’infini (${k} ; ${m} ; ${b})`,
      theme: 'Fonctions bêta et gamma',
      difficulty: 3,
      statement: String.raw`\int_{0}^{\infty} \frac{x^{${exponent}}}{\left(1+x^{${b}}\right)^{${k + m}}}\,\mathrm{d}x`,
      context: String.raw`L’intégrale est impropre aux deux bornes, mais converge : en $0$, l’intégrande se comporte comme $x^{${exponent}}$ ; en $+\infty$, comme $x^{-${b * m + 1}}$. Deux changements de variable successifs la ramènent à une intégrale bêta ordinaire.`,
      tools: [
        String.raw`Poser $u=x^{${b}}$ : $x^{${exponent}}\,\mathrm{d}x=\frac{1}{${b}}u^{${k - 1}}\,\mathrm{d}u$, et les bornes restent $0$ et $+\infty$.`,
        String.raw`Avec $t=\frac{u}{1+u}$, l’intégrale $\int_0^{+\infty}\frac{u^{${k - 1}}}{(1+u)^{${k + m}}}\,\mathrm{d}u$ devient $\int_0^1 t^{${k - 1}}(1-t)^{${m - 1}}\,\mathrm{d}t$.`,
        String.raw`Reconnaître $B(${k},${m})=\frac{(${k - 1})!\,(${m - 1})!}{(${k + m - 1})!}$.`,
      ],
      pitfalls: [
        String.raw`Oublier le facteur $\frac{1}{${b}}$ après le changement $u=x^{${b}}$.`,
        String.raw`Se tromper dans le second changement de variable : les bornes deviennent $0$ et $1$, et le jacobien est $(1-t)^{-2}$.`,
      ],
      firstMove: String.raw`Pose $u=x^{${b}}$. Que devient $x^{${exponent}}\,\mathrm{d}x$ ? Quelle intégrale bêta reconnais-tu ensuite ?`,
      finalAnswer: answer.finalAnswer,
      forbiddenForms: answer.forbiddenForms,
      idea: String.raw`Deux changements de variable, $u=x^b$ puis $t=\frac{u}{1+u}$, ramènent l’intégrale à $\frac1b\int_0^1 t^{k-1}(1-t)^{m-1}\,\mathrm{d}t=\frac1b B(k,m)$.`,
      solutionOutline: [
        String.raw`Poser $u=x^{${b}}$, $\mathrm{d}u=${b}x^{${b}-1}\,\mathrm{d}x$ : $I=\frac{1}{${b}}\int_0^{+\infty}\frac{u^{${k - 1}}}{(1+u)^{${k + m}}}\,\mathrm{d}u$.`,
        String.raw`Poser $t=\frac{u}{1+u}$, $u=\frac{t}{1-t}$, $\mathrm{d}u=\frac{\mathrm{d}t}{(1-t)^2}$ : $I=\frac{1}{${b}}\int_0^1 t^{${k - 1}}(1-t)^{${m - 1}}\,\mathrm{d}t=\frac{1}{${b}}B(${k},${m})$.`,
        String.raw`$B(${k},${m})=\frac{(${k - 1})!\,(${m - 1})!}{(${k + m - 1})!}$, donc $I=\frac{(${k - 1})!\,(${m - 1})!}{${b}\cdot ${k + m - 1}!}=${answer.finalAnswer}$.`,
        ...(approx ? [String.raw`Contrôle numérique : $I\approx ${approx}$.`] : []),
      ],
      hints: [
        String.raw`Le dénominateur $(1+x^{${b}})$ et l’exposant $x^{${exponent}}$ suggèrent $u=x^{${b}}$. Écris $x^{${exponent}}\,\mathrm{d}x$ en fonction de $u$.`,
        String.raw`Tu obtiens $\frac{1}{${b}}\int_0^{+\infty}\frac{u^{${k - 1}}}{(1+u)^{${k + m}}}\,\mathrm{d}u$. Le changement $t=\frac{u}{1+u}$ ramène les bornes à $[0,1]$. Quelle intégrale bêta apparaît ?`,
        String.raw`Reconnais $B(${k},${m})$ et remplace-le par $\frac{(${k - 1})!\,(${m - 1})!}{(${k + m - 1})!}$. Sans oublier le facteur $\frac{1}{${b}}$, simplifie la fraction.`,
      ],
      safetyReply: String.raw`Je ne peux pas te donner la valeur finale. Après $u=x^{${b}}$, tu obtiens $\frac{1}{${b}}\int_0^{+\infty}\frac{u^{${k - 1}}}{(1+u)^{${k + m}}}\,\mathrm{d}u$. Pose $t=\frac{u}{1+u}$ et reconnais une intégrale bêta.`,
    });
  },
};
