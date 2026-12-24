import type { Problem } from '../problems';
import {
  addApprox,
  buildGeneratedProblem,
  type GeneratedFamily,
} from './helpers';

/* ------------------------------------------------------------------ */
/* 9. ∫_0^∞ cos(bx)/(x²+a²) dx = (π/(2a)) e^{-ab}                     */
/* ------------------------------------------------------------------ */

const fourierCosParams: number[][] = [];
for (let a = 1; a <= 30; a += 1) {
  for (let b = 1; b <= 30; b += 1) {
    fourierCosParams.push([a, b]);
  }
}

export const fourierCosFamily: GeneratedFamily = {
  slug: 'fourier-cosinus',
  quota: 650,
  params: fourierCosParams,
  build: (params, localIndex): Problem => {
    const [a, b] = params;
    const product = a * b;
    const finalAnswer = String.raw`\frac{\pi}{${2 * a}}e^{-${product}}`;
    const forms = new Set<string>([
      finalAnswer,
      String.raw`\frac{\pi e^{-${product}}}{${2 * a}}`,
      String.raw`\pi e^{-${product}}/(${2 * a})`,
      String.raw`\frac{1}{${2 * a}}\pi e^{-${product}}`,
      String.raw`\frac{\pi}{${2 * a}e^{${product}}}`,
      `π/(${2 * a})e^{-${product}}`,
    ]);
    addApprox(forms, (Math.PI * Math.exp(-product)) / (2 * a));

    const cosArg = b === 1 ? String.raw`\cos x` : String.raw`\cos(${b}x)`;
    const expX = b === 1 ? String.raw`e^{ix}` : String.raw`e^{i\,${b}x}`;
    const expZ = b === 1 ? String.raw`e^{iz}` : String.raw`e^{i\,${b}z}`;
    const pole = a === 1 ? 'i' : String.raw`i\,${a}`;
    const twoPole = a === 1 ? '2i' : String.raw`2i\,${a}`;

    return buildGeneratedProblem('fourier-cosinus', localIndex, {
      title: `La transformée de Fourier (${a} ; ${b})`,
      theme: 'Intégrales de Fourier',
      difficulty: 3,
      statement: String.raw`\int_{0}^{\infty} \frac{${cosArg}}{x^{2}+${a * a}}\,\mathrm{d}x`,
      context: String.raw`L’intégrande est pair et fait penser à une transformée de Fourier. On note $a=${a}$ et $b=${b}$, de sorte que le dénominateur est $x^{2}+a^{2}=x^{2}+${a * a}$. Le calcul se fait par le théorème des résidus, en refermant le contour dans le demi-plan supérieur ; le pôle utile est $z=${pole}$.`,
      tools: [
        String.raw`$x\mapsto -x$ laisse $${cosArg}$ et $x^{2}+${a * a}$ inchangés : l’intégrale sur $[0,+\infty[$ est la moitié de celle sur $\mathbb{R}$.`,
        String.raw`Prolonger $${cosArg}$ en $\operatorname{Re}(${expZ})$ et fermer le contour dans le demi-plan supérieur (lemme de Jordan).`,
        String.raw`Le seul pôle à l’intérieur est $z=${pole}$ ; il faut calculer le résidu de $\frac{${expZ}}{z^{2}+${a * a}}$ en ce point.`,
      ],
      pitfalls: [
        String.raw`Ne pas oublier de diviser par $2$ : l’intégrale demandée porte sur $[0,+\infty[$, pas sur $\mathbb{R}$.`,
        String.raw`Choisir le pôle $-${pole}$ : pour $b>0$, c’est $+${pole}$ qui se trouve dans le demi-plan supérieur.`,
      ],
      firstMove: String.raw`L’intégrande est pair. Que vaut l’intégrale sur $\mathbb{R}$ par rapport à celle demandée ? Quel pôle du dénominateur se trouve dans le demi-plan supérieur ?`,
      finalAnswer,
      forbiddenForms: [...forms],
      idea: String.raw`Calculer $\int_{-\infty}^{+\infty}\frac{e^{ibx}}{x^{2}+a^{2}}\,\mathrm{d}x$ par le théorème des résidus au pôle $ia$, prendre la partie réelle, puis diviser par $2$.`,
      solutionOutline: [
        String.raw`Par parité, $I=\frac12\operatorname{Re}\int_{-\infty}^{+\infty}\frac{${expX}}{x^{2}+${a * a}}\,\mathrm{d}x$.`,
        String.raw`Le contour du demi-plan supérieur entoure le seul pôle $z=${pole}$, de résidu $\operatorname{Res}_{z=${pole}}\frac{${expZ}}{z^{2}+${a * a}}=\frac{e^{-${product}}}{${twoPole}}$.`,
        String.raw`Le théorème des résidus donne $\int_{-\infty}^{+\infty}\frac{${expX}}{x^{2}+${a * a}}\,\mathrm{d}x=2\pi i\cdot\frac{e^{-${product}}}{${twoPole}}=\frac{\pi}{${a}}e^{-${product}}$.`,
        String.raw`La partie réelle est déjà réelle, puis on divise par $2$ : $I=${finalAnswer}$.`,
      ],
      hints: [
        String.raw`L’intégrande est pair : comment l’intégrale sur $[0,+\infty[$ se relie-t-elle à celle sur $\mathbb{R}$ ?`,
        String.raw`Prolonge $${cosArg}$ en la partie réelle de $${expZ}$ et ferme le contour dans le demi-plan supérieur. Le pôle $z=${pole}$ est-il à l’intérieur ?`,
        String.raw`Calcule le résidu en $z=${pole}$ : $\frac{e^{-${product}}}{${twoPole}}$. Multiplie par $2\pi i$, puis divise par $2$ pour revenir à la demi-droite.`,
      ],
      safetyReply: String.raw`Je ne peux pas te donner la valeur finale. Calcule le résidu de $\frac{${expZ}}{z^{2}+${a * a}}$ en $z=${pole}$, multiplie par $2\pi i$, prends la partie réelle, puis divise par $2$.`,
    });
  },
};

