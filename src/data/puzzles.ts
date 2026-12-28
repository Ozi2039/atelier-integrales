export type PuzzleDifficulty = 1 | 2 | 3;

export interface MathPuzzle {
  id: string;
  title: string;
  theme: string;
  difficulty: PuzzleDifficulty;
  /** French statement. May contain inline $...$ LaTeX. */
  statement: string;
  hints: [string, string, string];
  /** Exact expected answer, plain number or LaTeX (e.g. "42", "\\\\frac{1}{6}"). */
  answer: string;
  /** Short note for the answer checker and the student, e.g. "Donne un entier." */
  answerNote?: string;
  /** Short explanation, shown only after a correct verdict. */
  explanation: string;
}

/**
 * Curated math puzzles. Every statement is self-contained and has one exact
 * answer. Hints guide without stating the answer, and the explanation is only
 * shown once the AI checker has accepted the student's answer.
 */
export const CURATED_PUZZLES: MathPuzzle[] = [
  {
    id: 'carres-parfaits',
    title: 'Les carrés parfaits',
    theme: 'Arithmétique',
    difficulty: 1,
    statement:
      'Combien de carrés parfaits (carrés d’entiers positifs) y a-t-il entre 1 et 1000 inclus ?',
    hints: [
      'Les carrés parfaits sont $1^2, 2^2, 3^2, \\ldots$',
      'Cherche le plus grand entier $n$ dont le carré est inférieur ou égal à 1000.',
      '$31^2 = 961$ et $32^2 = 1024$.',
    ],
    answer: '31',
    answerNote: 'Donne un nombre entier.',
    explanation:
      '$31^2 = 961 \\le 1000$ et $32^2 = 1024 > 1000$. Il y a donc 31 carrés parfaits : $1^2$ jusqu’à $31^2$.',
  },
  {
    id: 'code-trois-chiffres',
    title: 'Le code à trois chiffres',
    theme: 'Combinatoire',
    difficulty: 1,
    statement:
      'Un code est formé de trois chiffres tous distincts, choisis parmi 1, 2, 3, 4 et 5. Combien de codes différents peut-on former ?',
    hints: [
      'Choisis d’abord le premier chiffre : combien de possibilités ?',
      'Pour le deuxième chiffre, il reste 4 choix ; pour le troisième, il en reste 3.',
      'Multiplie les nombres de choix : $5 \\times 4 \\times 3$.',
    ],
    answer: '60',
    answerNote: 'Donne un nombre entier.',
    explanation:
      'Il y a 5 choix pour le premier chiffre, 4 pour le deuxième et 3 pour le troisième : $5 \\times 4 \\times 3 = 60$ codes.',
  },
  {
    id: 'deux-des-sept',
    title: 'La somme de deux dés',
    theme: 'Probabilités',
    difficulty: 1,
    statement:
      'On lance deux dés équilibrés à six faces. Quelle est la probabilité que la somme des deux dés soit égale à 7 ?',
    hints: [
      'Combien y a-t-il de résultats possibles pour le couple de deux dés ?',
      'Liste les couples dont la somme vaut 7 : $(1,6)$, $(2,5)$, et ainsi de suite.',
      'Il y a 6 couples favorables sur 36 résultats équiprobables.',
    ],
    answer: '\\frac{1}{6}',
    answerNote: 'Donne la valeur exacte.',
    explanation:
      'Il y a $6 \\times 6 = 36$ résultats équiprobables. Six donnent une somme de 7 : $(1,6)$, $(2,5)$, $(3,4)$, $(4,3)$, $(5,2)$ et $(6,1)$. La probabilité vaut $\\frac{6}{36} = \\frac{1}{6}$.',
  },
  {
    id: 'somme-1-100',
    title: 'La somme de 1 à 100',
    theme: 'Astuces de calcul',
    difficulty: 1,
    statement: 'Quelle est la somme de tous les entiers de 1 à 100 ?',
    hints: [
      'Associe le premier nombre avec le dernier, le deuxième avec l’avant-dernier, et ainsi de suite.',
      'Chaque paire formée avec 1 et 100, 2 et 99, etc. a la même somme.',
      'Il y a 50 paires et chacune vaut 101.',
    ],
    answer: '5050',
    answerNote: 'Donne un nombre entier.',
    explanation:
      '$1+100 = 2+99 = \\ldots = 101$. Il y a 50 paires, donc la somme vaut $50 \\times 101 = 5050$.',
  },
  {
    id: 'quatre-consecutifs',
    title: 'Quatre nombres consécutifs',
    theme: 'Algèbre',
    difficulty: 2,
    statement:
      'Trouve quatre nombres entiers consécutifs dont la somme vaut 2026. Quel est le plus petit de ces quatre nombres ?',
    hints: [
      'Appelle $n$ le plus petit des quatre nombres. Les trois autres s’écrivent $n+1$, $n+2$ et $n+3$.',
      'La somme vaut donc $4n + 6$.',
      'Résous $4n + 6 = 2026$.',
    ],
    answer: '505',
    answerNote: 'Donne un nombre entier.',
    explanation:
      '$n + (n+1) + (n+2) + (n+3) = 4n + 6 = 2026$, donc $4n = 2020$ et $n = 505$. Les nombres sont 505, 506, 507 et 508.',
  },
  {
    id: 'multiple-plus-un',
    title: 'Le multiple qui devient commun',
    theme: 'Arithmétique',
    difficulty: 2,
    statement:
      'Quel est le plus petit nombre entier positif qui, lorsqu’on lui ajoute 1, devient un multiple de 2, de 3, de 4, de 5 et de 6 ?',
    hints: [
      'Le nombre $n+1$ doit être un multiple commun de 2, 3, 4, 5 et 6.',
      'Cherche le plus petit commun multiple de ces cinq nombres.',
      'Le ppcm de 2, 3, 4, 5 et 6 vaut 60.',
    ],
    answer: '59',
    answerNote: 'Donne un nombre entier.',
    explanation:
      'Le plus petit multiple commun de 2, 3, 4, 5 et 6 est 60. Le plus petit entier positif qui devient un multiple de tous ces nombres après addition de 1 est donc $60 - 1 = 59$.',
  },
  {
    id: 'lievre-tortue',
    title: 'Le lièvre et la tortue',
    theme: 'Vitesse',
    difficulty: 2,
    statement:
      'La tortue avance à 1 km/h. Le lièvre part 2 heures après elle, à 5 km/h, sur la même route. Combien de temps, en heures, faut-il au lièvre pour rattraper la tortue à partir de son propre départ ?',
    hints: [
      'Quand le lièvre part, quelle distance la tortue a-t-elle déjà parcourue ?',
      'En une heure, le lièvre gagne 4 km sur la tortue.',
      'Il doit combler 2 km d’avance : combien de temps lui faut-il ?',
    ],
    answer: '\\frac{1}{2}',
    answerNote: 'Donne la durée exacte en heures (fraction ou décimal exact acceptés).',
    explanation:
      'À l’heure où le lièvre part, la tortue a 2 km d’avance. Le lièvre la rattrape à la vitesse relative $5-1=4$ km/h. Il lui faut donc $2 \\div 4 = \\frac{1}{2}$ heure, soit 30 minutes.',
  },
  {
    id: 'equation-log',
    title: 'L’équation logarithmique',
    theme: 'Analyse',
    difficulty: 2,
    statement: 'Quelle est la solution réelle de l’équation $\\ln(x) + \\ln(x - 1) = \\ln 6$ ?',
    hints: [
      'Le domaine de définition impose $x > 1$.',
      'Utilise $\\ln a + \\ln b = \\ln(ab)$ pour écrire $\\ln(x(x-1)) = \\ln 6$.',
      'Déduis $x(x-1) = 6$, résous l’équation du second degré, puis rejette la racine hors du domaine.',
    ],
    answer: '3',
    answerNote: 'Donne un nombre entier.',
    explanation:
      '$x(x-1) = 6$ donne $x^2 - x - 6 = 0$, soit $x = 3$ ou $x = -2$. Comme $x > 1$, la seule solution est $x = 3$.',
  },
  {
    id: 'systeme-symetrique',
    title: 'Le système symétrique',
    theme: 'Algèbre',
    difficulty: 2,
    statement:
      'Deux nombres réels $x$ et $y$ vérifient $x + y = 10$ et $x^2 + y^2 = 52$. Quel est le produit $xy$ ?',
    hints: [
      'Développe $(x+y)^2$.',
      'Tu obtiens $(x+y)^2 = x^2 + y^2 + 2xy$.',
      'Remplace $x+y$ et $x^2+y^2$ par leurs valeurs, puis isole $xy$.',
    ],
    answer: '24',
    answerNote: 'Donne un nombre entier.',
    explanation:
      '$(x+y)^2 = x^2 + y^2 + 2xy$, donc $100 = 52 + 2xy$ et $2xy = 48$, d’où $xy = 24$.',
  },
  {
    id: 'trigo-demi-angle',
    title: 'Le produit trigonométrique',
    theme: 'Trigonométrie',
    difficulty: 2,
    statement:
      'Quelle est la valeur exacte de $\\sin\\left(\\frac{\\pi}{12}\\right)\\cos\\left(\\frac{\\pi}{12}\\right)$ ?',
    hints: [
      'Utilise l’identité $\\sin(2a) = 2\\sin a\\cos a$.',
      'Ici $2a = \\frac{\\pi}{6}$, donc l’expression vaut $\\frac{1}{2}\\sin\\left(\\frac{\\pi}{6}\\right)$.',
      'Calcule $\\sin\\left(\\frac{\\pi}{6}\\right)$, puis divise par 2.',
    ],
    answer: '\\frac{1}{4}',
    answerNote: 'Donne la valeur exacte, sans arrondi.',
    explanation:
      '$\\sin a\\cos a = \\frac{1}{2}\\sin(2a)$. Avec $a = \\frac{\\pi}{12}$, on obtient $\\frac{1}{2}\\sin\\left(\\frac{\\pi}{6}\\right) = \\frac{1}{2} \\times \\frac{1}{2} = \\frac{1}{4}$.',
  },
  {
    id: 'deux-derniers-chiffres',
    title: 'Les deux derniers chiffres',
    theme: 'Arithmétique',
    difficulty: 2,
    statement: 'Quels sont les deux derniers chiffres du nombre $7^{2026}$ ?',
    hints: [
      'Les deux derniers chiffres sont le reste de la division par $100$.',
      'Calcule les puissances de $7$ modulo $100$ jusqu’à trouver un cycle.',
      'Tu verras que $7^4 \\equiv 1 \\pmod{100}$. Écris $2026 = 4 \\times 506 + 2$, puis réduis.',
    ],
    answer: '49',
    answerNote:
      'Donne un nombre entier de deux chiffres (avec un zéro initial si nécessaire, par exemple 07).',
    explanation:
      '$7^4 = 2401 \\equiv 1 \\pmod{100}$. Or $2026 = 4 \\times 506 + 2$, donc $7^{2026} \\equiv 7^2 \\equiv 49 \\pmod{100}$. Les deux derniers chiffres sont 49.',
  },
  {
    id: 'integrale-sin-carre',
    title: 'L’intégrale du sinus carré',
    theme: 'Analyse',
    difficulty: 2,
    statement:
      'Calcule la valeur exacte de l’intégrale $\\displaystyle\\int_0^{\\pi/2} \\sin^2 x\\,dx$.',
    hints: [
      'Utilise la linéarisation $\\sin^2 x = \\frac{1 - \\cos(2x)}{2}$.',
      'Une primitive de $\\frac{1 - \\cos(2x)}{2}$ est $\\frac{x}{2} - \\frac{\\sin(2x)}{4}$.',
      'Évalue cette primitive entre $0$ et $\\frac{\\pi}{2}$.',
    ],
    answer: '\\frac{\\pi}{4}',
    answerNote: 'Donne la valeur exacte, sans arrondi.',
    explanation:
      '$\\sin^2 x = \\frac{1 - \\cos(2x)}{2}$, donc $\\int_0^{\\pi/2} \\sin^2 x\\,dx = \\left[\\frac{x}{2} - \\frac{\\sin(2x)}{4}\\right]_0^{\\pi/2} = \\frac{\\pi}{4}$.',
  },
  {
    id: 'somme-diviseurs',
    title: 'La somme des diviseurs',
    theme: 'Arithmétique',
    difficulty: 2,
    statement: 'Quelle est la somme de tous les diviseurs positifs de 360 ?',
    hints: [
      'Décompose 360 en facteurs premiers.',
      '$360 = 2^3 \\times 3^2 \\times 5$.',
      'La somme des diviseurs est multiplicative : $\\sigma(2^3)\\sigma(3^2)\\sigma(5)$, et $\\sigma(p^a) = 1 + p + \\cdots + p^a$.',
    ],
    answer: '1170',
    answerNote: 'Donne un nombre entier.',
    explanation:
      '$360 = 2^3 \\times 3^2 \\times 5$, donc $\\sigma(360) = \\frac{2^4-1}{2-1} \\times \\frac{3^3-1}{3-1} \\times \\frac{5^2-1}{5-1} = 15 \\times 13 \\times 6 = 1170$.',
  },
  {
    id: 'complexe-module',
    title: 'Le module du produit',
    theme: 'Nombres complexes',
    difficulty: 2,
    statement: 'Quel est le carré du module du nombre complexe $z = (3 + 4i)(1 - i)$ ?',
    hints: [
      'Le module d’un produit est le produit des modules.',
      'Calcule $|3+4i|^2 = 3^2 + 4^2$ et $|1-i|^2 = 1^2 + (-1)^2$.',
      'Multiplie ces deux carrés de modules.',
    ],
    answer: '50',
    answerNote: 'Donne un nombre entier.',
    explanation:
      '$|(3+4i)(1-i)|^2 = |3+4i|^2 \\times |1-i|^2 = (9+16)(1+1) = 25 \\times 2 = 50$.',
  },
  {
    id: 'esperance-trois-des',
    title: 'L’espérance de trois dés',
    theme: 'Probabilités',
    difficulty: 2,
    statement:
      'On lance trois dés équilibrés à six faces et on additionne les résultats. Quelle est l’espérance exacte de cette somme ?',
    hints: [
      'L’espérance d’une somme est la somme des espérances.',
      'L’espérance d’un dé à six faces vaut $\\frac{1+2+3+4+5+6}{6} = \\frac{7}{2}$.',
      'Additionne trois fois cette valeur.',
    ],
    answer: '\\frac{21}{2}',
    answerNote: 'Donne la valeur exacte (fraction ou décimal exact acceptés).',
    explanation:
      'Chaque dé a pour espérance $\\frac{1+2+3+4+5+6}{6} = \\frac{7}{2}$. Par linéarité, l’espérance de la somme vaut $3 \\times \\frac{7}{2} = \\frac{21}{2} = 10{,}5$.',
  },
  {
    id: 'hanoi',
    title: 'La tour de Hanoï',
    theme: 'Suites',
    difficulty: 2,
    statement:
      'Combien de déplacements minimaux faut-il pour déplacer une tour de 12 disques d’une tige vers une autre, selon les règles de la tour de Hanoï (un seul disque à la fois, jamais un grand disque sur un plus petit) ?',
    hints: [
      'Note $T_n$ le nombre minimal de déplacements pour $n$ disques.',
      'Pour déplacer $n$ disques, on déplace d’abord $n-1$ disques, puis le grand disque, puis à nouveau $n-1$ disques : $T_n = 2T_{n-1} + 1$, avec $T_1 = 1$.',
      'Déduis la formule $T_n = 2^n - 1$, puis applique-la avec $n = 12$.',
    ],
    answer: '4095',
    answerNote: 'Donne un nombre entier.',
    explanation:
      '$T_n = 2T_{n-1} + 1$ et $T_1 = 1$ donnent $T_n = 2^n - 1$. Pour $n = 12$ : $2^{12} - 1 = 4096 - 1 = 4095$.',
  },
  {
    id: 'ficelle-terre',
    title: 'La ficelle autour de la Terre',
    theme: 'Géométrie',
    difficulty: 2,
    statement:
      'On entoure la Terre d’une ficelle au niveau de l’équateur (on suppose que le tour mesure 40 000 km). On rallonge la ficelle de 1 mètre, puis on la soulève uniformément. Quelle hauteur exacte, en mètres, atteint-elle au-dessus du sol ?',
    hints: [
      'La ficelle forme un cercle. Son tour vaut $2\\pi R$ où $R$ est son rayon.',
      'Augmenter le tour de 1 mètre augmente le rayon de $\\Delta R$ tel que $2\\pi \\Delta R = 1$.',
      'Le rayon de la Terre n’intervient pas : la hauteur cherchée est $\\Delta R$.',
    ],
    answer: '\\frac{1}{2\\pi}',
    answerNote: 'Donne la valeur exacte en mètres, sans arrondi.',
    explanation:
      'Le tour initial vaut $2\\pi R$ et le nouveau $2\\pi(R+h)$, avec $2\\pi(R+h)-2\\pi R = 1$ m. Donc $h = \\frac{1}{2\\pi}$ m, soit environ 0,159 m (environ 16 cm).',
  },
  {
    id: 'serie-telescopique',
    title: 'La série télescopique',
    theme: 'Analyse',
    difficulty: 3,
    statement:
      'Quelle est la valeur exacte de la somme $\\displaystyle\\sum_{n=1}^{+\\infty} \\frac{1}{n(n+1)}$ ?',
    hints: [
      'Décompose $\\frac{1}{n(n+1)}$ en fractions simples.',
      '$\\frac{1}{n(n+1)} = \\frac{1}{n} - \\frac{1}{n+1}$.',
      'Écris la somme des $N$ premiers termes : presque tous les termes se simplifient. Fais tendre $N$ vers $+\\infty$.',
    ],
    answer: '1',
    answerNote: 'Donne un nombre entier.',
    explanation:
      '$\\frac{1}{n(n+1)} = \\frac{1}{n} - \\frac{1}{n+1}$. La somme partielle vaut $1 - \\frac{1}{N+1}$, donc la série converge vers $1$.',
  },
  {
    id: 'optim-boite',
    title: 'La boîte sans couvercle',
    theme: 'Optimisation',
    difficulty: 3,
    statement:
      'Une boîte sans couvercle a une base carrée de côté $x$ (en cm) et un volume de 32 cm³. Quelle valeur de $x$ minimise l’aire totale de la boîte ?',
    hints: [
      'Si la base mesure $x$ de côté, la hauteur vaut $h = \\frac{32}{x^2}$.',
      'L’aire totale (base plus quatre faces latérales) vaut $A(x) = x^2 + 4xh = x^2 + \\frac{128}{x}$.',
      'Calcule $A\'(x) = 2x - \\frac{128}{x^2}$, résous $A\'(x) = 0$ et vérifie qu’il s’agit bien d’un minimum.',
    ],
    answer: '4',
    answerNote: 'Donne un nombre entier (en cm).',
    explanation:
      '$h = \\frac{32}{x^2}$, donc $A(x) = x^2 + \\frac{128}{x}$. $A\'(x) = 2x - \\frac{128}{x^2} = 0$ donne $x^3 = 64$, soit $x = 4$ cm. Pour $0 < x < 4$, $A\'(x) < 0$ ; pour $x > 4$, $A\'(x) > 0$ : c’est bien un minimum.',
  },
  {
    id: 'integrale-xe-x',
    title: 'L’intégrale par parties',
    theme: 'Analyse',
    difficulty: 3,
    statement: 'Calcule la valeur exacte de l’intégrale $\\displaystyle\\int_0^1 x e^x\\,dx$.',
    hints: [
      'Intègre par parties avec $u = x$ et $dv = e^x\\,dx$.',
      '$u\' = 1$ et $v = e^x$, donc $\\int x e^x\\,dx = x e^x - \\int e^x\\,dx = x e^x - e^x + C$.',
      'Évalue $x e^x - e^x$ entre $0$ et $1$.',
    ],
    answer: '1',
    answerNote: 'Donne un nombre entier.',
    explanation:
      'Par parties, $\\int x e^x\\,dx = x e^x - e^x$. Donc $\\int_0^1 x e^x\\,dx = \\left[x e^x - e^x\\right]_0^1 = (e - e) - (0 - 1) = 1$.',
  },
  {
    id: 'pgcd-puissances',
    title: 'Le pgcd des puissances',
    theme: 'Arithmétique',
    difficulty: 3,
    statement:
      'Quel est le plus grand commun diviseur de $2^{60} - 1$ et de $2^{45} - 1$ ?',
    hints: [
      'Retiens l’identité $\\gcd(a^m - 1, a^n - 1) = a^{\\gcd(m,n)} - 1$.',
      'Calcule $\\gcd(60, 45)$.',
      'Remplace dans la formule avec $a = 2$, puis calcule.',
    ],
    answer: '32767',
    answerNote: 'Donne un nombre entier.',
    explanation:
      '$\\gcd(60,45) = 15$, donc $\\gcd(2^{60}-1, 2^{45}-1) = 2^{15} - 1 = 32768 - 1 = 32767$.',
  },
  {
    id: 'triangle-cercle',
    title: 'Le triangle inscrit',
    theme: 'Géométrie',
    difficulty: 3,
    statement: 'Quelle est l’aire maximale d’un triangle inscrit dans un cercle de rayon 2 ?',
    hints: [
      'À rayon fixé, le triangle d’aire maximale est le triangle équilatéral.',
      'Pour un triangle équilatéral inscrit dans un cercle de rayon $R$, on a $R = \\frac{a}{\\sqrt{3}}$, donc $a = R\\sqrt{3}$.',
      'Calcule l’aire $\\frac{\\sqrt{3}}{4}a^2$ avec $R = 2$.',
    ],
    answer: '3\\sqrt{3}',
    answerNote: 'Donne la valeur exacte, sans arrondi.',
    explanation:
      'Le triangle d’aire maximale est l’équilatéral, de côté $a = R\\sqrt{3} = 2\\sqrt{3}$. Son aire vaut $\\frac{\\sqrt{3}}{4}a^2 = \\frac{\\sqrt{3}}{4} \\times 12 = 3\\sqrt{3}$.',
  },
  {
    id: 'fourmi-cube',
    title: 'La fourmi sur le cube',
    theme: 'Géométrie',
    difficulty: 3,
    statement:
      'Une fourmi veut aller d’un sommet d’un cube au sommet opposé en marchant sur la surface. L’arête du cube mesure 3 cm. Quelle est la longueur exacte du plus court chemin, en centimètres ?',
    hints: [
      'Déplie deux faces voisines du cube pour les mettre à plat.',
      'Sur ce patron, le chemin le plus court est un segment de droite. Quelles sont les dimensions du rectangle obtenu ?',
      'Le rectangle mesure 6 cm sur 3 cm : applique le théorème de Pythagore.',
    ],
    answer: '3\\sqrt{5}',
    answerNote: 'Donne la valeur exacte, sans arrondi.',
    explanation:
      'En dépliant deux faces adjacentes, on obtient un rectangle de $2 \\times 3 = 6$ cm sur 3 cm. Le plus court chemin est sa diagonale : $\\sqrt{6^2 + 3^2} = \\sqrt{45} = 3\\sqrt{5}$ cm, soit environ 6,71 cm.',
  },
];
