export type Difficulty = 1 | 2 | 3;

export interface Problem {
  id: string;
  title: string;
  theme: string;
  difficulty: Difficulty;
  /** KaTeX for the integral itself. Rendered in display mode. */
  statement: string;
  /** Optional precision shown under the integral, e.g. "pour b > 0". */
  precision?: string;
  context: string;
  tools: string[];
  pitfalls: string[];
  firstMove: string;
  /** Exact final value. Sent to the model as forbidden, never rendered in the UI. */
  finalAnswer: string;
  /**
   * Exact forms and decimal approximations that must never appear in a tutor
   * reply. Every string here is both listed in the system prompt and checked
   * by the client-side leak guard.
   */
  forbiddenForms: string[];
  /** Extra guard patterns for values that cannot be matched as plain text (e.g. zero). */
  leakPatterns?: RegExp[];
  idea: string;
  solutionOutline: string[];
  hints: [string, string, string];
  /** Safe tutor message used if a model reply is blocked by the leak guard. */
  safetyReply: string;
}

export const PROBLEMS: Problem[] = [
  {
    id: 'fraction-qui-se-retourne',
    title: 'La fraction qui se retourne',
    theme: 'Symétrie',
    difficulty: 1,
    statement: '\\int_{0}^{\\pi/2} \\frac{\\mathrm{d}x}{1+\\tan^{a} x}',
    precision: 'pour tout réel a',
    context:
      'Un paramètre $a$ apparaît dans l’intégrale, mais la valeur cherchée ne dépend pas de lui. Avant de calculer quoi que ce soit, observe l’intervalle et le rôle de $\\tan x$.',
    tools: [
      'Les bornes $0$ et $\\pi/2$ se répondent sous la transformation $x \\mapsto \\pi/2 - x$.',
      'La relation entre $\\tan x$ et $\\tan(\\pi/2 - x)$.',
      'L’idée d’additionner deux écritures d’une même intégrale.',
    ],
    pitfalls: [
      'Chercher une primitive de $1/(1+\\tan^{a} x)$ : elle n’a pas de forme simple pour $a$ quelconque.',
      'Oublier que $\\tan(\\pi/2 - x) = 1/\\tan x$, et non $-\\tan x$.',
    ],
    firstMove:
      'Posons $I$ pour cette intégrale. Que devient $I$ si tu effectues le changement de variable $x = \\pi/2 - u$ ? Écris la nouvelle intégrale sans chercher à la calculer.',
    finalAnswer: '\\frac{\\pi}{4}',
    forbiddenForms: [
      '\\frac{\\pi}{4}',
      '\\frac{1}{4}\\pi',
      '\\pi/4',
      'π/4',
      'π sur 4',
      '0.785',
    ],
    idea: 'La symétrie $x \\mapsto \\pi/2 - x$ transforme $\\tan x$ en $1/\\tan x$ et fait apparaître le complément à 1 de l’intégrande.',
    solutionOutline: [
      'Poser $I=\\int_0^{\\pi/2} \\frac{dx}{1+\\tan^a x}$.',
      'Changement de variable $x=\\pi/2-u$ : les bornes redeviennent $0$ et $\\pi/2$, $dx=-du$, et $\\tan(\\pi/2-u)=\\cot u=1/\\tan u$. Donc $I=\\int_0^{\\pi/2}\\frac{\\tan^a u}{1+\\tan^a u}\\,du$.',
      'Additionner les deux écritures : $2I=\\int_0^{\\pi/2}\\frac{1+\\tan^a u}{1+\\tan^a u}\\,du=\\int_0^{\\pi/2}du=\\pi/2$.',
      'Conclure $I=\\pi/4$. Le résultat est valable pour tout $a$ réel (y compris $a=0$, par continuité).',
    ],
    hints: [
      'L’intervalle $[0,\\pi/2]$ possède une symétrie naturelle. Quelle transformation échange ses deux bornes ?',
      'Avec $x \\mapsto \\pi/2 - x$, regarde séparément ce que devient $\\tan x$. Réexprime ensuite $I$ en gardant la même variable muette.',
      'Additionne l’expression de départ de $I$ et sa version transformée. Mets les deux fractions sur un dénominateur commun : quelque chose de très simple devrait rester.',
    ],
    safetyReply:
      'Je ne peux pas te donner la valeur finale : c’est l’étape que tu dois trouver. Reprends l’addition de $I$ avec sa version transformée. Que devient la fraction quand tu mets les deux expressions sur un même dénominateur ?',
  },
  {
    id: 'logarithme-au-denominateur',
    title: 'Le logarithme au dénominateur',
    theme: 'Paramètre caché',
    difficulty: 1,
    statement: '\\int_{0}^{1} \\frac{x-1}{\\ln x}\\,\\mathrm{d}x',
    context:
      'La singularité en $x=1$ est trompeuse : elle est effaçable. Le vrai déclic vient du lien entre $1/\\ln x$ et une dérivée par rapport à un exposant.',
    tools: [
      'Écrire $x^{t}=e^{t\\ln x}$ et dériver par rapport à $t$.',
      'Reconnaître $(x-1)/\\ln x$ comme une intégrale en $t$.',
      'Le théorème fondamental pour reconstruire $F(1)$ à partir de $F(0)$.',
    ],
    pitfalls: [
      'Tenter une intégration par parties directe : le logarithme au dénominateur ne s’intègre pas facilement.',
      'Traiter $x=1$ comme une divergence alors que la limite y est finie.',
    ],
    firstMove:
      'Pour un paramètre $t$, compare la dérivée de $x^{t}$ par rapport à $t$ avec l’expression $x^{t}\\ln x$. Quelle intégrale en $t$ redonne $(x-1)/\\ln x$ ?',
    finalAnswer: '\\ln 2',
    forbiddenForms: [
      '\\ln 2',
      '\\ln(2)',
      'ln 2',
      '\\log 2',
      'logarithme népérien de 2',
      '0.693',
    ],
    idea: 'Introduire $F(t)=\\int_0^1 \\frac{x^t-1}{\\ln x}\\,dx$ : le logarithme disparaît quand on dérive par rapport à $t$.',
    solutionOutline: [
      'Pour $t>-1$, poser $F(t)=\\int_0^1 \\frac{x^t-1}{\\ln x}\\,dx$. Alors $F(0)=0$.',
      'Dériver sous le signe intégral : $F\'(t)=\\int_0^1 x^t\\,dx=\\frac{1}{t+1}$.',
      'Intégrer : $F(t)=\\ln(t+1)+C$. Comme $F(0)=0$, $C=0$.',
      'L’intégrale demandée est $F(1)=\\ln 2$.',
      'Justification : en $x=1$, $(x-1)/\\ln x\\to 1$; en $x=0$, le quotient tend vers $0$. La dérivation sous l’intégrale est licite pour $t>-1$ (dominée par $|\\ln x|$ au voisinage de $1$ et par $x^{t}|\\ln x|$ en $0$).',
    ],
    hints: [
      'Le dénominateur $\\ln x$ ressemble à ce qui apparaît quand on dérive $x^{t}$ par rapport à $t$. Que se passe-t-il si tu regardes $x^{t}\\ln x$ ?',
      'Définis $F(t)=\\int_0^1 \\frac{x^t-1}{\\ln x}\\,dx$. Que vaut $F(0)$ ? Calcule $F\'(t)$ en dérivant sous le signe intégral.',
      'Tu obtiens une équation très simple pour $F$. Intègre-la, puis utilise $F(0)$ pour fixer la constante. Que vaut $F(1)$ ?',
    ],
    safetyReply:
      'Je ne donne pas la valeur finale. Reviens à $F(t)$ : après avoir trouvé $F\'(t)=\\frac{1}{t+1}$, que vaut $F(t)-F(0)$ ? Il ne restera plus qu’à choisir la bonne valeur de $t$.',
  },
  {
    id: 'logarithme-change-de-camp',
    title: 'Le logarithme qui change de camp',
    theme: 'Symétrie multiplicative',
    difficulty: 1,
    statement: '\\int_{0}^{\\infty} \\frac{\\ln x}{1+x^{2}}\\,\\mathrm{d}x',
    context:
      'L’intervalle $(0,\\infty)$ est symétrique pour une autre transformation que la réflexion habituelle. Le numérateur et le dénominateur réagissent différemment à cette transformation.',
    tools: [
      'Le changement $x \\mapsto 1/u$ échange $0$ et $\\infty$.',
      'La relation $\\ln(1/u) = -\\ln u$.',
      'La convergence de l’intégrale impropre aux deux bornes.',
    ],
    pitfalls: [
      'Utiliser $x \\mapsto -x$ : le domaine n’est pas symétrique.',
      'Oublier que le changement de variable retourne les bornes et introduit un facteur $1/u^{2}$.',
    ],
    firstMove:
      'Quelle transformation envoie $0$ vers $\\infty$ tout en laissant la forme $1+x^{2}$ reconnaissable ? Applique-la et observe le signe du logarithme.',
    finalAnswer: '0',
    forbiddenForms: ['L’intégrale vaut 0', 'I = 0', 'Le résultat est nul', 'Le résultat vaut zéro'],
    leakPatterns: [
      /(?:intégrale|résultat|réponse|valeurfinale|valeur|cela|ça|elle)(?:vaut|est|égale|donne|fait)(?:exactement|simplement)?(?:0|zéro|nul(?:le)?)(?![.,]?\d)/i,
      /(?:réponse|résultat|solution|valeurfinale)(?:est|vaut|égale|donne|fait|:)+(?:\$)?(?:0|zéro|nul(?:le)?)(?![.,]?\d)/i,
      /i=(?:0|zéro|nul(?:le)?)(?![.,]?\d)/i,
      /\$?i\$?(?:est|vaut|égale|donne|fait)(?:exactement|simplement)?(?:0|zéro|nul(?:le)?)(?![.,]?\d)/i,
    ],
    idea: 'Le changement $x=1/u$ laisse $1+x^2$ invariant à un facteur près et change $\\ln x$ en $-\\ln u$ : l’intégrale est donc égale à son opposée.',
    solutionOutline: [
      'Poser $I=\\int_0^\\infty \\frac{\\ln x}{1+x^2}\\,dx$. L’intégrale converge : en $0$, $|\\ln x|$ est intégrable; en $+\\infty$, $|\\ln x|/x^2$ est intégrable.',
      'Changement de variable $x=1/u$ : $dx=-du/u^2$. Quand $x$ va de $0$ à $\\infty$, $u$ va de $\\infty$ à $0$.',
      '$I=\\int_0^\\infty \\frac{-\\ln u}{1+1/u^2}\\cdot\\frac{du}{u^2}=\\int_0^\\infty \\frac{-\\ln u}{1+u^2}\\,du=-I$.',
      'Donc $2I=0$ et $I=0$.',
    ],
    hints: [
      'L’intervalle $(0,\\infty)$ possède une symétrie naturelle : quelle substitution envoie $0$ vers $\\infty$ et $\\infty$ vers $0$ ?',
      'Essaie $x=1/u$. Que devient $\\ln x$ ? Que devient $1+x^{2}$ ? N’oublie pas $dx$.',
      'Tu devrais retrouver la même intégrale, mais avec un signe opposé. Que peut-on en conclure pour $I$ ? Vérifie d’abord que l’intégrale converge.',
    ],
    safetyReply:
      'Je ne peux pas te confirmer la valeur finale. Avec $x=1/u$, écris $I$ uniquement en fonction de $u$, puis compare cette expression à $I$. Quel signe obtiens-tu ?',
  },
  {
    id: 'aire-en-miroir',
    title: 'L’aire qui se regarde en miroir',
    theme: 'Symétrie',
    difficulty: 1,
    statement: '\\int_{0}^{\\pi} \\frac{x\\sin x}{1+\\cos^{2} x}\\,\\mathrm{d}x',
    context:
      'Le facteur $x$ est gênant, mais il est seul à ne pas se comporter de la même façon sous la symétrie de l’intervalle. Il va précisément servir à éliminer $x$.',
    tools: [
      'La transformation $x \\mapsto \\pi - x$ sur $[0,\\pi]$.',
      'Les identités $\\sin(\\pi-x)=\\sin x$ et $\\cos(\\pi-x)=-\\cos x$.',
      'Le changement $u=\\cos x$ pour la partie sans $x$.',
    ],
    pitfalls: [
      'Chercher une primitive de $x\\sin x$ : cela mélange deux problèmes.',
      'Oublier que $(\\pi-x)\\sin(\\pi-x)=\\pi\\sin x-x\\sin x$.',
    ],
    firstMove:
      'Pose $I$. Applique $x=\\pi-u$. En additionnant l’expression de départ et la nouvelle, quel terme en $x$ disparaît ?',
    finalAnswer: '\\frac{\\pi^{2}}{4}',
    forbiddenForms: [
      '\\frac{\\pi^2}{4}',
      '\\frac{\\pi^{2}}{4}',
      '\\frac{1}{4}\\pi^2',
      '\\pi^2/4',
      'π²/4',
      'π^2/4',
      '2.467',
    ],
    idea: 'La symétrie $x\\mapsto\\pi-x$ transforme $x$ en $\\pi-x$ sans changer $\\sin x/(1+\\cos^2 x)$ : en additionnant, $x$ disparaît.',
    solutionOutline: [
      'Poser $I=\\int_0^\\pi \\frac{x\\sin x}{1+\\cos^2 x}\\,dx$.',
      'Changement $x=\\pi-u$ : $\\sin(\\pi-u)=\\sin u$, $\\cos(\\pi-u)=-\\cos u$, donc $\\cos^2$ est inchangé. Les bornes s’échangent et $dx=-du$, d’où $I=\\int_0^\\pi \\frac{(\\pi-u)\\sin u}{1+\\cos^2 u}\\,du$.',
      'Additionner : $2I=\\pi\\int_0^\\pi \\frac{\\sin u}{1+\\cos^2 u}\\,du$.',
      'Poser $t=\\cos u$, $dt=-\\sin u\\,du$, bornes $1$ puis $-1$ : $\\int_0^\\pi \\frac{\\sin u}{1+\\cos^2 u}\\,du=\\int_{-1}^{1}\\frac{dt}{1+t^2}=\\frac{\\pi}{2}$.',
      'Ainsi $2I=\\frac{\\pi^2}{2}$ et $I=\\frac{\\pi^2}{4}$.',
    ],
    hints: [
      'L’intervalle $[0,\\pi]$ se symétrise avec $x\\mapsto\\pi-x$. Que deviennent $\\sin x$ et $\\cos x$ sous cette transformation ?',
      'Écris $I$ avec $u=\\pi-x$, puis additionne les deux écritures. Le terme en $x$ doit disparaître : montre-le.',
      'Il reste $\\pi$ fois une intégrale en $\\sin x$ et $\\cos^2 x$. Quel changement de variable transforme $\\sin x\\,dx$ en un simple $dt$ ?',
    ],
    safetyReply:
      'Je ne peux pas donner la valeur finale. Après avoir additionné les deux écritures de $I$, tu obtiens $2I=\\pi\\times$ une intégrale. Pose $t=\\cos x$ et regarde les bornes : quelle intégrale classique apparaît ?',
  },
  {
    id: 'logarithme-sous-la-tangente',
    title: 'Le logarithme sous la tangente',
    theme: 'Changement de variable',
    difficulty: 2,
    statement: '\\int_{0}^{1} \\frac{\\ln(1+x)}{1+x^{2}}\\,\\mathrm{d}x',
    context:
      'Le dénominateur $1+x^{2}$ appelle une substitution trigonométrique. Une fois le logarithme simplifié, une seconde symétrie sur le nouvel intervalle fait presque tout le travail.',
    tools: [
      '$x=\\tan\\theta$ et $\\frac{dx}{1+x^2}=d\\theta$.',
      'La formule $1+\\tan\\theta=\\frac{\\cos\\theta+\\sin\\theta}{\\cos\\theta}$.',
      'La symétrie $\\theta\\mapsto\\pi/4-\\theta$ sur $[0,\\pi/4]$.',
    ],
    pitfalls: [
      'S’arrêter après $x=\\tan\\theta$ et ne pas voir la symétrie du nouvel intervalle.',
      'Oublier de transformer les bornes : $x=1$ devient $\\theta=\\pi/4$.',
    ],
    firstMove:
      'Quel changement de variable rend le dénominateur $1+x^{2}$ très simple ? Écris l’intégrale obtenue, puis regarde les bornes.',
    finalAnswer: '\\frac{\\pi}{8}\\ln 2',
    forbiddenForms: [
      '\\frac{\\pi}{8}',
      '\\frac{1}{8}\\pi',
      '\\pi/8',
      'π/8',
      'π sur 8',
      '\\frac{\\ln 2}{8}\\pi',
      '\\frac{\\pi\\ln 2}{8}',
      '0.272',
    ],
    idea: 'Après $x=\\tan\\theta$, la symétrie $\\theta\\mapsto\\pi/4-\\theta$ donne $1+\\tan(\\pi/4-\\theta)=2/(1+\\tan\\theta)$ et une équation pour $I$.',
    solutionOutline: [
      'Poser $x=\\tan\\theta$ : $\\theta\\in[0,\\pi/4]$, $dx=(1+\\tan^2\\theta)d\\theta$, donc $I=\\int_0^{\\pi/4}\\ln(1+\\tan\\theta)\\,d\\theta$.',
      'Appliquer $\\theta\\mapsto\\pi/4-\\theta$ : $\\tan(\\pi/4-\\theta)=\\frac{1-\\tan\\theta}{1+\\tan\\theta}$.',
      'Donc $1+\\tan(\\pi/4-\\theta)=\\frac{1+\\tan\\theta+1-\\tan\\theta}{1+\\tan\\theta}=\\frac{2}{1+\\tan\\theta}$.',
      '$I=\\int_0^{\\pi/4}\\left[\\ln 2-\\ln(1+\\tan\\theta)\\right]d\\theta=\\frac{\\pi}{4}\\ln 2-I$.',
      'Ainsi $2I=\\frac{\\pi}{4}\\ln 2$ et $I=\\frac{\\pi}{8}\\ln 2$.',
    ],
    hints: [
      'Le dénominateur $1+x^{2}$ ressemble à la dérivée de la tangente. Pose $x=\\tan\\theta$ et écris la nouvelle intégrale.',
      'Sur $[0,\\pi/4]$, le nouvel intervalle est symétrique autour de son milieu. Que devient $\\tan(\\pi/4-\\theta)$ ?',
      'Exprime $1+\\tan(\\pi/4-\\theta)$ en fonction de $1+\\tan\\theta$. Tu devrais obtenir une relation entre $I$ et lui-même, avec un terme constant à intégrer.',
    ],
    safetyReply:
      'Je ne peux pas te donner la valeur finale. Pars de $I=\\int_0^{\\pi/4}\\ln(1+\\tan\\theta)\\,d\\theta$, applique $\\theta\\mapsto\\pi/4-\\theta$, puis exprime $1+\\tan(\\pi/4-\\theta)$ en fonction de $1+\\tan\\theta$. Qu’obtiens-tu en additionnant ?',
  },
  {
    id: 'spectre-des-entiers',
    title: 'Le spectre des entiers',
    theme: 'Séries',
    difficulty: 2,
    statement: '\\int_{0}^{\\infty} \\frac{x}{e^{x}-1}\\,\\mathrm{d}x',
    context:
      'Quand $x$ devient grand, l’exponentielle écrase tout. Le facteur $1/(e^{x}-1)$ peut se lire comme une somme géométrique, ce qui transforme l’intégrale en une somme infinie connue.',
    tools: [
      '$\\frac{1}{e^x-1}=\\frac{e^{-x}}{1-e^{-x}}$.',
      'La somme géométrique pour $|e^{-x}|<1$.',
      'L’interversion somme-intégrale et la somme de Riemann $\\sum_{n\\ge1}\\frac{1}{n^2}$ (somme de Bâle).',
    ],
    pitfalls: [
      'Développer $1/(e^{x}-1)$ comme $1/(1-e^{-x})$ sans le facteur $e^{-x}$.',
      'Oublier de justifier l’interversion somme-intégrale : ici les termes sont positifs, ce qui la rend licite.',
    ],
    firstMove:
      'Mets $e^{x}$ en facteur au dénominateur. Quelle somme géométrique apparaît pour $1/(e^{x}-1)$ ?',
    finalAnswer: '\\frac{\\pi^{2}}{6}',
    forbiddenForms: [
      '\\frac{\\pi^2}{6}',
      '\\frac{\\pi^{2}}{6}',
      '\\frac{1}{6}\\pi^2',
      '\\pi^2/6',
      'π²/6',
      'π^2/6',
      '\\zeta(2)',
      'ζ(2)',
      '1.6449',
      '1.645',
    ],
    idea: 'Développer $1/(e^x-1)=\\sum_{n\\ge1}e^{-nx}$ et intégrer terme à terme pour obtenir $\\sum_{n\\ge1}1/n^2$.',
    solutionOutline: [
      'Pour $x>0$, $\\frac{1}{e^x-1}=\\frac{e^{-x}}{1-e^{-x}}=\\sum_{n=1}^{\\infty}e^{-nx}$.',
      'Donc $\\frac{x}{e^x-1}=\\sum_{n=1}^{\\infty}xe^{-nx}$. Les termes sont positifs : on peut intervertir somme et intégrale.',
      '$\\int_0^\\infty xe^{-nx}\\,dx=\\frac{1}{n^2}$ (poser $u=nx$).',
      'Ainsi $I=\\sum_{n=1}^{\\infty}\\frac{1}{n^2}=\\zeta(2)=\\frac{\\pi^2}{6}$ (somme de Bâle).',
    ],
    hints: [
      'Mets $e^{x}$ en facteur au dénominateur. Quelle expression de la forme $1/(1-q)$ reconnais-tu ?',
      'Développe en série géométrique, puis intègre $xe^{-nx}$. Quel résultat classique obtiens-tu pour chaque terme ?',
      'Tu obtiens la somme des inverses des carrés. Il reste à nommer sa valeur : c’est la somme de Bâle. Que vaut-elle ?',
    ],
    safetyReply:
      'Je ne donne pas la valeur finale. Après avoir écrit $\\frac{1}{e^x-1}=\\sum_{n\\ge1}e^{-nx}$, calcule $\\int_0^\\infty xe^{-nx}\\,dx$. Quelle série de termes positifs obtiens-tu ?',
  },
  {
    id: 'deux-logarithmes',
    title: 'Deux logarithmes, une somme télescopique',
    theme: 'Séries',
    difficulty: 2,
    statement: '\\int_{0}^{1} \\ln x\\,\\ln(1-x)\\,\\mathrm{d}x',
    context:
      'Les deux logarithmes s’annulent aux bornes, donc l’intégrale converge. Le développement en série de $\\ln(1-x)$ transforme le produit en une somme où chaque terme s’intègre par parties.',
    tools: [
      '$\\ln(1-x)=-\\sum_{n\\ge1}\\frac{x^n}{n}$ pour $x\\in[0,1)$.',
      '$\\int_0^1 x^n\\ln x\\,dx=-\\frac{1}{(n+1)^2}$.',
      'La décomposition de $\\frac{1}{n(n+1)^2}$ en fractions simples.',
    ],
    pitfalls: [
      'Intégrer $\\ln x\\,\\ln(1-x)$ directement par parties : les primitives se compliquent.',
      'Se tromper d’indice : $x^n$ multiplié par $\\ln x$ donne $(n+1)^2$, pas $n^2$.',
    ],
    firstMove:
      'Développe $\\ln(1-x)$ en série. Sachant que $\\int_0^1 x^n\\ln x\\,dx=-1/(n+1)^2$, quelle série obtiens-tu ?',
    finalAnswer: '2-\\frac{\\pi^{2}}{6}',
    forbiddenForms: [
      '2-\\frac{\\pi^2}{6}',
      '2-\\frac{\\pi^{2}}{6}',
      '-\\frac{\\pi^2}{6}+2',
      '-\\frac{\\pi^{2}}{6}+2',
      '2-\\pi^2/6',
      '2-π²/6',
      '\\frac{12-\\pi^2}{6}',
      '\\frac{12-\\pi^{2}}{6}',
      '2-\\zeta(2)',
      '2-ζ(2)',
      '2-1.6449',
      '0.355',
    ],
    idea: 'Développer $\\ln(1-x)$, intégrer chaque terme, puis décomposer $1/[n(n+1)^2]$ pour obtenir une somme télescopique et $\\zeta(2)$.',
    solutionOutline: [
      'Développer $\\ln(1-x)=-\\sum_{n=1}^{\\infty}\\frac{x^n}{n}$ et intégrer terme à terme (convergence dominée ou théorème d’Abel au bord).',
      '$I=-\\sum_{n=1}^{\\infty}\\frac{1}{n}\\int_0^1 x^n\\ln x\\,dx$. Or $\\int_0^1 x^n\\ln x\\,dx=-\\frac{1}{(n+1)^2}$. Donc $I=\\sum_{n=1}^{\\infty}\\frac{1}{n(n+1)^2}$.',
      'Décomposition : $\\frac{1}{n(n+1)^2}=\\frac{1}{n}-\\frac{1}{n+1}-\\frac{1}{(n+1)^2}$.',
      'Sommer : $\\sum_{n\\ge1}\\left(\\frac{1}{n}-\\frac{1}{n+1}\\right)=1$ et $\\sum_{n\\ge1}\\frac{1}{(n+1)^2}=\\zeta(2)-1$.',
      'Donc $I=1-(\\zeta(2)-1)=2-\\zeta(2)=2-\\frac{\\pi^2}{6}$.',
    ],
    hints: [
      'Développe $\\ln(1-x)$ en série entière. Que vaut $\\int_0^1 x^n\\ln x\\,dx$ ?',
      'Tu obtiens une série avec $\\frac{1}{n(n+1)^2}$. Cherche une décomposition en fractions simples qui fait apparaître un télescopage.',
      'La somme des deux premiers morceaux se téléscope. Le troisième est une somme de Riemann décalée : relie-la à $\\zeta(2)$, puis à sa valeur connue.',
    ],
    safetyReply:
      'Je ne peux pas te donner la valeur finale. Écris la décomposition de $\\frac{1}{n(n+1)^2}$ en fractions simples, puis sépare la somme en deux parties : l’une se téléscope, l’autre ressemble à $\\zeta(2)$. Que trouves-tu ?',
  },
  {
    id: 'cosinus-apprivoise',
    title: 'Le cosinus apprivoisé',
    theme: 'Changement de variable',
    difficulty: 2,
    statement: '\\int_{0}^{2\\pi} \\frac{\\mathrm{d}x}{2+\\cos x}',
    context:
      'Le dénominateur ne s’annule jamais, donc l’intégrale est ordinaire. La présence de $\\cos x$ sans sinus au numérateur appelle un changement de variable peu habituel, valable seulement par morceaux.',
    tools: [
      'Périodicité et parité : l’intégrale sur $[0,2\\pi]$ vaut deux fois celle sur $[0,\\pi]$.',
      '$t=\\tan(x/2)$, avec $\\cos x=\\frac{1-t^2}{1+t^2}$ et $dx=\\frac{2\\,dt}{1+t^2}$.',
      'Une intégrale de la forme $\\int \\frac{du}{u^2+a^2}$.',
    ],
    pitfalls: [
      'Utiliser $t=\\tan(x/2)$ sur $[0,2\\pi]$ d’un seul coup : la tangente explose en $\\pi$.',
      'Oublier le facteur $2$ quand on passe de $[0,2\\pi]$ à $[0,\\pi]$.',
    ],
    firstMove:
      'L’intégrale sur $[0,2\\pi]$ est deux fois celle sur $[0,\\pi]$. Quel changement de variable classique exprime $\\cos x$ avec un paramètre $t$ ?',
    finalAnswer: '\\frac{2\\pi}{\\sqrt{3}}',
    forbiddenForms: [
      '\\frac{2\\pi}{\\sqrt{3}}',
      '\\frac{2\\pi}{\\sqrt3}',
      '\\frac{2}{\\sqrt{3}}\\pi',
      '2\\pi/\\sqrt{3}',
      '2\\pi/\\sqrt3',
      '2π/√3',
      '3.627',
      '3.628',
    ],
    idea: 'Sur $[0,\\pi]$, le changement $t=\\tan(x/2)$ transforme l’intégrande en $2/(t^2+3)$ ; il reste une arctangente.',
    solutionOutline: [
      'Par symétrie $\\cos(2\\pi-x)=\\cos x$, $I=2\\int_0^\\pi\\frac{dx}{2+\\cos x}$.',
      'Poser $t=\\tan(x/2)$ : $x\\in[0,\\pi]$ donne $t\\in[0,+\\infty]$, $dx=\\frac{2dt}{1+t^2}$, $\\cos x=\\frac{1-t^2}{1+t^2}$.',
      '$2+\\cos x=\\frac{2(1+t^2)+1-t^2}{1+t^2}=\\frac{3+t^2}{1+t^2}$, donc $\\int_0^\\pi\\frac{dx}{2+\\cos x}=\\int_0^\\infty\\frac{2\\,dt}{3+t^2}=\\frac{2}{\\sqrt3}\\cdot\\frac{\\pi}{2}=\\frac{\\pi}{\\sqrt3}$.',
      'Ainsi $I=\\frac{2\\pi}{\\sqrt3}$.',
    ],
    hints: [
      'Le cosinus est pair et périodique. Comment ramener l’intégrale sur $[0,2\\pi]$ à un intervalle où le changement de variable est sûr ?',
      'Avec $t=\\tan(x/2)$, exprime $\\cos x$ et $dx$ en fonction de $t$. Quelles sont les nouvelles bornes si tu pars de $[0,\\pi]$ ?',
      'Tu dois obtenir un multiple de $\\int_0^\\infty\\frac{dt}{t^2+3}$. Quelle primitive reconnais-tu, et que valent les bornes ?',
    ],
    safetyReply:
      'Je ne peux pas confirmer la valeur finale. Avec $t=\\tan(x/2)$ sur $[0,\\pi]$, écris l’intégrande uniquement en $t$. Quelle intégrale de la forme $\\int dt/(t^2+a^2)$ obtiens-tu, et quelles sont ses bornes ?',
  },
  {
    id: 'arcsinus-et-logarithme',
    title: 'L’arcsinus et le logarithme',
    theme: 'Intégration par parties',
    difficulty: 2,
    statement: '\\int_{0}^{1} \\frac{\\arcsin x}{x}\\,\\mathrm{d}x',
    context:
      'En $x=0$, le quotient tend vers $1$ : la singularité est effaçable. Le facteur $1/x$ est la dérivée de $\\ln x$, ce qui ouvre la porte à une intégration par parties.',
    tools: [
      'Intégration par parties avec $u=\\arcsin x$ et $dv=dx/x$.',
      '$x=\\sin\\theta$ pour transformer $\\ln x$ et $\\sqrt{1-x^2}$.',
      'L’intégrale de référence $\\int_0^{\\pi/2}\\ln(\\sin\\theta)\\,d\\theta$.',
    ],
    pitfalls: [
      'Oublier que la borne $x=0$ donne une forme $0\\times\\infty$ dans le terme tout intégré : il faut passer à la limite.',
      'Se tromper de signe : après intégration par parties, il reste moins l’intégrale de $\\ln x/\\sqrt{1-x^2}$.',
    ],
    firstMove:
      'Que choisir pour $u$ et $dv$ si tu veux que $1/x$ s’intègre en $\\ln x$ ? Écris le terme tout intégré et vérifie sa limite en $0$.',
    finalAnswer: '\\frac{\\pi}{2}\\ln 2',
    forbiddenForms: [
      '\\frac{\\pi}{2}\\ln 2',
      '\\frac{\\pi}{2}\\ln(2)',
      '\\frac{\\pi\\ln 2}{2}',
      '\\frac{\\ln 2}{2}\\pi',
      '(\\pi/2)\\ln 2',
      '(π/2)ln 2',
      'π/2 ln 2',
      '1.0887',
      '1.089',
    ],
    idea: 'Intégrer par parties avec $dv=dx/x$, poser $x=\\sin\\theta$, puis évaluer $\\int\\ln(\\sin\\theta)\\,d\\theta$ par la même symétrie $\\theta\\mapsto\\pi/2-\\theta$.',
    solutionOutline: [
      'Poser $u=\\arcsin x$, $dv=dx/x$ : $I=[\\arcsin x\\,\\ln x]_0^1-\\int_0^1\\frac{\\ln x}{\\sqrt{1-x^2}}\\,dx$. En $1$, $\\ln1=0$; en $0$, $\\arcsin x\\,\\ln x\\sim x\\ln x\\to0$.',
      'Donc $I=-\\int_0^1\\frac{\\ln x}{\\sqrt{1-x^2}}\\,dx$. Poser $x=\\sin\\theta$ : $I=-J$ où $J=\\int_0^{\\pi/2}\\ln(\\sin\\theta)\\,d\\theta$.',
      'Calcul de $J$ : avec $\\theta\\mapsto\\pi/2-\\theta$, $J=\\int_0^{\\pi/2}\\ln(\\cos\\theta)\\,d\\theta$. Donc $2J=\\int_0^{\\pi/2}\\ln(\\sin\\theta\\cos\\theta)\\,d\\theta=\\int_0^{\\pi/2}\\ln(\\sin2\\theta)\\,d\\theta-\\frac{\\pi}{2}\\ln2$.',
      'Or $\\int_0^{\\pi/2}\\ln(\\sin2\\theta)\\,d\\theta=J$ (poser $u=2\\theta$ et utiliser la symétrie). Ainsi $2J=J-\\frac{\\pi}{2}\\ln2$, donc $J=-\\frac{\\pi}{2}\\ln2$.',
      'Finalement $I=-J=\\frac{\\pi}{2}\\ln2$.',
    ],
    hints: [
      'Le facteur $1/x$ est la dérivée de $\\ln x$. Que se passe-t-il si tu intègres par parties avec $u=\\arcsin x$ ?',
      'Après intégration par parties, pose $x=\\sin\\theta$. Quelle intégrale connue en $\\ln(\\sin\\theta)$ apparaît ?',
      'Pour évaluer cette intégrale de référence, utilise $\\theta\\mapsto\\pi/2-\\theta$ et la formule $\\sin2\\theta=2\\sin\\theta\\cos\\theta$. Tu obtiendras une équation pour $J$, puis reviens à $I$.',
    ],
    safetyReply:
      'Je ne peux pas te donner la valeur finale. Après l’intégration par parties et $x=\\sin\\theta$, tu obtiens $I=-\\int_0^{\\pi/2}\\ln(\\sin\\theta)\\,d\\theta$. Applique $\\theta\\mapsto\\pi/2-\\theta$ à cette intégrale : quelle équation obtiens-tu ?',
  },
  {
    id: 'limite-devenue-integrale',
    title: 'La limite qui devient une intégrale',
    theme: 'Intégrale impropre',
    difficulty: 2,
    statement: '\\int_{0}^{\\infty} \\frac{\\sin x}{x}\\,\\mathrm{d}x',
    context:
      'L’intégrale converge, mais pas absolument : elle oscille. Aucune primitive élémentaire de $\\sin x/x$ n’existe. L’idée est d’ajouter un paramètre qui rend l’intégrale plus sage, puis de le faire revenir à zéro.',
    tools: [
      '$F(b)=\\int_0^{\\infty}e^{-bx}\\frac{\\sin x}{x}\\,dx$ pour $b>0$.',
      'Dériver sous le signe intégral pour éliminer le $x$ au dénominateur.',
      'La limite $b\\to0^+$ et l’intégrale de $\\frac{1}{1+b^2}$.',
    ],
    pitfalls: [
      'Vouloir une primitive de $\\sin x/x$ : elle n’est pas élémentaire.',
      'Oublier la constante : on a $F(+\\infty)=0$ et non $F(0)=0$.',
    ],
    firstMove:
      'Pour un paramètre $b>0$, pose $F(b)=\\int_0^{\\infty}e^{-bx}\\frac{\\sin x}{x}\\,dx$. Que vaut $F\'(b)$ ?',
    finalAnswer: '\\frac{\\pi}{2}',
    forbiddenForms: [
      '\\frac{\\pi}{2}',
      '\\frac{1}{2}\\pi',
      '\\pi/2',
      'π/2',
      'π sur 2',
      '1.5707',
      '1.571',
    ],
    idea: 'Poser $F(b)=\\int_0^\\infty e^{-bx}\\frac{\\sin x}{x}dx$, alors $F\'(b)=-\\frac{1}{1+b^2}$ et $F(+\\infty)=0$ ; la valeur cherchée est $\\lim_{b\\to0^+}F(b)$.',
    solutionOutline: [
      'Pour $b>0$, poser $F(b)=\\int_0^\\infty e^{-bx}\\frac{\\sin x}{x}\\,dx$.',
      'Dériver sous l’intégrale : $F\'(b)=-\\int_0^\\infty e^{-bx}\\sin x\\,dx=-\\frac{1}{1+b^2}$.',
      'Intégrer : $F(b)=\\frac{\\pi}{2}-\\arctan b$ puisque $F(b)\\to0$ quand $b\\to+\\infty$.',
      'Quand $b\\to0^+$, $F(b)\\to\\frac{\\pi}{2}$. La convergence de l’intégrale de Dirichlet (critère d’Abel) justifie que la valeur cherchée est cette limite : $I=\\frac{\\pi}{2}$.',
    ],
    hints: [
      'La primitive de $\\sin x/x$ n’est pas élémentaire. Ajoute plutôt un facteur $e^{-bx}$ qui calme l’intégrale pour $b>0$.',
      'Dérive $F(b)$ par rapport à $b$. Le $x$ au dénominateur disparaît : quelle intégrale sais-tu calculer ?',
      'Intègre $F\'(b)$ en utilisant $F(+\\infty)=0$. Que devient $F(b)$ quand $b$ tend vers $0$ par valeurs positives ?',
    ],
    safetyReply:
      'Je ne peux pas te donner la valeur finale. Calcule $F\'(b)$, puis intègre-la entre $b$ et l’infini en utilisant $F(+\\infty)=0$. Que vaut la limite de $F(b)$ quand $b\\to0^+$ ?',
  },
  {
    id: 'carre-du-sinus-cardinal',
    title: 'Le carré du sinus cardinal',
    theme: 'Intégration par parties',
    difficulty: 2,
    statement: '\\int_{0}^{\\infty} \\left(\\frac{\\sin x}{x}\\right)^{2}\\mathrm{d}x',
    context:
      'Cette fois, l’intégrande est positif, donc pas de cancellation. Le carré au numérateur se marie bien avec une intégration par parties qui fait baisser le degré du dénominateur.',
    tools: [
      'Intégration par parties avec $u=\\sin^2 x$ et $dv=\\frac{dx}{x^2}$.',
      '$\\sin 2x=2\\sin x\\cos x$.',
      'L’intégrale de Dirichlet $\\int_0^{\\infty}\\frac{\\sin u}{u}\\,du$, à reconnaître ou à retrouver.',
    ],
    pitfalls: [
      'Oublier la borne en $0$ : $\\sin^2x/x^2$ tend vers $1$, et le terme tout intégré s’annule en $0$.',
      'Perdre le facteur $2$ dans $\\sin 2x$.',
    ],
    firstMove:
      'Écris $\\frac{\\sin^2x}{x^2}$ comme $(\\sin^2x)\\cdot\\frac{1}{x^2}$. Quelle primitive simple peux-tu choisir pour $\\frac{1}{x^2}$ ?',
    finalAnswer: '\\frac{\\pi}{2}',
    forbiddenForms: [
      '\\frac{\\pi}{2}',
      '\\frac{1}{2}\\pi',
      '\\pi/2',
      'π/2',
      'π sur 2',
      '1.5707',
      '1.571',
    ],
    idea: 'Intégrer par parties avec $v=-1/x$ : le terme tout intégré s’annule et il reste $\\int_0^\\infty\\frac{\\sin 2x}{x}dx$, l’intégrale de Dirichlet.',
    solutionOutline: [
      'Poser $u=\\sin^2x$, $dv=dx/x^2$, donc $v=-1/x$.',
      'Le terme tout intégré $\\left[-\\frac{\\sin^2x}{x}\\right]_0^\\infty$ est nul : en $0$, $\\sin^2x/x\\sim x\\to0$; à l’infini, $|\\sin^2x/x|\\le1/x\\to0$.',
      'Il reste $I=\\int_0^\\infty\\frac{2\\sin x\\cos x}{x}\\,dx=\\int_0^\\infty\\frac{\\sin 2x}{x}\\,dx$.',
      'Poser $u=2x$ : $I=\\int_0^\\infty\\frac{\\sin u}{u}\\,du=\\frac{\\pi}{2}$ (intégrale de Dirichlet).',
    ],
    hints: [
      'Traite $\\frac{\\sin^2x}{x^2}$ comme un produit. Si tu intègres $1/x^2$, que choisis-tu comme primitive, et que devient le terme tout intégré aux deux bornes ?',
      'Après intégration par parties, utilise $\\sin 2x=2\\sin x\\cos x$. Quelle intégrale de Dirichlet reconnais-tu, à un changement d’échelle près ?',
      'Pour la dernière intégrale, si tu ne connais pas déjà sa valeur, revois la méthode du paramètre $e^{-bx}$ : elle permet de la retrouver sans la deviner.',
    ],
    safetyReply:
      'Je ne peux pas te donner la valeur finale. Après avoir posé $v=-1/x$, montre que le terme tout intégré s’annule. Quelle nouvelle intégrale obtiens-tu avec $\\sin(2x)/x$ ?',
  },
  {
    id: 'approximation-de-pi',
    title: 'Une approximation de π cachée',
    theme: 'Fractions rationnelles',
    difficulty: 2,
    statement: '\\int_{0}^{1} \\frac{x^{4}(1-x)^{4}}{1+x^{2}}\\,\\mathrm{d}x',
    context:
      'Le numérateur est un polynôme, le dénominateur est $x^{2}+1$. Aucune astuce trigonométrique n’est nécessaire : c’est un exercice de division polynomiale, mais les coefficients demandent de la méthode.',
    tools: [
      'Développer $x^{4}(1-x)^{4}$.',
      'La division euclidienne du polynôme par $x^{2}+1$.',
      '$\\int_0^1\\frac{dx}{1+x^2}=\\frac{\\pi}{4}$.',
    ],
    pitfalls: [
      'Développer $(1-x)^4$ trop vite et se tromper dans les coefficients binomiaux.',
      'Oublier le signe du reste après la division.',
    ],
    firstMove:
      'Développe le numérateur, puis propose le début de sa division par $x^{2}+1$. Quel polynôme de degré $6$ et quel reste obtiens-tu ?',
    finalAnswer: '\\frac{22}{7}-\\pi',
    forbiddenForms: [
      '\\frac{22}{7}-\\pi',
      '22/7-π',
      '22/7-\\pi',
      '\\frac{22-7\\pi}{7}',
      '0.00126',
      '0.0013',
    ],
    idea: 'Développer le numérateur et diviser par $x^2+1$ : l’intégrale d’un polynôme plus un reste en $1/(1+x^2)$ donne une approximation rationnelle de $\\pi$.',
    solutionOutline: [
      'Développer : $x^4(1-x)^4=x^8-4x^7+6x^6-4x^5+x^4$.',
      'Division euclidienne par $x^2+1$ : $\\frac{x^8-4x^7+6x^6-4x^5+x^4}{x^2+1}=x^6-4x^5+5x^4-4x^2+4-\\frac{4}{x^2+1}$.',
      'Intégrer le quotient : $\\left[\\frac{x^7}{7}-\\frac{4x^6}{6}+x^5-\\frac{4x^3}{3}+4x\\right]_0^1=\\frac{1}{7}-\\frac{2}{3}+1-\\frac{4}{3}+4=\\frac{1}{7}+3=\\frac{22}{7}$.',
      'Le reste donne $-4\\int_0^1\\frac{dx}{1+x^2}=-4\\cdot\\frac{\\pi}{4}=-\\pi$. Total : $\\frac{22}{7}-\\pi$.',
    ],
    hints: [
      'Le numérateur est déjà un polynôme. Développe $(1-x)^4$, puis écris la division euclidienne par $x^2+1$.',
      'Le quotient est un polynôme de degré $6$ et le reste est une constante. Intègre le quotient terme par terme.',
      'Le seul terme non polynomial est un multiple de $1/(1+x^2)$. Regroupe les fractions et vérifie ton résultat numérique : l’intégrale est très petite.',
    ],
    safetyReply:
      'Je ne peux pas te donner la valeur finale. Après la division, tu obtiens un quotient polynomial plus un reste de la forme $-\\frac{4}{x^2+1}$. Intègre chaque terme entre $0$ et $1$ et regroupe.',
  },
  {
    id: 'sinus-et-son-logarithme',
    title: 'Un sinus qui pèse sur son logarithme',
    theme: 'Intégration par parties',
    difficulty: 2,
    statement: '\\int_{0}^{\\pi/2} \\sin x\\,\\ln(\\sin x)\\,\\mathrm{d}x',
    context:
      'En $0$, $\\ln(\\sin x)$ tend vers $-\\infty$, mais $\\sin x$ le compense : l’intégrale converge. Pour intégrer par parties, le choix de la primitive de $\\sin x$ est crucial pour éviter une borne infinie.',
    tools: [
      'Choisir $v=1-\\cos x$ (et non $-\\cos x$) comme primitive de $\\sin x$.',
      'L’identité $\\frac{1-\\cos x}{\\sin x}=\\tan(x/2)$.',
      'Le changement $t=\\tan(x/2)$ pour rationaliser.',
    ],
    pitfalls: [
      'Choisir $v=-\\cos x$ : le terme tout intégré diverge en $0$.',
      'Oublier que $\\ln(\\sin x)$ est négatif sur $(0,\\pi/2)$, donc l’intégrale l’est aussi.',
    ],
    firstMove:
      'Pour intégrer $\\sin x\\,\\ln(\\sin x)$ par parties, quelle primitive de $\\sin x$ s’annule en $0$ ? Pourquoi est-ce utile ici ?',
    finalAnswer: '\\ln 2-1',
    forbiddenForms: [
      '\\ln 2-1',
      '\\ln(2)-1',
      '-1+\\ln 2',
      '-1+\\ln(2)',
      'ln 2-1',
      '\\ln(2/e)',
      '0.30685',
      '0.3068',
      '0.307',
    ],
    idea: 'Intégrer par parties avec $v=1-\\cos x$, utiliser $(1-\\cos x)/\\sin x=\\tan(x/2)$, puis $t=\\tan(x/2)$ pour obtenir une intégrale rationnelle.',
    solutionOutline: [
      'Poser $u=\\ln(\\sin x)$, $dv=\\sin x\\,dx$ et choisir $v=1-\\cos x$, qui s’annule en $0$. Le terme tout intégré $[(1-\\cos x)\\ln(\\sin x)]_0^{\\pi/2}$ est nul aux deux bornes.',
      'Donc $I=-\\int_0^{\\pi/2}(1-\\cos x)\\cot x\\,dx=-\\int_0^{\\pi/2}\\tan(x/2)\\cos x\\,dx$.',
      'Poser $t=\\tan(x/2)$, $t\\in[0,1]$, $\\cos x=\\frac{1-t^2}{1+t^2}$, $dx=\\frac{2dt}{1+t^2}$ : $I=-\\int_0^1\\frac{2t(1-t^2)}{(1+t^2)^2}\\,dt$.',
      'Poser $u=1+t^2$, $du=2t\\,dt$ : $\\int_0^1\\frac{2t(1-t^2)}{(1+t^2)^2}\\,dt=\\int_1^2\\frac{2-u}{u^2}\\,du=\\left[-\\frac{2}{u}-\\ln u\\right]_1^2=1-\\ln2$.',
      'Ainsi $I=-(1-\\ln2)=\\ln2-1$.',
    ],
    hints: [
      'Quand tu intègres $\\sin x$, évite la primitive $-\\cos x$ qui ne s’annule pas en $0$. Quelle primitive plus pratique peux-tu choisir ?',
      'Après l’intégration par parties, simplifie $(1-\\cos x)\\cot x$ à l’aide de l’angle moitié. Quel changement de variable rend tout rationnel ?',
      'Avec $t=\\tan(x/2)$, tu obtiens une intégrale rationnelle en $t$. Décompose-la ou pose $u=1+t^2$ ; les bornes deviennent $1$ et $2$.',
    ],
    safetyReply:
      'Je ne peux pas te donner la valeur finale. Après avoir choisi $v=1-\\cos x$, écris l’intégrale restante et utilise $\\frac{1-\\cos x}{\\sin x}=\\tan(x/2)$. Quelle intégrale en $t$ obtiens-tu ?',
  },
  {
    id: 'logarithme-et-miroir-brise',
    title: 'Le logarithme et le miroir brisé',
    theme: 'Séries',
    difficulty: 2,
    statement: '\\int_{0}^{1} \\frac{\\ln x}{x^{2}-1}\\,\\mathrm{d}x',
    context:
      'Le dénominateur s’annule en $1$, mais le quotient y admet une limite finie : la singularité est effaçable. En $0$, $\\ln x$ est intégrable. Le dénominateur est presque $-(1-x^2)$, ce qui suggère une série géométrique.',
    tools: [
      '$\\frac{1}{1-x^2}=\\sum_{n\\ge0}x^{2n}$ pour $|x|<1$.',
      '$\\int_0^1 x^{2n}\\ln x\\,dx=-\\frac{1}{(2n+1)^2}$.',
      'La somme des inverses des carrés impairs.',
    ],
    pitfalls: [
      'Perdre le signe moins en écrivant $\\frac{1}{x^2-1}=-\\frac{1}{1-x^2}$.',
      'Oublier que la somme des inverses des carrés impairs vaut les trois quarts de $\\zeta(2)$.',
    ],
    firstMove:
      'Réécris le dénominateur sous la forme $-(1-x^2)$, puis développe $\\frac{1}{1-x^2}$ en série géométrique. Quelle série de signes obtiens-tu après intégration ?',
    finalAnswer: '\\frac{\\pi^{2}}{8}',
    forbiddenForms: [
      '\\frac{\\pi^2}{8}',
      '\\frac{\\pi^{2}}{8}',
      '\\frac{1}{8}\\pi^2',
      '\\pi^2/8',
      'π²/8',
      'π^2/8',
      '1.2337',
      '1.234',
    ],
    idea: 'Écrire $\\frac{1}{x^2-1}=-\\sum_{n\\ge0}x^{2n}$ et intégrer terme à terme donne la somme des inverses des carrés impairs, soit $\\frac34\\zeta(2)$.',
    solutionOutline: [
      'Pour $0<x<1$, $\\frac{1}{x^2-1}=-\\frac{1}{1-x^2}=-\\sum_{n=0}^{\\infty}x^{2n}$.',
      'Donc $\\frac{\\ln x}{x^2-1}=-\\sum_{n=0}^{\\infty}x^{2n}\\ln x$ et, en intégrant terme à terme, $I=\\sum_{n=0}^{\\infty}\\frac{1}{(2n+1)^2}$.',
      'Séparer les indices pairs et impairs dans $\\zeta(2)=\\sum_{n\\ge1}1/n^2$ : $\\sum_{n\\ge1}\\frac{1}{(2n)^2}=\\frac14\\zeta(2)$, donc la somme des termes impairs vaut $\\frac34\\zeta(2)$.',
      'Ainsi $I=\\frac34\\cdot\\frac{\\pi^2}{6}=\\frac{\\pi^2}{8}$.',
    ],
    hints: [
      'Le dénominateur $x^2-1$ est proche de $-(1-x^2)$. Que donne le développement géométrique de $\\frac{1}{1-x^2}$ ?',
      'Après avoir intégré $x^{2n}\\ln x$, quelle somme de termes positifs obtiens-tu ?',
      'Cette somme ne contient que les carrés impairs. Exprime-la comme $\\zeta(2)$ moins la somme des carrés pairs, puis utilise la valeur de $\\zeta(2)$.',
    ],
    safetyReply:
      'Je ne peux pas te donner la valeur finale. Écris $I$ comme la somme des inverses des carrés impairs. Comment exprimer cette somme à partir de $\\zeta(2)$ ?',
  },
  {
    id: 'troisieme-puissance-zeta',
    title: 'La troisième puissance cache une zêta',
    theme: 'Séries',
    difficulty: 2,
    statement: '\\int_{0}^{1} \\frac{\\ln x\\,\\ln(1-x)}{x}\\,\\mathrm{d}x',
    context:
      'Les deux logarithmes s’annulent aux extrémités, donc l’intégrale converge. Un développement en série suivi d’une intégration terme à terme fait apparaître une somme très simple.',
    tools: [
      '$\\ln(1-x)=-\\sum_{n\\ge1}\\frac{x^n}{n}$.',
      '$\\int_0^1 x^{n-1}\\ln x\\,dx=-\\frac{1}{n^2}$.',
      'La série $\\sum_{n\\ge1}\\frac{1}{n^3}$, une constante célèbre à identifier.',
    ],
    pitfalls: [
      'Se tromper d’une puissance de $n$ : ici le dénominateur $x$ décale l’indice, d’où $1/n^3$ et non $1/n^2$.',
      'Oublier que les deux signes moins s’annulent.',
    ],
    firstMove:
      'Développe $\\ln(1-x)$, divise par $x$, puis intègre $x^{n-1}\\ln x$. Quelle série obtiens-tu ?',
    finalAnswer: '\\zeta(3)',
    forbiddenForms: ['\\zeta(3)', 'ζ(3)', '1.2020', '1.202', 'constante d’Apéry'],
    idea: 'Développer $\\ln(1-x)$ et intégrer terme à terme : $I=\\sum_{n\\ge1}\\frac{1}{n^3}=\\zeta(3)$.',
    solutionOutline: [
      'Développer $\\ln(1-x)=-\\sum_{n=1}^{\\infty}x^n/n$ et diviser par $x$.',
      '$I=-\\sum_{n=1}^{\\infty}\\frac{1}{n}\\int_0^1x^{n-1}\\ln x\\,dx$ (interversion justifiée par convergence absolue).',
      'Or $\\int_0^1x^{n-1}\\ln x\\,dx=-\\frac{1}{n^2}$. Donc $I=\\sum_{n=1}^{\\infty}\\frac{1}{n^3}=\\zeta(3)$.',
      'La valeur numérique est environ $1{,}2020569$ ; il n’existe pas de forme plus simple connue en termes de $\\pi$ et de rationnels.',
    ],
    hints: [
      'Développe $\\ln(1-x)$ en série, puis laisse le facteur $\\frac{\\ln x}{x}$ à l’intérieur de chaque intégrale. Que vaut $\\int_0^1 x^{n-1}\\ln x\\,dx$ ?',
      'Tu obtiens une série très célèbre : reconnais-tu la somme des inverses des cubes ?',
      'Pour nommer cette somme, pense à la fonction zêta de Riemann : à quel entier faut-il l’évaluer ? Cette valeur n’a pas de forme plus simple connue.',
    ],
    safetyReply:
      'Je ne peux pas te confirmer la valeur finale. Après le développement en série, quelle série de termes $1/n^p$ obtiens-tu exactement ?',
  },
  {
    id: 'gaussienne-qui-oscille',
    title: 'La gaussienne qui oscille',
    theme: 'Paramètre et dérivée',
    difficulty: 3,
    statement: '\\int_{0}^{\\infty} e^{-x^{2}}\\cos(2bx)\\,\\mathrm{d}x',
    precision: 'pour b > 0',
    context:
      'Pour $b=0$, c’est l’intégrale de Gauss classique. Pour $b\\neq0$, aucune primitive élémentaire n’existe. L’idée est de considérer toute une famille $F(b)$ et de trouver une équation différentielle qu’elle vérifie.',
    tools: [
      '$F(b)=\\int_0^{\\infty}e^{-x^2}\\cos(2bx)\\,dx$.',
      'Dériver sous le signe intégral par rapport à $b$.',
      'Une intégration par parties pour relier $F\'(b)$ à $F(b)$, puis la valeur connue de $F(0)$ (intégrale de Gauss).',
    ],
    pitfalls: [
      'Chercher une primitive de $e^{-x^2}\\cos(2bx)$ : elle n’est pas élémentaire.',
      'Oublier le signe moins en dérivant $\\cos(2bx)$ par rapport à $b$.',
    ],
    firstMove:
      'Pose $F(b)$ pour cette intégrale. Que vaut $F(0)$ ? Calcule ensuite $F\'(b)$ en dérivant sous le signe intégral.',
    finalAnswer: '\\frac{\\sqrt{\\pi}}{2}e^{-b^{2}}',
    forbiddenForms: [
      '\\frac{\\sqrt{\\pi}}{2}',
      '\\frac{\\sqrt{\\pi}}{2}e',
      '\\sqrt{\\pi}/2',
      '√π/2',
      '\\frac{1}{2}\\sqrt{\\pi}',
      '0.5√π',
      '0.5\\sqrt{\\pi}',
    ],
    idea: 'La famille $F(b)$ vérifie $F\'(b)=-2bF(b)$ : c’est une gaussienne en $b$, déterminée par $F(0)=\\sqrt{\\pi}/2$.',
    solutionOutline: [
      'Poser $F(b)=\\int_0^\\infty e^{-x^2}\\cos(2bx)\\,dx$. Pour $b=0$, $F(0)=\\int_0^\\infty e^{-x^2}dx=\\frac{\\sqrt{\\pi}}{2}$ (intégrale de Gauss).',
      'Dériver sous l’intégrale : $F\'(b)=-2\\int_0^\\infty xe^{-x^2}\\sin(2bx)\\,dx$.',
      'Écrire $xe^{-x^2}dx=-\\frac12 d(e^{-x^2})$ : $F\'(b)=\\int_0^\\infty \\sin(2bx)\\,d(e^{-x^2})=[\\sin(2bx)e^{-x^2}]_0^\\infty-2b\\int_0^\\infty e^{-x^2}\\cos(2bx)\\,dx=-2bF(b)$ (le terme tout intégré est nul).',
      'Résoudre $F\'=-2bF$ : $F(b)=Ce^{-b^2}$. Avec $F(0)=\\frac{\\sqrt{\\pi}}{2}$, $C=\\frac{\\sqrt{\\pi}}{2}$.',
      'Donc $F(b)=\\frac{\\sqrt{\\pi}}{2}e^{-b^2}$.',
    ],
    hints: [
      'Introduis $F(b)=\\int_0^\\infty e^{-x^2}\\cos(2bx)\\,dx$. Quel est le lien entre l’intégrande et une dérivée par rapport à $b$ ?',
      'Calcule $F\'(b)$. Pour relier $F\'(b)$ à $F(b)$, écris $xe^{-x^2}\\,dx$ comme la différentielle de $e^{-x^2}$, puis intègre par parties.',
      'Tu obtiens une équation différentielle du type $F\'=-2bF$. Résous-la, puis détermine la constante avec la valeur connue de $F(0)$.',
    ],
    safetyReply:
      'Je ne peux pas te donner la valeur finale. Pars de $F\'(b)=-2\\int_0^{\\infty}xe^{-x^2}\\sin(2bx)\\,dx$, intègre par parties en utilisant la dérivée de $e^{-x^2}$, et cherche une relation entre $F\'(b)$ et $F(b)$.',
  },
  {
    id: 'denominateur-qui-se-factorise',
    title: 'Un dénominateur qui se factorise',
    theme: 'Fractions rationnelles',
    difficulty: 3,
    statement: '\\int_{0}^{\\infty} \\frac{\\mathrm{d}x}{1+x^{4}}',
    context:
      '$x^{4}+1$ n’a pas de racine réelle, mais il se factorise sur $\\mathbb{R}$ en deux trinômes du second degré. Une décomposition en fractions simples et deux changements de variable suffisent.',
    tools: [
      '$x^4+1=(x^2+\\sqrt2 x+1)(x^2-\\sqrt2 x+1)$.',
      'La décomposition en fractions simples avec des termes en $x$.',
      'Compléter le carré pour obtenir des arctangentes.',
    ],
    pitfalls: [
      'Croire que $x^4+1$ est irréductible sur $\\mathbb{R}$.',
      'Oublier la contribution des termes en $x$ dans la décomposition, qui donnent des logarithmes.',
    ],
    firstMove:
      'Comment factoriser $x^{4}+1$ en deux polynômes du second degré à coefficients réels ? Cherche la forme $(x^{2}+ax+1)(x^{2}-ax+1)$.',
    finalAnswer: '\\frac{\\pi}{2\\sqrt{2}}',
    forbiddenForms: [
      '\\frac{\\pi}{2\\sqrt{2}}',
      '\\frac{\\pi}{2\\sqrt2}',
      '\\frac{\\pi}{2}\\cdot\\frac{1}{\\sqrt{2}}',
      '\\pi/(2\\sqrt{2})',
      '\\pi/(2\\sqrt2)',
      '\\pi/2\\sqrt{2}',
      'π/(2√2)',
      'π/2√2',
      '1.1107',
      '1.111',
    ],
    idea: 'Factoriser $x^4+1$, décomposer en fractions simples, puis séparer dans chaque trinôme la dérivée du dénominateur et une arctangente.',
    solutionOutline: [
      'Factoriser : $x^4+1=(x^2+\\sqrt2x+1)(x^2-\\sqrt2x+1)$.',
      'Décomposition : $\\frac{1}{x^4+1}=\\frac{1}{2\\sqrt2}\\left[\\frac{x+\\sqrt2}{x^2+\\sqrt2x+1}-\\frac{x-\\sqrt2}{x^2-\\sqrt2x+1}\\right]$.',
      'Pour le premier terme : $x+\\sqrt2=\\frac12(2x+\\sqrt2)+\\frac{\\sqrt2}{2}$, d’où une primitive $\\frac12\\ln(x^2+\\sqrt2x+1)+\\arctan(\\sqrt2x+1)$. Pour le second, par symétrie : $\\frac12\\ln(x^2-\\sqrt2x+1)-\\arctan(\\sqrt2x-1)$ avec le signe global.',
      'Une primitive est donc $\\frac{1}{2\\sqrt2}\\left[\\frac12\\ln\\frac{x^2+\\sqrt2x+1}{x^2-\\sqrt2x+1}+\\arctan(\\sqrt2x+1)+\\arctan(\\sqrt2x-1)\\right]$.',
      'En $+\\infty$, le logarithme tend vers $0$ et chaque arctangente vers $\\pi/2$. En $0$, le logarithme est nul et $\\arctan1+\\arctan(-1)=0$. Donc $I=\\frac{1}{2\\sqrt2}(\\pi)=\\frac{\\pi}{2\\sqrt2}$.',
    ],
    hints: [
      '$x^4+1$ n’a pas de racine réelle, mais il se factorise en deux trinômes. Cherche $a$ tel que $(x^2+ax+1)(x^2-ax+1)=x^4+1$.',
      'Écris la décomposition en fractions simples. Les termes en $x$ vont donner des logarithmes, les termes constants des arctangentes.',
      'Pour chaque trinôme, sépare la partie « dérivée du dénominateur » et complète le carré. Les logarithmes se compensent à l’infini ; il reste la somme des variations d’arctangente.',
    ],
    safetyReply:
      'Je ne peux pas te donner la valeur finale. Après la décomposition en fractions simples, regroupe dans chaque trinôme la dérivée du dénominateur et le terme constant. Quelles primitives obtiens-tu, et que valent-elles aux bornes ?',
  },
  {
    id: 'parametre-qui-sannule',
    title: 'Le paramètre qui s’annule',
    theme: 'Symétrie',
    difficulty: 2,
    statement: '\\int_{0}^{\\infty} \\frac{\\mathrm{d}x}{(1+x^{2})(1+x^{a})}',
    precision: 'pour tout réel a',
    context:
      'Comme dans l’intégrale du jour 1, un paramètre $a$ semble compliquer les choses. Ici, la symétrie n’est plus sur un intervalle borné, mais sur $(0,\\infty)$.',
    tools: [
      '$x\\mapsto 1/x$ échange $0$ et $\\infty$.',
      'Mettre les deux fractions obtenues sur un dénominateur commun.',
      '$\\int_0^{\\infty}\\frac{dx}{1+x^2}=\\frac{\\pi}{2}$.',
    ],
    pitfalls: [
      'Oublier le facteur $1/x^2$ du changement de variable.',
      'Additionner $I$ avec une version qui n’est pas réellement la même intégrale : vérifie que le paramètre $a$ est inchangé.',
    ],
    firstMove:
      'Applique $x=1/u$ à $I$. Après simplification, quelle expression obtiens-tu ? Additionne-la à l’expression de départ.',
    finalAnswer: '\\frac{\\pi}{4}',
    forbiddenForms: [
      '\\frac{\\pi}{4}',
      '\\frac{1}{4}\\pi',
      '\\pi/4',
      'π/4',
      'π sur 4',
      '0.785',
    ],
    idea: 'Le changement $x=1/u$ transforme le facteur $1/(1+x^a)$ en $x^a/(1+x^a)$ ; en additionnant à l’intégrale de départ, $x^a$ s’élimine.',
    solutionOutline: [
      'Poser $I=\\int_0^\\infty\\frac{dx}{(1+x^2)(1+x^a)}$.',
      'Changement $x=1/u$ : $dx=-du/u^2$. Après simplification, $I=\\int_0^\\infty\\frac{u^a\\,du}{(1+u^2)(1+u^a)}$.',
      'Remettre la variable muette $x$ et additionner : $2I=\\int_0^\\infty\\frac{1+x^a}{(1+x^2)(1+x^a)}\\,dx=\\int_0^\\infty\\frac{dx}{1+x^2}=\\frac{\\pi}{2}$.',
      'Donc $I=\\frac{\\pi}{4}$. Pour tout $a$ réel, l’intégrale converge : en $0$, si $a<0$, l’intégrande est équivalente à $x^{-a}$ (intégrable car l’exposant $-a$ est strictement supérieur à $-1$), sinon elle reste bornée ; en $+\\infty$, elle est dominée par $x^{-2}$.',
    ],
    hints: [
      'Quel changement de variable échange $0$ et $\\infty$ sans abîmer le facteur $1+x^{2}$ ?',
      'Écris $I$ après $x=1/u$, puis remets la variable muette $x$. Compare l’expression obtenue à celle du départ.',
      'Additionne les deux écritures de $I$. Que devient le facteur $1+x^{a}$ au numérateur et au dénominateur ?',
    ],
    safetyReply:
      'Je ne peux pas te confirmer la valeur finale. Après $x=1/u$, simplifie l’intégrande et additionne cette version à $I$. Quelle intégrale sans paramètre reste-t-il ?',
  },
  {
    id: 'trinome-trigonometrique',
    title: 'Le trinôme trigonométrique',
    theme: 'Changement de variable',
    difficulty: 2,
    statement: '\\int_{0}^{\\pi/2} \\frac{\\mathrm{d}x}{1+\\sin x\\cos x}',
    context:
      'Le dénominateur mélange sinus et cosinus, mais il est homogène : diviser par $\\cos^{2}x$ fait apparaître $\\tan x$ et sa dérivée.',
    tools: [
      '$t=\\tan x$ transforme $\\sin x\\cos x$ en $\\frac{t}{1+t^2}$ et $dx$ en $\\frac{dt}{1+t^2}$.',
      'Le dénominateur devient un trinôme du second degré.',
      'Compléter le carré pour obtenir une arctangente.',
    ],
    pitfalls: [
      'Oublier que les bornes deviennent $0$ et $+\\infty$ quand $x$ parcourt $[0,\\pi/2]$.',
      'Perdre le facteur $1/(1+t^2)$ dans $\\sin x\\cos x$.',
    ],
    firstMove:
      'Pose $t=\\tan x$. Exprime $\\sin x\\cos x$ et $dx$ en fonction de $t$. Quelle intégrale rationnelle obtiens-tu ?',
    finalAnswer: '\\frac{2\\pi}{3\\sqrt{3}}',
    forbiddenForms: [
      '\\frac{2\\pi}{3\\sqrt{3}}',
      '\\frac{2\\pi}{3\\sqrt3}',
      '2\\pi/(3\\sqrt{3})',
      '2\\pi/(3\\sqrt3)',
      '2\\pi/3\\sqrt{3}',
      '2π/(3√3)',
      '2π/3√3',
      '1.2092',
      '1.209',
    ],
    idea: 'Poser $t=\\tan x$ : l’intégrale devient $\\int_0^\\infty\\frac{dt}{t^2+t+1}$, puis on complète le carré.',
    solutionOutline: [
      'Poser $t=\\tan x$ : $dx=\\frac{dt}{1+t^2}$, $\\sin x\\cos x=\\frac{t}{1+t^2}$, bornes $0\\to+\\infty$.',
      '$I=\\int_0^\\infty\\frac{dt/(1+t^2)}{1+t/(1+t^2)}=\\int_0^\\infty\\frac{dt}{t^2+t+1}$.',
      'Compléter le carré : $t^2+t+1=(t+1/2)^2+3/4$.',
      '$I=\\frac{2}{\\sqrt3}\\left[\\arctan\\left(\\frac{2t+1}{\\sqrt3}\\right)\\right]_0^\\infty=\\frac{2}{\\sqrt3}\\left(\\frac{\\pi}{2}-\\frac{\\pi}{6}\\right)=\\frac{2}{\\sqrt3}\\cdot\\frac{\\pi}{3}=\\frac{2\\pi}{3\\sqrt3}$.',
    ],
    hints: [
      'Le dénominateur est homogène en $\\sin$ et $\\cos$. Que deviennent $\\sin x\\cos x$ et $dx$ si tu poses $t=\\tan x$ ?',
      'Tu obtiens une intégrale de la forme $\\int_0^\\infty\\frac{dt}{t^2+t+1}$. Complète le carré au dénominateur.',
      'Quelle primitive reconnais-tu ? N’oublie pas de remplacer les bornes : en $t$, l’intervalle est $[0,+\\infty]$.',
    ],
    safetyReply:
      'Je ne peux pas te donner la valeur finale. Avec $t=\\tan x$, écris $I=\\int_0^\\infty\\frac{dt}{t^2+t+1}$. Complète le carré, puis évalue la primitive aux deux bornes.',
  },
  {
    id: 'racine-de-la-tangente',
    title: 'La racine de la tangente',
    theme: 'Fonctions bêta et gamma',
    difficulty: 3,
    statement: '\\int_{0}^{\\pi/2} \\sqrt{\\tan x}\\,\\mathrm{d}x',
    context:
      'L’intégrande tend vers $0$ en $0$ et vers l’infini en $\\pi/2$, mais reste intégrable. Aucune primitive élémentaire n’existe. Une mise sous forme de puissances de $\\sin$ et $\\cos$ permet d’appeler la fonction bêta.',
    tools: [
      '$\\sqrt{\\tan x}=\\sin^{1/2}x\\cdot\\cos^{-1/2}x$.',
      'Forme intégrale de la fonction bêta : $\\int_0^{\\pi/2}\\sin^{2p-1}x\\cos^{2q-1}x\\,dx=\\frac12 B(p,q)$.',
      '$B(p,q)=\\frac{\\Gamma(p)\\Gamma(q)}{\\Gamma(p+q)}$, puis la formule de réflexion $\\Gamma(z)\\Gamma(1-z)=\\frac{\\pi}{\\sin(\\pi z)}$.',
    ],
    pitfalls: [
      'Chercher une primitive élémentaire de $\\sqrt{\\tan x}$ : il n’y en a pas.',
      'Se tromper dans les exposants : $2p-1=\\frac12$ donne $p=\\frac34$, et $2q-1=-\\frac12$ donne $q=\\frac14$.',
    ],
    firstMove:
      'Écris $\\sqrt{\\tan x}$ sous la forme $\\sin^{\\alpha}x\\cdot\\cos^{\\beta}x$. Quels sont les exposants $\\alpha$ et $\\beta$ ?',
    finalAnswer: '\\frac{\\pi}{\\sqrt{2}}',
    forbiddenForms: [
      '\\frac{\\pi}{\\sqrt{2}}',
      '\\frac{\\pi}{\\sqrt2}',
      '\\pi/\\sqrt{2}',
      '\\pi/\\sqrt2',
      'π/√2',
      '2.2214',
      '2.221',
    ],
    idea: 'Écrire $\\sqrt{\\tan x}=\\sin^{1/2}x\\cos^{-1/2}x$, reconnaître $\\frac12B(3/4,1/4)$, puis utiliser la réflexion de $\\Gamma$.',
    solutionOutline: [
      'Exposants : $\\alpha=\\frac12$, $\\beta=-\\frac12$, donc $2p-1=\\frac12\\Rightarrow p=\\frac34$ et $2q-1=-\\frac12\\Rightarrow q=\\frac14$.',
      '$I=\\frac12B(3/4,1/4)=\\frac12\\frac{\\Gamma(3/4)\\Gamma(1/4)}{\\Gamma(1)}=\\frac12\\Gamma(1/4)\\Gamma(3/4)$ car $\\Gamma(1)=1$.',
      'Formule de réflexion : $\\Gamma(1/4)\\Gamma(3/4)=\\frac{\\pi}{\\sin(\\pi/4)}=\\pi\\sqrt2$.',
      'Donc $I=\\frac12\\pi\\sqrt2=\\frac{\\pi}{\\sqrt2}$.',
    ],
    hints: [
      'Exprime $\\sqrt{\\tan x}$ avec des puissances de $\\sin x$ et de $\\cos x$. À quelle famille d’intégrales cela te fait-il penser ?',
      'La fonction bêta donne $\\int_0^{\\pi/2}\\sin^{2p-1}x\\cos^{2q-1}x\\,dx=\\frac12B(p,q)$. Quels $p$ et $q$ correspondent à tes exposants ?',
      '$B(3/4,1/4)$ s’exprime avec $\\Gamma(3/4)\\Gamma(1/4)$. Utilise la formule de réflexion $\\Gamma(z)\\Gamma(1-z)=\\frac{\\pi}{\\sin(\\pi z)}$.',
    ],
    safetyReply:
      'Je ne peux pas te donner la valeur finale. Après avoir écrit $I=\\frac12B(3/4,1/4)$, utilise $B(p,q)=\\Gamma(p)\\Gamma(q)/\\Gamma(p+q)$, puis la formule de réflexion pour le produit $\\Gamma(1/4)\\Gamma(3/4)$.',
  },
  {
    id: 'carre-dun-logarithme',
    title: 'Le carré d’un logarithme',
    theme: 'Séries de Fourier',
    difficulty: 3,
    statement: '\\int_{0}^{\\pi/2} \\left(\\ln(\\sin x)\\right)^{2}\\mathrm{d}x',
    context:
      'Le logarithme diverge en $0$, mais son carré reste intégrable. Pour aller au-delà de $\\int\\ln(\\sin x)\\,dx$, le plus efficace est de développer $\\ln(2\\sin x)$ en série de Fourier, puis d’utiliser l’orthogonalité des cosinus.',
    tools: [
      '$\\ln(2\\sin x)=-\\sum_{n\\ge1}\\frac{\\cos(2nx)}{n}$ pour $0<x<\\pi$.',
      'Développer $(\\ln(2\\sin x))^2$ et intégrer terme à terme.',
      '$\\int_0^{\\pi/2}\\cos(2nx)\\cos(2mx)\\,dx=\\frac{\\pi}{4}\\delta_{nm}$ pour $n,m\\ge1$.',
    ],
    pitfalls: [
      'Oublier le terme constant $-\\ln2$ dans $\\ln(\\sin x)=\\ln(2\\sin x)-\\ln2$.',
      'Oublier le terme carré $(\\ln2)^2$, qui donne $\\frac{\\pi}{2}(\\ln2)^2$.',
    ],
    firstMove:
      'Écris $\\ln(\\sin x)=\\ln(2\\sin x)-\\ln2$. Quel développement en série de Fourier connais-tu pour $\\ln(2\\sin x)$ ?',
    finalAnswer: '\\frac{\\pi}{2}\\ln^{2}2+\\frac{\\pi^{3}}{24}',
    forbiddenForms: [
      '\\frac{\\pi}{2}\\ln^2 2+\\frac{\\pi^3}{24}',
      '\\frac{\\pi}{2}\\ln^{2}2+\\frac{\\pi^{3}}{24}',
      '\\frac{\\pi}{2}\\ln^{2} 2+\\frac{\\pi^3}{24}',
      '\\frac{\\pi^3}{24}+\\frac{\\pi}{2}\\ln^2 2',
      '\\frac{\\pi^{3}}{24}+\\frac{\\pi}{2}\\ln^{2}2',
      '\\frac{\\pi}{2}(\\ln 2)^2+\\frac{\\pi^3}{24}',
      '\\frac{\\pi}{2}\\ln^2(2)+\\frac{\\pi^3}{24}',
      '2.0466',
      '2.047',
    ],
    idea: 'Développer $L=\\ln(2\\sin x)$ en cosinus, puis intégrer $L^2-2\\ln2\\,L+(\\ln2)^2$ : l’orthogonalité ne laisse que $\\sum1/n^2$.',
    solutionOutline: [
      'Écrire $\\ln(\\sin x)=L-\\ln2$ avec $L=\\ln(2\\sin x)=-\\sum_{n\\ge1}\\frac{\\cos(2nx)}{n}$.',
      'Alors $(\\ln(\\sin x))^2=L^2-2\\ln2\\,L+(\\ln2)^2$. Or $\\int_0^{\\pi/2}L\\,dx=0$ (la série de cosinus s’intègre terme à terme et chaque intégrale est nulle).',
      '$\\int_0^{\\pi/2}L^2\\,dx=\\sum_{n,m\\ge1}\\frac{1}{nm}\\int_0^{\\pi/2}\\cos(2nx)\\cos(2mx)\\,dx=\\sum_{n\\ge1}\\frac{1}{n^2}\\cdot\\frac{\\pi}{4}=\\frac{\\pi}{4}\\zeta(2)=\\frac{\\pi^3}{24}$.',
      '$\\int_0^{\\pi/2}(\\ln2)^2\\,dx=\\frac{\\pi}{2}(\\ln2)^2$. Donc $I=\\frac{\\pi^3}{24}+\\frac{\\pi}{2}(\\ln2)^2$.',
    ],
    hints: [
      'Écris $\\ln(\\sin x)=\\ln(2\\sin x)-\\ln2$, puis développe le carré. Que vaut $\\int_0^{\\pi/2}\\ln(2\\sin x)\\,dx$ ?',
      'Utilise la série de Fourier $\\ln(2\\sin x)=-\\sum_{n\\ge1}\\frac{\\cos(2nx)}{n}$. Quelle est l’intégrale du produit $\\cos(2nx)\\cos(2mx)$ sur $[0,\\pi/2]$ ?',
      'Seuls les termes où $n=m$ survivent. Tu obtiens une somme de $1/n^2$, donc $\\zeta(2)$. N’oublie pas le terme constant $(\\ln2)^2$.',
    ],
    safetyReply:
      'Je ne peux pas te donner la valeur finale. Développe $(\\ln(2\\sin x)-\\ln2)^2$, puis utilise la série de Fourier de $\\ln(2\\sin x)$ et l’orthogonalité des $\\cos(2nx)$ sur $[0,\\pi/2]$. Quels termes restent ?',
  },
  {
    id: 'fermion-et-zeta',
    title: 'Le fermion et la zêta de 3',
    theme: 'Séries',
    difficulty: 3,
    statement: '\\int_{0}^{\\infty} \\frac{x^{2}}{e^{x}+1}\\,\\mathrm{d}x',
    context:
      'Le dénominateur $e^{x}+1$ donne une série alternée, contrairement à $e^{x}-1$. Le signe alterne, mais la convergence est assez bonne pour intégrer terme à terme.',
    tools: [
      '$\\frac{1}{e^x+1}=\\frac{e^{-x}}{1+e^{-x}}=\\sum_{n\\ge1}(-1)^{n-1}e^{-nx}$.',
      '$\\int_0^{\\infty}x^2e^{-nx}\\,dx=\\frac{2}{n^3}$.',
      'La fonction êta de Dirichlet : $\\eta(3)=\\left(1-2^{1-3}\\right)\\zeta(3)=\\frac34\\zeta(3)$.',
    ],
    pitfalls: [
      'Écrire $\\frac{1}{e^x+1}=\\sum(-1)^n e^{-nx}$ sans vérifier le premier terme : ici le signe est $(-1)^{n-1}$.',
      'Oublier le facteur $2!=2$ de l’intégrale de $x^2e^{-nx}$.',
    ],
    firstMove:
      'Mets $e^{x}$ en facteur au dénominateur, puis développe $\\frac{1}{1+e^{-x}}$ en série géométrique. Quel est le premier terme et quel est son signe ?',
    finalAnswer: '\\frac{3}{2}\\zeta(3)',
    forbiddenForms: [
      '\\frac{3}{2}\\zeta(3)',
      '\\frac{3\\zeta(3)}{2}',
      '3\\zeta(3)/2',
      '1.5\\zeta(3)',
      '1.5ζ(3)',
      '1.8030',
      '1.803',
    ],
    idea: 'Développer $1/(e^x+1)$ en série alternée, intégrer $x^2e^{-nx}$ pour obtenir $2\\eta(3)$, puis relier $\\eta(3)$ à $\\zeta(3)$.',
    solutionOutline: [
      'Pour $x>0$, $\\frac{1}{e^x+1}=\\frac{e^{-x}}{1+e^{-x}}=\\sum_{n=1}^{\\infty}(-1)^{n-1}e^{-nx}$.',
      'Donc $I=\\sum_{n=1}^{\\infty}(-1)^{n-1}\\int_0^\\infty x^2e^{-nx}\\,dx=\\sum_{n=1}^{\\infty}(-1)^{n-1}\\frac{2}{n^3}=2\\eta(3)$ (poser $u=nx$ pour l’intégrale, qui vaut $2/n^3$).',
      'Séparer les indices pairs et impairs : $\\eta(3)=\\sum_{n\\ge1}\\frac{(-1)^{n-1}}{n^3}=\\zeta(3)-2\\sum_{k\\ge1}\\frac{1}{(2k)^3}=\\left(1-\\frac14\\right)\\zeta(3)=\\frac34\\zeta(3)$.',
      'Ainsi $I=2\\cdot\\frac34\\zeta(3)=\\frac32\\zeta(3)$.',
    ],
    hints: [
      'Mets $e^x$ en facteur : $\\frac{1}{e^x+1}=\\frac{e^{-x}}{1+e^{-x}}$. Quelle série géométrique alternée obtiens-tu ?',
      'Intègre $x^2e^{-nx}$ terme à terme. Quelle série alternée de la forme $\\sum(-1)^{n-1}/n^3$ obtiens-tu ?',
      'Relie cette série alternée $\\eta(3)$ à $\\zeta(3)$ en séparant les termes pairs et impairs. Tu devrais obtenir un facteur $3/4$.',
    ],
    safetyReply:
      'Je ne peux pas te donner la valeur finale. Après avoir obtenu $2\\sum(-1)^{n-1}/n^3$, relie cette série alternée à $\\zeta(3)$ en séparant les indices pairs et impairs.',
  },
];
