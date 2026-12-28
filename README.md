# Daily Integral

Trois défis quotidiens au choix : une **intégrale définie** avec un tuteur socratique, un **texte en français** à corriger soi-même avec **La Plume**, ou une **énigme mathématique** à indices. Le but : choisir un défi par jour pour garder l’esprit en mouvement.

L’application est en français. Elle est entièrement statique : elle peut être publiée sur GitHub Pages, sans serveur ni base de données.

## Ce que fait l’application

À la première visite de la journée, l’application demande de choisir l’un des trois défis. Le choix est gardé pour la date du jour dans `localStorage` (`daily-integral:defi:AAAA-MM-JJ`). Des onglets permettent ensuite de passer d’un défi à l’autre.

### 1. L’intégrale du jour

- **Catalogue** : 10 022 intégrales tirées d’un cycle quotidien déterministe (22 historiques et 10 000 générées). Le cycle commence le 24 décembre 2026 et avance d’un problème par jour.
- **Point de départ** : contexte, outils, pièges et premier geste sont affichés immédiatement, avant toute question.
- **Vérification de la réponse** : le champ « Ta réponse » envoie la réponse de l’étudiant au modèle, qui la classe strictement en `correct` ou `incorrect`, sans résultat intermédiaire. Les petites variations typographiques et de notation sont acceptées. Une valeur arrondie à la place d’une valeur exacte est refusée.
- **Tuteur socratique** : discussion avec `deepseek/deepseek-v4.1-flash-1214` via OpenRouter. Le modèle reçoit une résolution complète pour guider juste, mais des règles strictes lui interdisent de révéler la valeur finale, de confirmer une réponse proposée ou de donner une solution complète.
- **Garde-fou côté client** : chaque réponse du tuteur est vérifiée avant affichage. Si elle contient une forme interdite, elle est remplacée par une question de repli.
- **Conversation sauvegardée** dans `localStorage` sous `daily-integral:chat:AAAA-MM-JJ:probleme`.

### 2. La Plume (défi d’écriture en français)

