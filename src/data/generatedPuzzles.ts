import type { MathPuzzle, PuzzleDifficulty } from './puzzles';

export interface PuzzleFamily {
  slug: string;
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

function gcdInt(a: number, b: number): number {
  let x = Math.abs(a);
  let y = Math.abs(b);
  while (y !== 0) {
    [x, y] = [y, x % y];
  }
  return x;
}

function fractionAnswer(numerator: number, denominator: number): string {
  const g = gcdInt(numerator, denominator) || 1;
  const p = numerator / g;
  const q = denominator / g;
  return q === 1 ? String(p) : `\\frac{${p}}{${q}}`;
}

function reducedText(numerator: number, denominator: number): string {
  const g = gcdInt(numerator, denominator) || 1;
  const p = numerator / g;
  const q = denominator / g;
  return `\\frac{${p}}{${q}}`;
}

function buildParams(generator: () => number[][]): number[][] {
  return generator();
}

/* ---------- 1. Théorème de Pythagore ---------- */

const pythagoreParams = buildParams(() => {
  const triples: Array<[number, number, number]> = [
    [3, 4, 5],
    [5, 12, 13],
    [8, 15, 17],
    [7, 24, 25],
    [9, 40, 41],
    [20, 21, 29],
    [12, 35, 37],
    [11, 60, 61],
    [28, 45, 53],
    [33, 56, 65],
    [16, 63, 65],
    [48, 55, 73],
    [13, 84, 85],
    [36, 77, 85],
    [39, 80, 89],
    [65, 72, 97],
  ];
  const list: number[][] = [];
  for (const [a, b, c] of triples) {
    for (const k of [1, 2, 3]) {
      list.push([a * k, b * k, c * k]);
    }
  }
  return list.slice(0, 36);
});

const pythagoreFamily: PuzzleFamily = {
  slug: 'pythagore',
  params: pythagoreParams,
  build: ([a, b, c], localIndex) => {
    const difficulty: PuzzleDifficulty = 1;
    return generated('pythagore', localIndex, {
      title: 'Le triangle rectangle',
      theme: 'Géométrie',
      difficulty,
      statement: `Un triangle rectangle a des côtés de l’angle droit de ${a} cm et ${b} cm. Quelle est la longueur exacte de son hypoténuse, en centimètres ?`,
      hints: [
        'Le triangle est rectangle : quel théorème relie les trois côtés ?',
        `Additionne les carrés des deux côtés de l’angle droit : $${a}^2 + ${b}^2$.`,
        'Prends la racine carrée de la somme obtenue : le résultat est un entier.',
      ],
      answer: String(c),
      answerNote: 'Donne un nombre entier.',
      explanation: `D’après le théorème de Pythagore, $h^2 = ${a}^2 + ${b}^2 = ${a * a} + ${b * b} = ${c * c}$, donc $h = ${c}$ cm.`,
    });
  },
};

/* ---------- 2. Somme et produit ---------- */

const sommeCarresParams = buildParams(() => {
  const list: number[][] = [];
  for (let x = 2; x <= 10; x += 1) {
    for (let y = x + 1; y <= 13; y += 1) {
      list.push([x, y]);
    }
  }
  return list.slice(0, 48);
});

const sommeCarresFamily: PuzzleFamily = {
  slug: 'somme-produit',
  params: sommeCarresParams,
  build: ([x, y], localIndex) => {
    const sum = x + y;
    const product = x * y;
    return generated('somme-produit', localIndex, {
      title: 'Somme et produit',
      theme: 'Algèbre',
      difficulty: 2,
      statement: `Deux nombres entiers positifs ont pour somme ${sum} et pour produit ${product}. Quelle est la somme de leurs carrés ?`,
      hints: [
        '$x^2+y^2$ se calcule à partir de $(x+y)^2$ et de $xy$.',
        `Développe $(x+y)^2 = x^2 + 2xy + y^2$. Remplace $x+y$ par ${sum} et $xy$ par ${product}.`,
        `Calcule $${sum}^2 - 2 \\times ${product}$.`,
      ],
      answer: String(x * x + y * y),
      answerNote: 'Donne un nombre entier.',
      explanation: `$x^2+y^2 = (x+y)^2 - 2xy = ${sum}^2 - 2 \\times ${product} = ${sum * sum} - ${2 * product} = ${x * x + y * y}$.`,
    });
  },
};

/* ---------- 3. Restes et congruences ---------- */

const chinoisParams = buildParams(() => {
  const moduli: Array<[number, number]> = [
    [3, 4],
    [3, 5],
    [4, 5],
    [3, 7],
    [4, 7],
    [5, 7],
    [5, 8],
    [7, 8],
    [5, 9],
    [7, 9],
    [8, 9],
    [4, 9],
  ];
  const list: number[][] = [];
  for (const [m1, m2] of moduli) {
    for (let r1 = 1; r1 < m1; r1 += 1) {
      for (let r2 = 1; r2 < m2; r2 += 1) {
        list.push([m1, m2, r1, r2]);
      }
    }
  }
  return list.slice(0, 48);
});

const chinoisFamily: PuzzleFamily = {
  slug: 'restes',
  params: chinoisParams,
  build: ([m1, m2, r1, r2], localIndex) => {
    let answer = 0;
    for (let n = 1; n <= m1 * m2; n += 1) {
      if (n % m1 === r1 && n % m2 === r2) {
        answer = n;
        break;
      }
    }
    return generated('restes', localIndex, {
      title: 'Les deux restes',
      theme: 'Arithmétique',
      difficulty: 2,
      statement: `Quel est le plus petit entier positif qui laisse un reste de ${r1} dans la division par ${m1} et un reste de ${r2} dans la division par ${m2} ?`,
      hints: [
        `Écris les nombres qui laissent un reste de ${r1} dans la division par ${m1} : ${r1}, ${r1 + m1}, ${r1 + 2 * m1}, …`,
        `Cherche le premier d’entre eux dont le reste dans la division par ${m2} vaut ${r2}.`,
        `Tu peux aussi écrire ce nombre sous la forme ${r1} + ${m1}k et tester de petites valeurs de k.`,
      ],
      answer: String(answer),
      answerNote: 'Donne un nombre entier.',
      explanation: `En testant les nombres de la forme ${r1} + ${m1}k, le premier qui laisse un reste de ${r2} dans la division par ${m2} est ${answer}.`,
    });
  },
};

/* ---------- 4. Chiffres inversés ---------- */

const chiffresParams = buildParams(() => {
  const list: number[][] = [];
  for (let sum = 4; sum <= 17; sum += 1) {
    for (let diff = 1; diff <= 8; diff += 1) {
      if ((sum - diff) % 2 !== 0) continue;
      const a = (sum - diff) / 2;
      const b = (sum + diff) / 2;
      if (a < 1 || b > 9) continue;
      list.push([sum, 9 * diff, a, b]);
    }
  }
  return list.slice(0, 40);
});

const chiffresFamily: PuzzleFamily = {
  slug: 'chiffres-inverses',
  params: chiffresParams,
  build: ([sum, diff, a, b], localIndex) => {
    return generated('chiffres-inverses', localIndex, {
      title: 'Le nombre inversé',
      theme: 'Nombres',
      difficulty: 2,
      statement: `Un nombre de deux chiffres a pour somme de ses chiffres ${sum}. En inversant ses deux chiffres, on obtient un nombre plus grand de ${diff}. Quel est ce nombre ?`,
      hints: [
        `Appelle $a$ le chiffre des dizaines et $b$ celui des unités. On a $a+b=${sum}$.`,
        `Après inversion, le nouveau nombre vaut $10b+a$. La différence vaut $9(b-a)=${diff}$.`,
        'Déduis $b-a$, puis résous les deux équations pour trouver $a$ et $b$.',
      ],
      answer: String(10 * a + b),
      answerNote: 'Donne un nombre entier.',
      explanation: `$9(b-a)=${diff}$, donc $b-a=${diff / 9}$. Avec $a+b=${sum}$, on trouve $a=${a}$ et $b=${b}$. Le nombre cherché est $10 \\times ${a} + ${b} = ${10 * a + b}$.`,
    });
  },
};

/* ---------- 5. Réservoir et fractions ---------- */

const reservoirParams = buildParams(() => {
  const capacities = [60, 80, 100, 120, 150, 180, 200, 240, 300, 360, 400, 480, 500, 600];
  const fractions: Array<[number, number]> = [
    [1, 10],
    [1, 5],
    [1, 4],
    [3, 10],
    [2, 5],
    [1, 2],
    [3, 5],
    [2, 3],
    [7, 10],
    [3, 4],
    [4, 5],
    [9, 10],
  ];
  const list: number[][] = [];
  for (const capacity of capacities) {
    for (let i = 0; i < fractions.length; i += 1) {
      for (let j = i + 1; j < fractions.length; j += 1) {
        const [p1, q1] = fractions[i];
        const [p2, q2] = fractions[j];
        const amount1 = (capacity * p1) / q1;
        const amount2 = (capacity * p2) / q2;
        if (!Number.isInteger(amount1) || !Number.isInteger(amount2)) continue;
        list.push([capacity, p1, q1, p2, q2, amount2 - amount1]);
      }
    }
  }
  return list.slice(0, 42);
});

const reservoirFamily: PuzzleFamily = {
  slug: 'reservoir',
  params: reservoirParams,
  build: ([capacity, p1, q1, p2, q2, added], localIndex) => {
    return generated('reservoir', localIndex, {
      title: 'Le réservoir à moitié rempli',
      theme: 'Fractions',
      difficulty: 2,
      statement: `Un réservoir est rempli aux ${p1}/${q1} de sa capacité. On y ajoute ${added} litres et il est alors rempli aux ${p2}/${q2}. Quelle est la capacité du réservoir, en litres ?`,
      hints: [
        `La fraction de capacité ajoutée est $\\frac{${p2}}{${q2}} - \\frac{${p1}}{${q1}}$.`,
        `Cette fraction correspond à ${added} litres. Commence par calculer la fraction ajoutée.`,
        'Divise le nombre de litres ajoutés par la fraction ajoutée.',
      ],
      answer: String(capacity),
      answerNote: 'Donne un nombre entier.',
      explanation: `La fraction ajoutée vaut $\\frac{${p2}}{${q2}} - \\frac{${p1}}{${q1}} = \\frac{${q1 * p2 - p1 * q2}}{${q1 * q2}}$. Donc la capacité est $${added} \\div \\frac{${q1 * p2 - p1 * q2}}{${q1 * q2}} = ${capacity}$ litres.`,
    });
  },
};

/* ---------- 6. Rencontre de deux cyclistes ---------- */

const rencontreParams = buildParams(() => {
  const speeds = [8, 10, 12, 15, 18, 20, 24, 25, 30, 35, 40];
  const list: number[][] = [];
  for (let i = 0; i < speeds.length; i += 1) {
    for (let j = i + 1; j < speeds.length; j += 1) {
      for (const hours of [1, 2, 3]) {
        const v1 = speeds[i];
        const v2 = speeds[j];
        list.push([v1, v2, hours, (v1 + v2) * hours]);
      }
    }
  }
  return list.slice(0, 45);
});

const rencontreFamily: PuzzleFamily = {
  slug: 'rencontre',
  params: rencontreParams,
  build: ([v1, v2, hours, distance], localIndex) => {
    return generated('rencontre', localIndex, {
      title: 'La rencontre',
      theme: 'Vitesse',
      difficulty: 1,
      statement: `Deux cyclistes partent en même temps de deux villages distants de ${distance} km et roulent l’un vers l’autre, l’un à ${v1} km/h et l’autre à ${v2} km/h. Au bout de combien d’heures se rencontrent-ils ?`,
      hints: [
        `À la rencontre, la somme des distances parcourues vaut ${distance} km.`,
        `En $t$ heures, ils parcourent ensemble $(${v1}+${v2})t$ kilomètres.`,
        `Résous $(${v1}+${v2})t = ${distance}$.`,
      ],
      answer: String(hours),
      answerNote: 'Donne la durée en heures (un entier).',
      explanation: `Ils se rapprochent à la vitesse $${v1}+${v2}=${v1 + v2}$ km/h. La durée cherchée est $${distance} \\div ${v1 + v2} = ${hours}$ heures.`,
    });
  },
};

/* ---------- 7. Boules sans remise ---------- */

const boulesParams = buildParams(() => {
  const list: number[][] = [];
  for (let red = 3; red <= 8; red += 1) {
    for (let blue = 2; blue <= 9; blue += 1) {
      list.push([red, blue]);
    }
  }
  return list.slice(0, 36);
});

const boulesFamily: PuzzleFamily = {
  slug: 'boules',
  params: boulesParams,
  build: ([red, blue], localIndex) => {
    const numerator = red * (red - 1);
    const denominator = (red + blue) * (red + blue - 1);
    return generated('boules', localIndex, {
      title: 'Les deux boules rouges',
      theme: 'Probabilités',
      difficulty: 2,
      statement: `Une urne contient ${red} boules rouges et ${blue} boules bleues. On tire deux boules au hasard, sans remise. Quelle est la probabilité que les deux boules soient rouges ?`,
      hints: [
        `Au premier tirage, la probabilité d’une boule rouge est ${red}/${red + blue}.`,
        'S’il reste une boule rouge de moins, quelle est la probabilité au second tirage ? Multiplie les deux probabilités.',
        'Simplifie la fraction obtenue.',
      ],
      answer: fractionAnswer(numerator, denominator),
      answerNote: 'Donne la valeur exacte (une fraction simplifiée ou non est acceptée).',
      explanation: `La probabilité vaut $\\frac{${red}}{${red + blue}} \\times \\frac{${red - 1}}{${red + blue - 1}} = \\frac{${numerator}}{${denominator}} = ${reducedText(numerator, denominator)}$.`,
    });
  },
};

/* ---------- 8. Nombre de diviseurs ---------- */

const diviseursParams = buildParams(() => {
  const primes = [2, 3, 5, 7];
  const list: number[][] = [];
  for (let i = 0; i < primes.length; i += 1) {
    for (let j = i + 1; j < primes.length; j += 1) {
      for (let a = 2; a <= 4; a += 1) {
        for (let b = 1; b <= 3; b += 1) {
          list.push([primes[i], a, primes[j], b]);
        }
      }
    }
  }
  return list.slice(0, 48);
});

const diviseursFamily: PuzzleFamily = {
  slug: 'diviseurs',
  params: diviseursParams,
  build: ([p, a, q, b], localIndex) => {
    const value = p ** a * q ** b;
    const count = (a + 1) * (b + 1);
    return generated('diviseurs', localIndex, {
      title: 'Les diviseurs',
      theme: 'Arithmétique',
      difficulty: 2,
      statement: `Combien de diviseurs positifs possède le nombre ${value} ?`,
      hints: [
        `Décompose ${value} en produit de facteurs premiers.`,
        'Si $N = p^a q^b$, chaque diviseur choisit un exposant de $p$ entre $0$ et $a$, et un exposant de $q$ entre $0$ et $b$.',
        'Multiplie le nombre de choix pour chaque nombre premier.',
      ],
      answer: String(count),
      answerNote: 'Donne un nombre entier.',
      explanation: `$${value} = ${p}^{${a}} \\times ${q}^{${b}}$. Le nombre de diviseurs vaut $(a+1)(b+1) = ${a + 1} \\times ${b + 1} = ${count}$.`,
    });
  },
};

/* ---------- 9. Suite arithmétique ---------- */

const suiteArithParams = buildParams(() => {
  const list: number[][] = [];
  for (let a = 3; a <= 12; a += 1) {
    for (let r = 2; r <= 8; r += 1) {
      for (let n = 5; n <= 9; n += 1) {
        list.push([a, r, n]);
      }
    }
  }
  return list.slice(0, 36);
});

const suiteArithFamily: PuzzleFamily = {
  slug: 'suite-arithmetique',
  params: suiteArithParams,
  build: ([first, step, rank], localIndex) => {
    const answer = first + (rank - 1) * step;
    return generated('suite-arithmetique', localIndex, {
      title: 'La suite arithmétique',
      theme: 'Suites',
      difficulty: 1,
      statement: `Une suite arithmétique commence par $${first}, ${first + step}, ${first + 2 * step}, \\ldots$ Quelle est la valeur de son terme de rang ${rank} (en comptant ${first} comme premier terme) ?`,
      hints: [
        `Chaque terme s’obtient en ajoutant la raison ${step} au précédent.`,
        'Le terme de rang $n$ vaut $u_1 + (n-1)r$.',
        `Ici $u_1 = ${first}$, $r = ${step}$ et $n = ${rank}$.`,
      ],
      answer: String(answer),
      answerNote: 'Donne un nombre entier.',
      explanation: `$u_n = u_1 + (n-1)r = ${first} + ${rank - 1} \\times ${step} = ${answer}$.`,
    });
  },
};

/* ---------- 10. Suite géométrique ---------- */

const suiteGeomParams = buildParams(() => {
  const list: number[][] = [];
  for (let a = 2; a <= 6; a += 1) {
    for (let q = 2; q <= 4; q += 1) {
      for (let n = 4; n <= 7; n += 1) {
        list.push([a, q, n]);
      }
    }
  }
  return list.slice(0, 24);
});

const suiteGeomFamily: PuzzleFamily = {
  slug: 'suite-geometrique',
  params: suiteGeomParams,
  build: ([first, ratio, rank], localIndex) => {
    const answer = first * ratio ** (rank - 1);
    return generated('suite-geometrique', localIndex, {
      title: 'La suite géométrique',
      theme: 'Suites',
      difficulty: 1,
      statement: `Une suite géométrique commence par $${first}, ${first * ratio}, ${first * ratio * ratio}, \\ldots$ Quelle est la valeur de son terme de rang ${rank} (en comptant ${first} comme premier terme) ?`,
      hints: [
        `Chaque terme s’obtient en multipliant le précédent par la raison ${ratio}.`,
        'Le terme de rang $n$ vaut $u_1 \\times q^{n-1}$.',
        `Ici $u_1 = ${first}$, $q = ${ratio}$ et $n = ${rank}$.`,
      ],
      answer: String(answer),
      answerNote: 'Donne un nombre entier.',
      explanation: `$u_n = u_1 \\times q^{n-1} = ${first} \\times ${ratio}^{${rank - 1}} = ${answer}$.`,
    });
  },
};

/* ---------- 11. Moyenne et nombre retiré ---------- */

const moyenneParams = buildParams(() => {
  const list: number[][] = [];
  for (let count = 4; count <= 9; count += 1) {
    for (let restAvg = 5; restAvg <= 15; restAvg += 1) {
      for (let delta = 1; delta <= 4; delta += 1) {
        const startAvg = restAvg + delta;
        const removed = count * startAvg - (count - 1) * restAvg;
        list.push([count, startAvg, restAvg, removed]);
      }
    }
  }
  return list.slice(0, 36);
});

const moyenneFamily: PuzzleFamily = {
  slug: 'moyenne',
  params: moyenneParams,
  build: ([count, startAvg, restAvg, removed], localIndex) => {
    return generated('moyenne', localIndex, {
      title: 'Le nombre retiré',
      theme: 'Moyennes',
      difficulty: 2,
      statement: `La moyenne de ${count} nombres est ${startAvg}. Après avoir retiré un nombre, la moyenne des ${count - 1} nombres restants est ${restAvg}. Quel nombre a été retiré ?`,
      hints: [
        `La somme des ${count} nombres de départ vaut $n \\times$ moyenne.`,
        `La somme des nombres restants vaut ${count - 1} × ${restAvg}.`,
        'Le nombre retiré est la différence entre ces deux sommes.',
      ],
      answer: String(removed),
      answerNote: 'Donne un nombre entier.',
      explanation: `Somme initiale : $${count} \\times ${startAvg} = ${count * startAvg}$. Somme restante : $${count - 1} \\times ${restAvg} = ${(count - 1) * restAvg}$. Le nombre retiré est $${count * startAvg} - ${(count - 1) * restAvg} = ${removed}$.`,
    });
  },
};

/* ---------- 12. Vitesse moyenne ---------- */

const vitesseMoyenneParams = buildParams(() => {
  const list: number[][] = [];
  for (let v1 = 5; v1 <= 70 && list.length < 36; v1 += 1) {
    for (let v2 = v1 + 1; v2 <= 90 && list.length < 36; v2 += 1) {
      if ((2 * v1 * v2) % (v1 + v2) === 0) list.push([v1, v2]);
    }
  }
  return list;
});

const vitesseMoyenneFamily: PuzzleFamily = {
  slug: 'vitesse-moyenne',
  params: vitesseMoyenneParams,
  build: ([v1, v2], localIndex) => {
    const answer = (2 * v1 * v2) / (v1 + v2);
    return generated('vitesse-moyenne', localIndex, {
      title: 'La vitesse moyenne',
      theme: 'Vitesse',
      difficulty: 2,
      statement: `Un cycliste parcourt le trajet aller à ${v1} km/h, puis revient par le même chemin à ${v2} km/h. Quelle est sa vitesse moyenne sur l’aller-retour, en km/h ?`,
      hints: [
        'La vitesse moyenne n’est pas la moyenne des vitesses : il faut passer par les temps.',
        'Pour une distance $d$, le temps total est $\\frac{d}{v_1}+\\frac{d}{v_2}$. La vitesse moyenne vaut $\\frac{2d}{d/v_1+d/v_2}$.',
        'Simplifie : $\\frac{2v_1v_2}{v_1+v_2}$, puis calcule.',
      ],
      answer: String(answer),
      answerNote: 'Donne un nombre entier.',
      explanation: `La vitesse moyenne vaut $\\frac{2 \\times ${v1} \\times ${v2}}{${v1}+${v2}} = \\frac{${2 * v1 * v2}}{${v1 + v2}} = ${answer}$ km/h.`,
    });
  },
};

/* ---------- 13. Travail en commun ---------- */

const travailParams = buildParams(() => {
  const list: number[][] = [];
  for (let a = 2; a <= 30 && list.length < 24; a += 1) {
    for (let b = a + 1; b <= 60 && list.length < 24; b += 1) {
      if ((a * b) % (a + b) === 0) list.push([a, b]);
    }
  }
  return list;
});

const travailFamily: PuzzleFamily = {
  slug: 'travail',
  params: travailParams,
  build: ([a, b], localIndex) => {
    const answer = (a * b) / (a + b);
    return generated('travail', localIndex, {
      title: 'Le travail en commun',
      theme: 'Débits',
      difficulty: 2,
      statement: `Pour repeindre une pièce, Alice met ${a} heures et Bruno met ${b} heures. S’ils travaillent ensemble au même rythme, combien d’heures leur faut-il ?`,
      hints: [
        'En une heure, Alice fait quelle fraction du travail ? Et Bruno ?',
        'Ensemble, ils font donc $\\frac{1}{a} + \\frac{1}{b}$ du travail en une heure.',
        'Le temps cherché est l’inverse de cette somme : $\\frac{ab}{a+b}$.',
      ],
      answer: String(answer),
      answerNote: 'Donne la durée en heures (un entier).',
      explanation: `En une heure, ils font $\\frac{1}{${a}} + \\frac{1}{${b}} = \\frac{${a + b}}{${a * b}}$ du travail. Il leur faut donc $\\frac{${a * b}}{${a + b}} = ${answer}$ heures.`,
    });
  },
};

/* ---------- 14. Pourcentage puis pourcentage inverse ---------- */

const pourcentageParams = buildParams(() => {
  const capacities = [200, 400, 500, 800, 1000, 1200, 1500, 2000];
  const list: number[][] = [];
  for (const price of capacities) {
    for (const percent of [10, 20, 30, 40, 50]) {
      list.push([price, percent]);
    }
  }
  return list.slice(0, 36);
});

const pourcentageFamily: PuzzleFamily = {
  slug: 'pourcentage',
  params: pourcentageParams,
  build: ([price, percent], localIndex) => {
    const answer = (price * (10000 - percent * percent)) / 10000;
    return generated('pourcentage', localIndex, {
      title: 'La hausse puis la baisse',
      theme: 'Pourcentages',
      difficulty: 2,
      statement: `Un article coûte ${price} euros. Son prix augmente de ${percent} %, puis diminue de ${percent} % (la baisse s’applique au prix augmenté). Quel est le prix final, en euros ?`,
      hints: [
        `Une hausse de ${percent} % multiplie le prix par $1 + ${percent}/100$.`,
        `Une baisse de ${percent} % multiplie ensuite par $1 - ${percent}/100$.`,
        'Le coefficient global est $1 - (p/100)^2$. Applique-le au prix de départ.',
      ],
      answer: String(answer),
      answerNote: 'Donne un nombre entier.',
      explanation: `Le coefficient global vaut $\\left(1+\\frac{${percent}}{100}\\right)\\left(1-\\frac{${percent}}{100}\\right) = 1 - \\frac{${percent * percent}}{10000}$. Le prix final est donc $${price} \\times ${(10000 - percent * percent) / 10000} = ${answer}$ euros.`,
    });
  },
};

/* ---------- 15. Rectangle : périmètre et aire ---------- */

const rectangleParams = buildParams(() => {
  const list: number[][] = [];
  for (let a = 2; a <= 12; a += 1) {
    for (let b = a + 1; b <= 14; b += 1) {
      list.push([a, b]);
    }
  }
  return list.slice(0, 42);
});

const rectangleFamily: PuzzleFamily = {
  slug: 'rectangle',
  params: rectangleParams,
  build: ([a, b], localIndex) => {
    const perimeter = 2 * (a + b);
    const area = a * b;
    return generated('rectangle', localIndex, {
      title: 'Le rectangle caché',
      theme: 'Géométrie',
      difficulty: 2,
      statement: `Un rectangle a un périmètre de ${perimeter} cm et une aire de ${area} cm². Quelle est la longueur de son plus grand côté, en centimètres ?`,
      hints: [
        `Le demi-périmètre vaut $a+b = ${perimeter / 2}$.`,
        `L’aire vaut $a \\times b = ${area}$.`,
        `Cherche deux nombres dont la somme vaut ${perimeter / 2} et le produit ${area}.`,
      ],
      answer: String(b),
      answerNote: 'Donne un nombre entier.',
      explanation: `Les côtés sont deux nombres de somme ${perimeter / 2} et de produit ${area} : ce sont ${a} et ${b}. Le plus grand côté mesure donc ${b} cm.`,
    });
  },
};

/* ---------- 16. Poignées de main ---------- */

const poigneesParams = buildParams(() => {
  const list: number[][] = [];
  for (let n = 4; n <= 30; n += 1) list.push([n]);
  return list;
});

const poigneesFamily: PuzzleFamily = {
  slug: 'poignees',
  params: poigneesParams,
  build: ([n], localIndex) => {
    const answer = (n * (n - 1)) / 2;
    return generated('poignees', localIndex, {
      title: 'Les poignées de main',
      theme: 'Combinatoire',
      difficulty: 1,
      statement: `Lors d’une réunion, chaque personne serre la main de chaque autre personne exactement une fois. Combien de poignées de main y a-t-il en tout pour ${n} personnes ?`,
      hints: [
        `Chaque personne serre la main de ${n - 1} autres personnes.`,
        `En comptant les poignées de main deux fois, on obtient $n(n-1)$.`,
        'Divise ce produit par 2.',
      ],
      answer: String(answer),
      answerNote: 'Donne un nombre entier.',
      explanation: `Chaque personne serre ${n - 1} mains, ce qui donne $${n} \\times ${n - 1}$ en comptant chaque poignée deux fois. Il y a donc $${n} \\times ${n - 1} \\div 2 = ${answer}$ poignées de main.`,
    });
  },
};

/* ---------- 17. Diagonales d'un polygone ---------- */

const diagonalesParams = buildParams(() => {
  const list: number[][] = [];
  for (let n = 5; n <= 24; n += 1) list.push([n]);
  return list.slice(0, 20);
});

const diagonalesFamily: PuzzleFamily = {
  slug: 'diagonales',
  params: diagonalesParams,
  build: ([n], localIndex) => {
    const answer = (n * (n - 3)) / 2;
    return generated('diagonales', localIndex, {
      title: 'Les diagonales du polygone',
      theme: 'Géométrie',
      difficulty: 2,
      statement: `Combien de diagonales possède un polygone convexe à ${n} côtés ?`,
      hints: [
        `De chaque sommet partent ${n - 3} diagonales (tous les sommets sauf lui-même et ses deux voisins).`,
        'En comptant ainsi, chaque diagonale est comptée deux fois.',
        'Divise $n(n-3)$ par 2.',
      ],
      answer: String(answer),
      answerNote: 'Donne un nombre entier.',
      explanation: `Il y a ${n} sommets et ${n - 3} diagonales par sommet, chaque diagonale étant comptée deux fois. Le nombre de diagonales est donc $${n} \\times ${n - 3} \\div 2 = ${answer}$.`,
    });
  },
};

/* ---------- 18. Billes de Paul et Marie ---------- */

const bonbonsParams = buildParams(() => {
  const list: number[][] = [];
  for (let k = 2; k <= 6; k += 1) {
    for (let mary = 3; mary <= 14; mary += 1) {
      list.push([k, mary, (k + 1) * mary]);
    }
  }
  return list.slice(0, 36);
});

const bonbonsFamily: PuzzleFamily = {
  slug: 'billes',
  params: bonbonsParams,
  build: ([k, mary, total], localIndex) => {
    return generated('billes', localIndex, {
      title: 'Les billes de Paul et Marie',
      theme: 'Algèbre',
      difficulty: 1,
      statement: `Paul a ${k} fois plus de billes que Marie. Ensemble, ils en ont ${total}. Combien de billes Marie possède-t-elle ?`,
      hints: [
        `Appelle $x$ le nombre de billes de Marie. Paul en a ${k}x.`,
        `Ensemble, ils ont donc $(${k}+1)x = ${total}$.`,
        `Divise ${total} par ${k + 1}.`,
      ],
      answer: String(mary),
      answerNote: 'Donne un nombre entier.',
      explanation: `$(${k}+1)x = ${total}$, donc $x = ${total} \\div ${k + 1} = ${mary}$. Marie possède ${mary} billes et Paul en a ${k * mary}.`,
    });
  },
};

/* ---------- 19. Âge dans quelques années ---------- */

const ageParams = buildParams(() => {
  const list: number[][] = [];
  for (let k = 2; k <= 4; k += 1) {
    for (let t = 1; t <= 6; t += 1) {
      for (let f = 4; f <= 14; f += 1) {
        const gap = (k - 1) * (f + t);
        if (gap > 45) continue;
        list.push([k, t, f, gap]);
      }
    }
  }
  return list.slice(0, 36);
});

const ageFamily: PuzzleFamily = {
  slug: 'ages',
  params: ageParams,
  build: ([k, t, f, gap], localIndex) => {
    return generated('ages', localIndex, {
      title: 'Dans quelques années',
      theme: 'Âges',
      difficulty: 2,
      statement: `Une mère a ${gap} ans de plus que sa fille. Dans ${t} ans, elle aura exactement ${k} fois l’âge de sa fille. Quel âge a la fille aujourd’hui ?`,
      hints: [
        `Appelle $x$ l’âge de la fille aujourd’hui. Dans ${t} ans, elle aura $x+${t}$ ans.`,
        `La mère aura alors $x+${gap}+${t}$ ans.`,
        `Écris l’équation $x+${gap}+${t} = ${k}(x+${t})$ et résous-la.`,
      ],
      answer: String(f),
      answerNote: 'Donne un nombre entier.',
      explanation: `$x+${gap + t} = ${k}(x+${t})$, donc $${k - 1}x = ${gap + t - k * t}$ et $x = ${f}$. La fille a ${f} ans aujourd’hui.`,
    });
  },
};

/* ---------- 20. Imprimantes et proportionnalité ---------- */

const machinesParams = buildParams(() => {
  const list: number[][] = [];
  const seen = new Set<string>();
  for (let a = 2; a <= 5 && list.length < 36; a += 1) {
    for (let h = 2; h <= 5 && list.length < 36; h += 1) {
      for (const rate of [4, 5, 6, 8, 10, 12]) {
        const pages = rate * a * h;
        for (let b = 3; b <= 6; b += 1) {
          if (b === a) continue;
          for (let h2 = 2; h2 <= 5; h2 += 1) {
            const key = `${a}:${pages}:${h}:${b}:${h2}`;
            if (seen.has(key)) continue;
            seen.add(key);
            list.push([a, b, h, h2, rate, pages]);
          }
        }
      }
    }
  }
  return list.slice(0, 36);
});

const machinesFamily: PuzzleFamily = {
  slug: 'imprimantes',
  params: machinesParams,
  build: ([a, b, h, h2, rate, pages], localIndex) => {
    const answer = rate * b * h2;
    return generated('imprimantes', localIndex, {
      title: 'Les imprimantes',
      theme: 'Proportions',
      difficulty: 2,
      statement: `${a} imprimantes identiques impriment ${pages} pages en ${h} heures. Combien de pages impriment ${b} imprimantes identiques en ${h2} heures ?`,
      hints: [
        'Combien de pages une seule imprimante imprime-t-elle en une heure ?',
        `Calcule $${pages} \\div (${a} \\times ${h})$.`,
        `Multiplie ce débit par ${b} imprimantes et par ${h2} heures.`,
      ],
      answer: String(answer),
      answerNote: 'Donne un nombre entier.',
      explanation: `Une imprimante imprime $${pages} \\div (${a} \\times ${h}) = ${rate}$ pages par heure. Donc ${b} imprimantes impriment $${rate} \\times ${b} \\times ${h2} = ${answer}$ pages en ${h2} heures.`,
    });
  },
};

/* ---------- Catalogue ---------- */

const FAMILIES: PuzzleFamily[] = [
  pythagoreFamily,
  sommeCarresFamily,
  chinoisFamily,
  chiffresFamily,
  reservoirFamily,
  rencontreFamily,
  boulesFamily,
  diviseursFamily,
  suiteArithFamily,
  suiteGeomFamily,
  moyenneFamily,
  vitesseMoyenneFamily,
  travailFamily,
  pourcentageFamily,
  rectangleFamily,
  poigneesFamily,
  diagonalesFamily,
  bonbonsFamily,
  ageFamily,
  machinesFamily,
];

interface PuzzleCatalogEntry {
  family: PuzzleFamily;
  params: readonly number[];
  localIndex: number;
}

const CATALOG: PuzzleCatalogEntry[] = [];
for (const family of FAMILIES) {
  family.params.forEach((params, localIndex) => {
    CATALOG.push({ family, params, localIndex });
  });
}

export const GENERATED_PUZZLE_COUNT = CATALOG.length;

export function getGeneratedPuzzle(index: number): MathPuzzle {
  const entry = CATALOG[index];
  if (!entry) {
    throw new RangeError(`Énigme générée introuvable : ${index}`);
  }
  return entry.family.build(entry.params, entry.localIndex);
}