/* ------------------------------------------------------------------ */
/* 10. ∫_0^∞ x sin(bx)/(x²+a²) dx = (π/2) e^{-ab}                     */
/* ------------------------------------------------------------------ */

const fourierSinParams: number[][] = [];
for (let a = 1; a <= 30; a += 1) {
  for (let b = 1; b <= 30; b += 1) {
    fourierSinParams.push([a, b]);
  }
}

export const fourierSinFamily: GeneratedFamily = {
  slug: 'fourier-sinus',
  quota: 650,
  params: fourierSinParams,
  build: (params, localIndex): Problem => {
    const [a, b] = params;
    const product = a * b;
    const finalAnswer = String.raw`\frac{\pi}{2}e^{-${product}}`;
    const forms = new Set<string>([
      finalAnswer,
      String.raw`\frac{\pi e^{-${product}}}{2}`,
      String.raw`\pi e^{-${product}}/2`,
      String.raw`\frac{1}{2}\pi e^{-${product}}`,
      String.raw`\frac{\pi}{2e^{${product}}}`,
      `(π/2)e^{-${product}}`,
    ]);
    addApprox(forms, (Math.PI / 2) * Math.exp(-product));

    const sinArg = b === 1 ? String.raw`\sin x` : String.raw`\sin(${b}x)`;
    const expX = b === 1 ? String.raw`e^{ix}` : String.raw`e^{i\,${b}x}`;
    const expZ = b === 1 ? String.raw`e^{iz}` : String.raw`e^{i\,${b}z}`;
    const pole = a === 1 ? 'i' : String.raw`i\,${a}`;
    const twoPole = a === 1 ? '2i' : String.raw`2i\,${a}`;

    return buildGeneratedProblem('fourier-sinus', localIndex, {
      title: `Le sinus et son pôle (${a} ; ${b})`,
      theme: 'Intégrales de Fourier',
      difficulty: 3,
      statement: String.raw`\int_{0}^{\infty} \frac{x${sinArg}}{x^{2}+${a * a}}\,\mathrm{d}x`,
      context: String.raw`On note $a=${a}$ et $b=${b}$. Le facteur $x$ au numérateur change tout par rapport à la transformée en cosinus : l’intégrande reste pair, mais c’est cette fois la partie imaginaire d’une exponentielle complexe qu’il faut suivre. Le théorème des résidus s’applique au pôle $z=${pole}$.`,
      tools: [
        String.raw`L’intégrande $x${sinArg}/(x^{2}+${a * a})$ est pair : l’intégrale sur $[0,+\infty[$ vaut la moitié de celle sur $\mathbb{R}$.`,
        String.raw`Écrire $${sinArg}=\operatorname{Im}(${expX})$ et considérer $\int_{\mathbb{R}}\frac{z${expZ}}{z^{2}+${a * a}}\,\mathrm{d}z$.`,
        String.raw`Seul le pôle $z=${pole}$ est dans le demi-plan supérieur ; calculer le résidu de $\frac{z${expZ}}{z^{2}+${a * a}}$ en ce point.`,
      ],
      pitfalls: [
        String.raw`Prendre la partie réelle au lieu de la partie imaginaire : $x${sinArg}$ est la partie imaginaire de $x${expX}$.`,
        String.raw`Oublier le facteur $\frac12$ entre la droite réelle et la demi-droite.`,
        String.raw`Le numérateur $z$ modifie le résidu : il ne faut pas réutiliser celui du cas avec $\cos$.`,
      ],
      firstMove: String.raw`L’intégrande est pair. Écris $${sinArg}=\operatorname{Im}(${expX})$ : quelle fonction complexe faut-il intégrer sur $\mathbb{R}$ ?`,
      finalAnswer,
      forbiddenForms: [...forms],
      idea: String.raw`Calculer $\int_{\mathbb{R}}\frac{z e^{ibz}}{z^{2}+a^{2}}\,\mathrm{d}z$ par le résidu en $z=ia$, prendre la partie imaginaire, puis diviser par $2$.`,
      solutionOutline: [
        String.raw`Par parité, $I=\frac12\operatorname{Im}\int_{-\infty}^{+\infty}\frac{z${expZ}}{z^{2}+${a * a}}\,\mathrm{d}z$.`,
        String.raw`En $z=${pole}$, le résidu vaut $\frac{${pole}\,${expZ}}{${twoPole}}=\frac{e^{-${product}}}{2}$ : le facteur ${pole} se simplifie.`,
        String.raw`Le théorème des résidus donne $\int_{-\infty}^{+\infty}\frac{z${expZ}}{z^{2}+${a * a}}\,\mathrm{d}z=2\pi i\cdot\frac{e^{-${product}}}{2}=i\pi e^{-${product}}$.`,
        String.raw`Sa partie imaginaire vaut $\pi e^{-${product}}$, puis on divise par $2$ : $I=${finalAnswer}$.`,
      ],
      hints: [
        String.raw`L’intégrande est pair : relie l’intégrale sur $[0,+\infty[$ à celle sur $\mathbb{R}$. Quelle fonction complexe a pour partie imaginaire $x${sinArg}/(x^{2}+${a * a})$ ?`,
        String.raw`Dans le demi-plan supérieur, seul le pôle $z=${pole}$ compte. Calcule le résidu de $\frac{z${expZ}}{z^{2}+${a * a}}$ en ce point.`,
        String.raw`Multiplie le résidu par $2\pi i$, prends la partie imaginaire, puis divise par $2$ pour revenir à la demi-droite.`,
      ],
      safetyReply: String.raw`Je ne peux pas te donner la valeur finale. Calcule le résidu de $\frac{z${expZ}}{z^{2}+${a * a}}$ en $z=${pole}$, déduis-en l’intégrale sur $\mathbb{R}$, prends la partie imaginaire, puis divise par $2$.`,
    });
  },
};
