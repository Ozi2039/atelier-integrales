export type PuzzleDifficulty = 1 | 2 | 3;

export interface MathPuzzle {
  id: string;
  title: string;
  theme: string;
  difficulty: PuzzleDifficulty;
  /** French statement. May contain inline $...$ LaTeX. */
  statement: string;
  hints: [string, string, string];
  /** Exact expected answer, plain number or LaTeX (e.g. "42", "\\frac{1}{6}"). */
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
    id: 'bateau-riviere',
    title: 'Le bateau et le courant',
    theme: 'Vitesse',
    difficulty: 2,
    statement:
      'Un bateau descend une rivière sur 60 km en 3 h. En remontant le courant, il met 5 h pour le même trajet. Quelle est la vitesse propre du bateau, en km/h ?',
    hints: [
      'En descendant, la vitesse du bateau s’ajoute à celle du courant ; en remontant, elle s’en retranche.',
      'Calcule la vitesse par rapport à la rive dans chaque sens : $60 \\div 3$ puis $60 \\div 5$.',
      'La vitesse propre est la moyenne des deux vitesses par rapport à la rive.',
    ],
    answer: '16',
    answerNote: 'Donne un nombre entier.',
    explanation:
      'En descendant : $60 \\div 3 = 20$ km/h. En remontant : $60 \\div 5 = 12$ km/h. La vitesse propre vaut $(20 + 12) / 2 = 16$ km/h (et le courant $4$ km/h).',
  },
  {
    id: 'ages-mere-fille',
    title: 'L’âge de la fille',
    theme: 'Âges',
    difficulty: 2,
    statement:
      'Une mère a 30 ans de plus que sa fille. Dans 6 ans, elle aura exactement trois fois l’âge de sa fille. Quel âge a la fille aujourd’hui ?',
    hints: [
      'Appelle $x$ l’âge de la fille aujourd’hui. Exprime l’âge de la mère puis les deux âges dans 6 ans.',
      'Dans 6 ans, la fille aura $x+6$ ans et la mère aura $x+30+6$ ans.',
      'Écris l’équation $x+36 = 3(x+6)$, puis résous-la.',
    ],
    answer: '9',
    answerNote: 'Donne un nombre entier.',
    explanation:
      '$x+36 = 3x+18$, donc $2x = 18$ et $x = 9$. La fille a 9 ans (sa mère a 39 ans ; dans 6 ans : 15 et 45).',
  },
  {
    id: 'partage-pirates',
    title: 'Le trésor des pirates',
    theme: 'Fractions',
    difficulty: 1,
    statement:
      'Trois pirates se partagent un trésor. Le premier reçoit le tiers, le deuxième le cinquième, et le troisième reçoit le reste, soit 700 pièces. Combien de pièces y avait-il en tout ?',
    hints: [
      'Additionne les fractions reçues par les deux premiers pirates.',
      'Le tiers plus le cinquième font huit quinzièmes : quelle fraction reste pour le troisième ?',
      'Cette fraction restante correspond à 700 pièces.',
    ],
    answer: '1500',
    answerNote: 'Donne un nombre entier.',
    explanation:
      '$\\frac{1}{3}+\\frac{1}{5}=\\frac{8}{15}$. Il reste $\\frac{7}{15}$ du trésor, soit 700 pièces. Le trésor vaut donc $700 \\times 15 / 7 = 1500$ pièces.',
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
  {
    id: 'deux-robinets',
    title: 'Les deux robinets',
    theme: 'Débits',
    difficulty: 1,
    statement:
      'Un robinet remplit une baignoire en 6 heures. Un autre la remplit en 3 heures. Ouverts ensemble, combien de temps mettent-ils pour remplir la baignoire ?',
    hints: [
      'Regarde la fraction de baignoire remplie par chaque robinet en une heure.',
      'En une heure, le premier remplit un sixième et le second un tiers.',
      'Additionne ces deux fractions : c’est la fraction remplie en une heure par les deux robinets ensemble.',
    ],
    answer: '2',
    answerNote: 'Donne la durée en heures (un entier).',
    explanation:
      'En une heure, les deux robinets remplissent $\\frac{1}{6}+\\frac{1}{3}=\\frac{1}{2}$ de la baignoire. Il leur faut donc 2 heures.',
  },
  {
    id: 'poules-lapins',
    title: 'Poules et lapins',
    theme: 'Systèmes',
    difficulty: 1,
    statement:
      'Dans un pré, il y a des poules et des lapins. On compte 35 têtes et 94 pattes. Combien y a-t-il de lapins ?',
    hints: [
      'Chaque animal a une tête. Appelle $p$ le nombre de poules et $l$ le nombre de lapins.',
      'Tu sais que $p + l = 35$. Combien de pattes a une poule ? Un lapin ?',
      'Si tous les animaux étaient des poules, il y aurait 70 pattes. Chaque lapin ajoute 2 pattes : combien de lapins faut-il pour arriver à 94 ?',
    ],
    answer: '12',
    answerNote: 'Donne un nombre entier.',
    explanation:
      'Si les 35 animaux étaient des poules, il y aurait $35 \\times 2 = 70$ pattes. Les 24 pattes supplémentaires viennent des lapins, qui en ont 2 de plus : il y a $24 \\div 2 = 12$ lapins (et 23 poules).',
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
    id: 'nenuphar',
    title: 'Le nénuphar qui double',
    theme: 'Logique',
    difficulty: 1,
    statement:
      'Un nénuphar double de surface chaque jour. Il recouvre toute la mare le 30e jour. Lequel des jours précédents la mare était-elle recouverte exactement à moitié ?',
    hints: [
      'Regarde le dernier jour : la surface recouverte est toute la mare.',
      'La veille, la surface était deux fois plus petite.',
      'Il n’y a qu’un seul jour où la mare est recouverte à moitié.',
    ],
    answer: '29',
    answerNote: 'Réponds par le numéro du jour (un entier).',
    explanation:
      'Si la surface double chaque jour, alors la veille du 30e jour la mare est recouverte à moitié : c’est le 29e jour.',
  },
  {
    id: 'nombre-deviner',
    title: 'Le nombre à deviner',
    theme: 'Algèbre',
    difficulty: 1,
    statement:
      'Je pense à un nombre. Je le multiplie par 3, j’ajoute 5, puis je divise le tout par 2. J’obtiens 16. Quel est mon nombre ?',
    hints: [
      'Reprends les opérations dans l’ordre inverse, à partir du résultat 16.',
      'Avant la division par 2, le résultat était 32.',
      'Cherche ensuite le nombre qui, multiplié par 3 puis augmenté de 5, donne 32.',
    ],
    answer: '9',
    answerNote: 'Donne un nombre entier.',
    explanation:
      'En remontant : $16 \\times 2 = 32$, puis $32 - 5 = 27$, puis $27 \\div 3 = 9$.',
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
    id: 'bouteille-bouchon',
    title: 'La bouteille et le bouchon',
    theme: 'Algèbre',
    difficulty: 1,
    statement:
      'Une bouteille et son bouchon coûtent ensemble 1,10 €. La bouteille coûte 1 € de plus que le bouchon. Quel est le prix du bouchon, en centimes ?',
    hints: [
      'Appelle $b$ le prix du bouchon en centimes. La bouteille coûte alors 100 centimes de plus que lui.',
      'Ensemble, ils coûtent 110 centimes : écris l’équation.',
      'Attention, le piège est de répondre 10 centimes.',
    ],
    answer: '5',
    answerNote: 'Donne un nombre entier de centimes.',
    explanation:
      '$b + (b + 100) = 110$, donc $2b = 10$ et $b = 5$ centimes. La bouteille coûte 105 centimes : $105 + 5 = 110$ et $105 - 5 = 100$.',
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
    id: 'train-tunnel',
    title: 'Le train et le tunnel',
    theme: 'Vitesse',
    difficulty: 1,
    statement:
      'Un train de 200 m de long roule à 72 km/h. Combien de secondes met-il pour traverser entièrement un tunnel de 400 m (de l’entrée de la locomotive à la sortie du dernier wagon) ?',
    hints: [
      'Convertis la vitesse en mètres par seconde : 72 km/h, c’est combien de mètres par seconde ?',
      'Pour que le train soit entièrement sorti, la locomotive doit parcourir la longueur du tunnel plus celle du train.',
      'La distance totale est $400 + 200 = 600$ m et la vitesse est de 20 m/s.',
    ],
    answer: '30',
    answerNote: 'Donne la durée en secondes (un entier).',
    explanation:
      '72 km/h $= 20$ m/s. La locomotive doit parcourir $400 + 200 = 600$ m pour que le dernier wagon quitte le tunnel. Le temps vaut $600 \\div 20 = 30$ secondes.',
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
    id: 'tonneau',
    title: 'Le tonneau à moitié plein',
    theme: 'Systèmes',
    difficulty: 1,
    statement:
      'Un tonneau plein pèse 120 kg. À moitié plein, il pèse 70 kg. Combien pèse le tonneau vide, en kilogrammes ?',
    hints: [
      'La différence de poids entre le tonneau plein et le tonneau à moitié plein correspond à la moitié du contenu.',
      'Appelle $t$ le poids du tonneau vide et $c$ le poids du contenu quand il est plein.',
      'Tu sais que $t + c = 120$ et $t + c/2 = 70$.',
    ],
    answer: '20',
    answerNote: 'Donne un nombre entier.',
    explanation:
      'La moitié du contenu pèse $120 - 70 = 50$ kg, donc le contenu plein pèse 100 kg. Le tonneau vide pèse $120 - 100 = 20$ kg.',
  },
  {
    id: 'collier-perles',
    title: 'Le collier de perles',
    theme: 'Proportions',
    difficulty: 1,
    statement:
      'Un collier est fait de perles rouges et bleues. Il y a 3 perles rouges pour 2 perles bleues. En tout, il y a 40 perles. Combien y a-t-il de perles rouges ?',
    hints: [
      'Partage le collier en groupes de 5 perles : 3 rouges et 2 bleues.',
      'Combien de groupes de 5 perles y a-t-il dans 40 perles ?',
      'Multiplie le nombre de groupes par 3.',
    ],
    answer: '24',
    answerNote: 'Donne un nombre entier.',
    explanation:
      'Le collier contient $40 \\div 5 = 8$ groupes de 3 perles rouges et 2 perles bleues. Il y a donc $8 \\times 3 = 24$ perles rouges.',
  },
  {
    id: 'vitesse-moyenne',
    title: 'La vitesse moyenne',
    theme: 'Vitesse',
    difficulty: 2,
    statement:
      'Tu roules 60 km à 30 km/h, puis tu reviens par le même chemin à 60 km/h. Quelle est ta vitesse moyenne sur l’aller-retour, en km/h ?',
    hints: [
      'La vitesse moyenne n’est pas la moyenne des deux vitesses : elle dépend des durées.',
      'Calcule la durée de l’aller, la durée du retour, puis la durée totale.',
      'La distance totale est de 120 km ; la durée totale est de 3 heures.',
    ],
    answer: '40',
    answerNote: 'Donne un nombre entier.',
    explanation:
      'L’aller dure $60 \\div 30 = 2$ h et le retour $60 \\div 60 = 1$ h. La durée totale est 3 h pour 120 km, donc la vitesse moyenne vaut $120 \\div 3 = 40$ km/h.',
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
    id: 'chameaux',
    title: 'Le partage des chameaux',
    theme: 'Logique',
    difficulty: 2,
    statement:
      'Un homme lègue ses 17 chameaux : la moitié à son fils aîné, le tiers au cadet et le neuvième au benjamin. Un sage leur prête un chameau en plus. Les parts sont alors partagées sans découpe et le sage reprend son chameau. Combien de chameaux reçoit le fils aîné ?',
    hints: [
      'Avec le chameau prêté, combien de chameaux faut-il partager ?',
      'Calcule la moitié, le tiers et le neuvième de 18.',
      'La somme des trois parts doit redonner 17.',
    ],
    answer: '9',
    answerNote: 'Donne un nombre entier.',
    explanation:
      'Avec le chameau prêté, il y a 18 chameaux : l’aîné en reçoit $18 \\div 2 = 9$, le cadet $18 \\div 3 = 6$ et le benjamin $18 \\div 9 = 2$. Total : $9+6+2 = 17$ ; le sage reprend son chameau.',
  },
  {
    id: 'pommes-paysan',
    title: 'Les pommes du paysan',
    theme: 'Logique',
    difficulty: 3,
    statement:
      'Un paysan vend la moitié de ses pommes plus une demi-pomme ; puis la moitié du reste plus une demi-pomme ; enfin la moitié du nouveau reste plus une demi-pomme. Il ne lui reste alors aucune pomme. Combien avait-il de pommes au départ ?',
    hints: [
      'Pars de la fin : juste avant la dernière vente, combien lui restait-il de pommes ?',
      'Si une vente laisse zéro pomme, c’est que la moitié du stock valait une demi-pomme : le stock était donc de 1 pomme.',
      'Refais le même raisonnement à l’envers pour les deux ventes précédentes.',
    ],
    answer: '7',
    answerNote: 'Donne un nombre entier.',
    explanation:
      'À l’envers : avant la 3e vente, il avait 1 pomme ; avant la 2e, 3 pommes ($3 - (1,5 + 0,5) = 1$) ; avant la 1re, 7 pommes ($7 - (3,5 + 0,5) = 3$). Il avait donc 7 pommes.',
  },
];
