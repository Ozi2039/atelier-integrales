# Daily Integral

Une intégrale définie avancée chaque jour, et un tuteur qui aide à construire l’intuition **sans jamais donner la valeur finale**.

L’application est en français. Elle est entièrement statique : elle peut être publiée sur GitHub Pages, sans serveur ni base de données.

## Ce que fait l’application

- **Intégrale du jour** : 10 022 intégrales tirées d’un cycle quotidien déterministe (22 historiques et 10 000 générées). Le cycle commence le 24 décembre 2026 et avance d’un problème par jour, soit environ 27 ans avant de revenir au début.
- **Point de départ** : contexte, outils, pièges et premier geste sont affichés immédiatement, avant toute question.
- **Vérification de la réponse** : le champ « Ta réponse » envoie la réponse de l’étudiant au modèle, qui la classe strictement en `correct` ou `incorrect`, sans résultat intermédiaire. Les petites variations typographiques et de notation sont acceptées (LaTeX ou Unicode, espaces, virgule ou point, fractions équivalentes, ordre des facteurs). Une valeur arrondie à la place d’une valeur exacte est refusée.
- **Tuteur socratique** : l’étudiant discute avec `deepseek/deepseek-v4.1-flash-1214` via OpenRouter. Le modèle reçoit une résolution complète pour guider juste, mais des règles strictes lui interdisent de révéler la valeur finale, de confirmer une réponse proposée ou de donner une solution complète.
- **Garde-fou côté client** : chaque réponse est vérifiée avant affichage. Si elle contient une forme interdite (valeur exacte, variante, approximation décimale, déclaration de zéro), elle est remplacée par une question de repli.
- **Clé OpenRouter** : saisie dans l’application, gardée dans `localStorage` sous `daily-integral:openrouter-key`. Elle n’est envoyée qu’à OpenRouter. Les anciennes clés `atelier-integrales:*` sont migrées automatiquement.
- **Conversation sauvegardée** : la discussion du jour est conservée dans `localStorage` sous `daily-integral:chat:AAAA-MM-JJ:probleme`. Le bouton « Nouvelle discussion » l’efface.
- **Rendu mathématique** : KaTeX pour l’intégrale et pour les réponses du tuteur (`$...$`, `$$...$$`, `\(...\)`, `\[...\]`).

## Démarrer en local

Prérequis : Node.js 20.19+ ou 22.12+.

```bash
npm install
npm run dev
```

Ouvrir l’adresse affichée par Vite (par défaut `http://localhost:3000`).

Commandes utiles :

```bash
npm test        # tests du garde-fou, du cycle quotidien et du client OpenRouter
npm run build   # vérification TypeScript + build dans dist/
npm run preview # prévisualiser le build
```

## Clé OpenRouter

1. Créer une clé sur <https://openrouter.ai/keys>.
2. Cliquer sur « Configurer la clé » dans l’application, coller la clé, puis « Enregistrer ».
3. La clé est stockée dans le navigateur. Pour la retirer, rouvrir « Gérer la clé » puis « Supprimer la clé ».

Le modèle utilisé est `deepseek/deepseek-v4.1-flash-1214`. La clé est visible par le navigateur : utiliser de préférence une clé dédiée avec une limite de crédits.

En cas d’erreur, l’application affiche un message en français : clé refusée, crédits insuffisants, trop de requêtes, problème réseau, délai dépassé, etc. Le bouton « Réessayer » relance la dernière question.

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
  App.tsx                  interface, discussion, réglage de la clé
  styles.css               styles et mise en page responsive
  data/problems.ts         les 22 intégrales historiques, avec leur dossier complet
  data/bank.ts             accès indexé aux 10 022 intégrales du catalogue
  data/generated.ts        assemblage des 13 familles et génération à la demande
  data/generated/          familles paramétrées (bêta, gamma, trigonométrie, Fourier…)
  lib/
    daily.ts               choix déterministe de l’intégrale du jour
    tutor.ts               prompt système, appel OpenRouter partagé, erreurs
    validator.ts           vérification IA binaire de la réponse de l’étudiant
    leakGuard.ts           détection des valeurs finales dans les réponses
    starter.ts             construction du message « Point de départ »
    storage.ts             clé et conversations dans localStorage
    markdown.ts            normalisation des délimiteurs LaTeX
    leakGuard.test.ts      tests
```

## Ajouter ou modifier une intégrale

Les 22 intégrales historiques sont dans `src/data/problems.ts`. Chaque entrée contient :

- `statement` : le code KaTeX de l’intégrale ;
- `context`, `tools`, `pitfalls`, `firstMove` : le point de départ affiché à l’étudiant ;
- `finalAnswer`, `forbiddenForms` : la valeur finale et toutes les formes que le tuteur ne doit jamais écrire (le garde-fou utilise la même liste) ;
- `idea`, `solutionOutline`, `hints` : le dossier interne du tuteur ;
- `safetyReply` : la question de repli si une réponse est bloquée.

Les 10 000 autres intégrales viennent de 13 familles paramétrées dans `src/data/generated/`. Chaque famille produit des variantes à partir de paramètres entiers, avec la même valeur exacte, les mêmes formes interdites et un dossier complet pour le tuteur. Seule l’intégrale du jour est construite en mémoire : le bundle ne contient pas 10 000 textes de correction. Pour augmenter le catalogue, on peut relever le `quota` d’une famille ou ajouter une famille dans `src/data/generated.ts`.

Le cycle quotidien s’adapte automatiquement à `TOTAL_PROBLEMS`. Après une modification, lancer `npm test` : les tests vérifient que les 10 022 identifiants et énoncés sont uniques, que chaque forme interdite est détectée, que les messages de départ, les indices et les messages de repli ne contiennent jamais la réponse, et que la vérification de la réponse n’accepte que les verdicts `correct` ou `incorrect`.

## Limites connues

- Le refus de révéler la réponse repose d’abord sur le prompt, puis sur un garde-fou par formes canoniques et approximations décimales. Un modèle peut toujours reformuler une valeur d’une manière non prévue ; ajouter la variante dans `forbiddenForms` si elle est repérée.
- Les appels OpenRouter se font directement depuis le navigateur. Il faut une connexion Internet et une clé avec des crédits, pour le tuteur comme pour la vérification de la réponse.
- La vérification de la réponse est un appel IA séparé. Si le réseau échoue ou si le modèle renvoie un verdict illisible, l’application affiche une erreur à réessayer et n’affiche jamais de verdict intermédiaire.
- Le changement de jour se fait au rechargement de la page ; une page laissée ouverte pendant minuit garde l’intégrale de la veille.