Reprise du dépôt [Ozi2039/plume](https://github.com/Ozi2039/plume), intégrée au même site et à la même clé.

- **Sujet du jour** : 48 sujets d’écriture tournent selon la date. Le sujet est une proposition : on peut écrire sur autre chose.
- **Repérage des erreurs** : le texte est envoyé au même modèle OpenRouter, qui liste chaque erreur (type, extrait exact, problème, règle de français). **Il ne donne jamais le texte corrigé** : l’auteur réécrit lui-même son texte puis clique de nouveau sur « Repérer mes erreurs ».
- **Objectif quotidien** : 100 mots par jour, suivi dans `localStorage` sous `daily-integral:plume:objectif`. Corriger un texte déjà compté n’ajoute pas ses mots une deuxième fois. L’objectif de l’ancienne application Plume (`plume.objectif`) est migré automatiquement.
- **Brouillon sauvegardé** pour la journée sous `daily-integral:plume:texte:AAAA-MM-JJ`.

### 3. L’énigme du jour

- **Catalogue** : 23 énigmes classiques (curated) et 727 énigmes générées à partir de 20 familles paramétrées (Pythagore, restes, fractions, probabilités, suites, âges, vitesses, débits, pourcentages, combinatoire…), soit 750 énigmes. Le cycle commence le 24 décembre 2026, un nouveau défi par jour.
- **Indices progressifs** : trois indices peuvent être affichés un par un ; ils guident sans écrire la réponse.
- **Vérification binaire** : le champ « Ta réponse » est vérifié par IA, avec la même règle strictement binaire `correct` ou `incorrect` que l’intégrale.
- **Explication** : elle n’apparaît qu’après un verdict `correct`, avec la réponse attendue.
- **Progression sauvegardée** (réponse, indices affichés, verdict) sous `daily-integral:enigme:AAAA-MM-JJ:enigme`.

### Clé OpenRouter (commune aux trois défis)

- Saisie dans l’application, gardée dans `localStorage` sous `daily-integral:openrouter-key`. Elle n’est envoyée qu’à OpenRouter.
- Les anciennes clés `atelier-integrales:openrouter-key` et `plume.cle` sont migrées automatiquement vers la nouvelle clé (les deux applications partagent l’origine `ozi2039.github.io`).
- Le modèle utilisé est `deepseek/deepseek-v4.1-flash-1214`.

## Démarrer en local

Prérequis : Node.js 20.19+ ou 22.12+.

```bash
npm install
npm run dev
```

Ouvrir l’adresse affichée par Vite (par défaut `http://localhost:3000`).

Commandes utiles :

```bash
npm test        # tests (intégrales, garde-fou, IA, Plume, énigmes)
npm run build   # vérification TypeScript + build dans dist/
npm run preview # prévisualiser le build
```

## Clé OpenRouter

1. Créer une clé sur <https://openrouter.ai/keys>.
2. Cliquer sur « Configurer la clé » dans l’application, coller la clé, puis « Enregistrer ».
3. La clé est stockée dans le navigateur. Pour la retirer, rouvrir « Gérer la clé » puis « Supprimer la clé ».

La clé est visible par le navigateur : utiliser de préférence une clé dédiée avec une limite de crédits.

En cas d’erreur, l’application affiche un message en français : clé refusée, crédits insuffisants, trop de requêtes, problème réseau, délai dépassé, etc. Le bouton « Réessayer » relance la dernière demande.

## Publier sur GitHub Pages

Le projet contient déjà le flux de travail `.github/workflows/deploy.yml`.

1. Créer un dépôt GitHub et y pousser ce projet sur la branche `main`.
2. Dans le dépôt : **Settings → Pages → Build and deployment → Source**, choisir **GitHub Actions**.
3. Le prochain push sur `main` (ou **Actions → Déployer sur GitHub Pages → Run workflow**) construit, teste et publie le site.
4. L’adresse ressemble à `https://NOM.github.io/NOM-DU-DEPOT/`.

`vite.config.ts` utilise `base: './'`, donc le site fonctionne aussi sous un sous-chemin de dépôt. Aucune clé n’est stockée dans le dépôt ni dans les secrets GitHub : chaque visiteur entre la sienne.

## Structure

```text
src/
  App.tsx                     choix du défi du jour, onglets, dialogue de clé
  styles.css                  styles et mise en page responsive
  components/
    Icons.tsx                 icônes SVG partagées
    MathMarkdown.tsx          rendu Markdown + KaTeX partagé
  features/
    integral/IntegralChallenge.tsx   intégrale du jour et tuteur socratique
    plume/PlumeChallenge.tsx         éditeur français, erreurs, objectif 100 mots
    puzzle/PuzzleChallenge.tsx       énigme du jour, indices, réponse, explication
  data/
    problems.ts               les 22 intégrales historiques, avec leur dossier complet
    bank.ts                   accès indexé aux 10 022 intégrales du catalogue
    generated.ts              assemblage des 13 familles d’intégrales
    generated/                familles paramétrées (bêta, gamma, trigonométrie, Fourier…)
    puzzles.ts                les 23 énigmes historiques (types + données)
    generatedPuzzles.ts       20 familles d’énigmes paramétrées (727 énigmes)
    puzzleBank.ts             accès indexé aux 750 énigmes
    plumeSubjects.ts          les 48 sujets d’écriture et leur rotation quotidienne
  lib/
    daily.ts                  choix déterministe de l’intégrale du jour
    puzzleDaily.ts            choix déterministe de l’énigme du jour
    tutor.ts                  prompt système, appel OpenRouter partagé, erreurs
    validator.ts              vérification IA binaire (intégrale et énigme)
    plume.ts                  prompt La Plume, analyse JSON, comptage des mots
    leakGuard.ts              détection des valeurs finales dans les réponses
    starter.ts                construction du message « Point de départ »
    storage.ts                clé, défi du jour, conversations, objectif, progression
    markdown.ts               normalisation des délimiteurs LaTeX
    leakGuard.test.ts         tests (intégrales, IA, validation)
    challenges.test.ts        tests (La Plume, énigmes, stockage)
```

## Ajouter ou modifier une intégrale

Les 22 intégrales historiques sont dans `src/data/problems.ts`. Chaque entrée contient :

- `statement` : le code KaTeX de l’intégrale ;
- `context`, `tools`, `pitfalls`, `firstMove` : le point de départ affiché à l’étudiant ;
- `finalAnswer`, `forbiddenForms` : la valeur finale et toutes les formes que le tuteur ne doit jamais écrire (le garde-fou utilise la même liste) ;
- `idea`, `solutionOutline`, `hints` : le dossier interne du tuteur ;
- `safetyReply` : la question de repli si une réponse est bloquée.

Les 10 000 autres intégrales viennent de 13 familles paramétrées dans `src/data/generated/`. Chaque famille produit des variantes à partir de paramètres entiers, avec la même valeur exacte, les mêmes formes interdites et un dossier complet pour le tuteur. Seule l’intégrale du jour est construite en mémoire : le bundle ne contient pas 10 000 textes de correction.

## Ajouter ou modifier une énigme

- **Énigme classique** : ajouter une entrée dans `CURATED_PUZZLES` (`src/data/puzzles.ts`) avec `title`, `theme`, `difficulty`, `statement`, `hints` (3), `answer` (valeur exacte, nombre ou LaTeX), `answerNote` (consigne courte pour la vérification) et `explanation` (affichée après un verdict correct). Les indices ne doivent pas contenir la réponse.
- **Énigme générée** : ajouter une famille dans `src/data/generatedPuzzles.ts` (liste de paramètres + fonction `build` qui calcule la réponse et rédige énoncé, indices et explication), puis l’ajouter à `FAMILIES`. Le cycle quotidien s’adapte automatiquement à `TOTAL_PUZZLES`.

Après une modification, lancer `npm test` : les tests vérifient l’unicité des identifiants et des énoncés, la présence de tous les champs, les cycles quotidiens, le comptage des mots, l’analyse des réponses de La Plume et les verdicts binaires.

## Limites connues

- **Intégrale** : le refus de révéler la réponse repose d’abord sur le prompt, puis sur un garde-fou par formes canoniques et approximations décimales. Un modèle peut toujours reformuler une valeur d’une manière non prévue ; ajouter la variante dans `forbiddenForms` si elle est repérée.
- **La Plume** : l’interdiction d’écrire la correction repose uniquement sur le prompt du modèle ; il n’y a pas de filtre côté client. Une erreur peut aussi être signalée à tort ou manquée.
- **Énigmes** : la vérification de la réponse est un appel IA séparé, comme pour l’intégrale. Si le réseau échoue ou si le modèle renvoie un verdict illisible, l’application affiche une erreur à réessayer et n’affiche jamais de verdict intermédiaire. L’explication n’est visible qu’après un verdict `correct`.
- **Appels OpenRouter** : ils se font directement depuis le navigateur. Il faut une connexion Internet et une clé avec des crédits pour le tuteur, la vérification des réponses, La Plume et les énigmes.
- **Changement de jour** : il se fait au rechargement de la page ; une page laissée ouverte pendant minuit garde les défis de la veille.
