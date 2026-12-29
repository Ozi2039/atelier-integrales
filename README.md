# L’Atelier du jour

Trois défis quotidiens au choix : une **intégrale définie** avec un tuteur socratique, un **texte en français** à corriger soi-même avec **La Plume**, ou un **problème de mathématiques** à indices. Le but : choisir un défi par jour pour garder l’esprit en mouvement.

L’application est en français. Elle est entièrement statique : elle peut être publiée sur GitHub Pages, sans serveur ni base de données.

## Ce que fait l’application

À la première visite de la journée, l’application demande de choisir l’un des trois défis. Le choix est gardé pour la date du jour dans `localStorage` (`daily-integral:defi:AAAA-MM-JJ`). Des onglets permettent ensuite de passer d’un défi à l’autre.

Pour chaque défi, l’application propose le **premier élément non terminé** de la banque (500 intégrales, 500 sujets, 500 énigmes). Le même élément reste proposé toute la journée (`daily-integral:item:AAAA-MM-JJ:defi`). Un élément terminé ne revient jamais. Un élément seulement essayé, sans bonne réponse ou sans objectif atteint, n’est pas terminé : il revient un autre jour. Si tu ne fais qu’un défi dans la journée, les deux autres restent donc à faire pour un autre jour.

### 1. L’intégrale du jour

- **Catalogue** : 500 intégrales (22 historiques et 478 générées). Les 478 intégrales générées viennent des 13 familles paramétrées, avec 36 ou 37 cas par famille répartis régulièrement dans la liste complète des paramètres : la banque reste variée. L’intégrale terminée ne revient plus ; tant qu’elle n’est pas terminée, elle reste la proposition du jour suivant.
- **Point de départ** : contexte, outils, pièges et premier geste sont affichés immédiatement, avant toute question.
- **Vérification de la réponse** : le champ « Ta réponse » envoie la réponse de l’étudiant au modèle, qui la classe strictement en `correct` ou `incorrect`, sans résultat intermédiaire. Les petites variations typographiques et de notation sont acceptées. Une valeur arrondie à la place d’une valeur exacte est refusée.
- **Tuteur socratique** : discussion avec DeepSeek (`deepseek-flash` sur l’API DeepSeek directe, ou `deepseek/deepseek-v4.1-flash-1214` via OpenRouter). Le modèle reçoit une résolution complète pour guider juste, mais des règles strictes lui interdisent de révéler la valeur finale, de confirmer une réponse proposée ou de donner une solution complète.
- **Garde-fou côté client** : chaque réponse du tuteur est vérifiée avant affichage. Si elle contient une forme interdite, elle est remplacée par une question de repli.
- **Conversation sauvegardée** dans `localStorage` sous `daily-integral:chat:AAAA-MM-JJ:probleme`.

### 2. La Plume (défi d’écriture en français)

Reprise du dépôt [Ozi2039/plume](https://github.com/Ozi2039/plume), intégrée au même site et à la même clé.

- **Sujet du jour** : 500 sujets d’écriture (les 48 d’origine et 452 nouveaux). Le premier sujet non terminé est proposé ; un sujet se termine quand l’objectif de 100 mots du jour est atteint. Le sujet est une proposition : on peut écrire sur autre chose.
- **Repérage des erreurs** : le texte est envoyé au même modèle (DeepSeek ou OpenRouter), qui liste chaque erreur (type, extrait exact, problème, règle de français). **Il ne donne jamais le texte corrigé** : l’auteur réécrit lui-même son texte puis clique de nouveau sur « Repérer mes erreurs ».
- **Objectif quotidien** : 100 mots par jour, suivi dans `localStorage` sous `daily-integral:plume:objectif`. Corriger un texte déjà compté n’ajoute pas ses mots une deuxième fois. L’objectif de l’ancienne application Plume (`plume.objectif`) est migré automatiquement.
- **Brouillon sauvegardé** pour la journée sous `daily-integral:plume:texte:AAAA-MM-JJ`.

### 3. L’énigme du jour (problèmes de mathématiques)

- **Catalogue** : 23 problèmes classiques (curated) et 477 problèmes générés à partir de 20 familles paramétrées, soit 500 problèmes. Chaque famille garde un nombre fixe de cas, répartis régulièrement dans sa liste de paramètres. Le premier problème non terminé est proposé ; une bonne réponse le retire définitivement de la banque.
- **Thèmes** : arithmétique (restes de grandes puissances, équations diophantiennes, inverse modulaire, valuation d’une factorielle, pgcd de puissances), algèbre (relations de Viète, coefficient binominal, systèmes symétriques), analyse (intégrales de polynômes, séries géométriques et télescopiques, équations exponentielles et logarithmiques, intégration par parties), combinatoire (chemins sur une grille, dérangements), probabilités conditionnelles et espérance, géométrie (aire par Héron, distance à une droite, points du réseau dans un disque, triangle inscrit), trigonométrie (angle double), nombres complexes, inégalités (AM-GM) et optimisation.
- **Indices progressifs** : trois indices peuvent être affichés un par un ; ils guident sans écrire la réponse.
- **Vérification binaire** : le champ « Ta réponse » est vérifié par IA, avec la même règle strictement binaire `correct` ou `incorrect` que l’intégrale. Les réponses exactes (fractions, racines, $\pi$, etc.) sont acceptées.
- **Explication** : elle n’apparaît qu’après un verdict `correct`, avec la réponse attendue.
- **Progression sauvegardée** (réponse, indices affichés, verdict) sous `daily-integral:enigme:AAAA-MM-JJ:enigme`.

### Clé API (DeepSeek ou OpenRouter, commune aux trois défis)

- Saisie dans l’application, gardée dans `localStorage` sous `daily-integral:openrouter-key`. Elle n’est envoyée qu’au fournisseur choisi.
- **DeepSeek direct** : clé de <https://platform.deepseek.com/api_keys>, modèle `deepseek-flash`, appel à `https://api.deepseek.com/chat/completions`. Le raisonnement caché est désactivé pour que les réponses restent rapides et que le mode JSON fonctionne pour le correcteur et La Plume.
- **OpenRouter** : clé de <https://openrouter.ai/keys>, modèle `deepseek/deepseek-v4.1-flash-1214`.
- Le fournisseur est détecté par le préfixe de la clé (`sk-or-` pour OpenRouter, sinon DeepSeek) et peut être changé dans le dialogue. Il est gardé sous `daily-integral:provider`.
- Les anciennes clés `atelier-integrales:openrouter-key` et `plume.cle` sont migrées automatiquement vers la nouvelle clé (les deux applications partagent l’origine `ozi2039.github.io`).

### Rappel quotidien

- Le bouton « Rappel » dans l’en-tête ouvre le réglage : heure (format 24 h) et activation. Le navigateur demande alors l’autorisation d’afficher des notifications.
- Le rappel s’affiche une fois par jour à l’heure choisie. Le message suggère l’un des trois défis selon ceux déjà terminés : le défi fait le moins récemment, puis le moins souvent, en ignorant ce qui est déjà terminé aujourd’hui s’il reste un choix. Les réglages (activation, heure, dernière date de rappel) sont gardés sous `daily-integral:rappel`.
- **Limite importante** : le site est statique et sans serveur. Dans un navigateur, le rappel fonctionne seulement quand L’Atelier du jour est ouvert dans un onglet (il peut être en arrière-plan) ; le navigateur peut le retarder si l’onglet est resté longtemps inactif. Il ne s’affiche pas si le site est entièrement fermé.
- **Application Android** : le rappel passe par une alarme locale et une vraie notification Android (voir la section Application Android). Il fonctionne même quand l’application est fermée.
- Si les notifications sont bloquées, le dialogue explique comment les autoriser dans les réglages du navigateur ou, dans l’application Android, propose le bouton « Ouvrir les réglages Android ».

### Série quotidienne et progression

- Un jour compte quand tu termines au moins un défi : verdict `correct` à l’intégrale ou à l’énigme, ou objectif de 100 mots atteint avec La Plume.
- Les défis terminés sont gardés par jour sous `daily-integral:fait:AAAA-MM-JJ` (liste JSON des identifiants `integrale`, `plume`, `enigme`).
- Les éléments terminés sont gardés par défi sous `daily-integral:termine:integrale` (identifiants d’intégrales), `daily-integral:termine:enigme` (identifiants d’énigmes) et `daily-integral:termine:plume` (numéros de sujets). Une tentative sans bonne réponse n’y figure pas.
- Le bouton flamme de l’en-tête montre la série actuelle. Son dialogue affiche la série actuelle, la meilleure série, le nombre de jours terminés, la progression depuis le début pour les trois défis (terminés sur 500, avec une barre) et les 7 derniers jours.
- La progression compte les éléments terminés depuis le début, comparés aux 500 de chaque banque. Quand les 500 éléments d’un défi sont terminés, l’onglet affiche « Banque terminée ».
- La série reste active pendant la journée si hier a été terminé ; elle tombe à zéro après une journée complète sans défi terminé. Elle est calculée à partir de l’historique local, sans serveur.
- **Migration** : au premier chargement de cette version, les anciens jours de `daily-integral:fait:` sont reportés vers les éléments que l’ancien cycle par date proposait ce jour-là (quand ils existent encore dans la banque de 500). Un drapeau `daily-integral:termine:migre` empêche de rejouer la migration.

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

## Clé API (DeepSeek ou OpenRouter)

1. Créer une clé sur <https://platform.deepseek.com/api_keys> (DeepSeek) ou sur <https://openrouter.ai/keys> (OpenRouter).
2. Cliquer sur « Configurer la clé » dans l’application. Le fournisseur est détecté automatiquement (préfixe `sk-or-` = OpenRouter, sinon DeepSeek) ; il peut aussi être choisi à la main. Coller la clé, puis cliquer sur « Enregistrer ».
3. La clé est stockée dans le navigateur. Pour la retirer, rouvrir « Gérer la clé » puis « Supprimer la clé ».

La clé est visible par le navigateur : utiliser de préférence une clé dédiée avec une limite de crédits.

En cas d’erreur, l’application affiche un message en français : clé refusée, crédits ou solde insuffisants, trop de requêtes, problème réseau, délai dépassé, etc. Le bouton « Réessayer » relance la dernière demande.

## Publier sur GitHub Pages

Le projet contient déjà le flux de travail `.github/workflows/deploy.yml`.

1. Créer un dépôt GitHub et y pousser ce projet sur la branche `main`.
2. Dans le dépôt : **Settings → Pages → Build and deployment → Source**, choisir **GitHub Actions**.
3. Le prochain push sur `main` (ou **Actions → Déployer sur GitHub Pages → Run workflow**) construit, teste et publie le site.
4. L’adresse ressemble à `https://NOM.github.io/NOM-DU-DEPOT/`.

`vite.config.ts` utilise `base: './'`, donc le site fonctionne aussi sous un sous-chemin de dépôt. Aucune clé n’est stockée dans le dépôt ni dans les secrets GitHub : chaque visiteur entre la sienne.

## Application Android (APK)

- **Téléchargement** : <https://ozi2039.github.io/atelier-integrales/atelier-du-jour.apk> (lien dans le pied de page du site). L’ancienne adresse <https://ozi2039.github.io/plume/plume.apk> sert le même APK.
- **Contenu** : l’APK embarque le site construit (`dist/`) dans une WebView. Il contient donc les mêmes banques de 500 éléments, la file sans répétition, la progression et la série. La clé API, les textes et la progression restent sur le téléphone.
- **Mise à jour** : même identifiant (`com.plume.french`) et même clé de signature que l’ancienne application Plume ; l’APK s’installe par-dessus Plume et garde les données locales. Le bouton « Vérifier les mises à jour », visible seulement dans l’application, lit `version.json` et installe le nouvel APK.
- **Clavier** : l’application coupe les suggestions et l’autocorrection du clavier.
- **Rappel quotidien** : une alarme locale exacte (`USE_EXACT_ALARM`) et une vraie notification Android (autorisation demandée sur Android 13 et plus). Le rappel fonctionne même quand l’application est fermée ; l’alarme est replanifiée au redémarrage, après un changement d’heure ou de fuseau et à chaque ouverture de l’application. L’historique des défis terminés est copié sur le côté Android : la suggestion du défi est calculée au moment de la notification, comme dans la page, même après plusieurs jours sans ouvrir l’application. Changer l’heure ou réactiver le rappel permet de recevoir la notification du jour à la nouvelle heure. Le bouton de la notification ouvre l’application.
- **Source** : `android-app/`. Le flux `.github/workflows/deploy.yml` construit le site et l’APK, puis publie `atelier-du-jour.apk` et `version.json` avec le site.
- **Build local** : lancer `npm run build`, puis `JAVA_HOME=<jdk17> ANDROID_SDK_ROOT=<sdk avec platforms/android-34 et build-tools/34.0.0> bash android-app/build.sh`.

## Structure

```text
android-app/
  AndroidManifest.xml         application Android (WebView, package com.plume.french)
  build.sh                    construction de l'APK sans Gradle
  java/com/plume/french/      MainActivity (WebView, pont de mise à jour) et InstallReceiver
  res/                        thème et icône
  plume-debug.keystore        clé de signature (même que l'ancienne application Plume)
src/
  App.tsx                     choix du défi du jour, onglets, dialogue de clé
  styles.css                  styles et mise en page responsive
  components/
    BankComplete.tsx          écran « Banque terminée » (500 éléments faits)
    Icons.tsx                 icônes SVG partagées
    MathMarkdown.tsx          rendu Markdown + KaTeX partagé
  features/
    integral/IntegralChallenge.tsx   intégrale du jour et tuteur socratique
    plume/PlumeChallenge.tsx         éditeur français, erreurs, objectif 100 mots
    puzzle/PuzzleChallenge.tsx       énigme du jour, indices, réponse, explication
  data/
    problems.ts               les 22 intégrales historiques, avec leur dossier complet
    bank.ts                   accès indexé aux 500 intégrales du catalogue
    generated.ts              assemblage des 13 familles d’intégrales
    generated/                familles paramétrées (bêta, gamma, trigonométrie, Fourier…)
    puzzles.ts                les 23 problèmes classiques (types + données)
    generatedPuzzles.ts       20 familles de problèmes paramétrés (727 problèmes)
    puzzleBank.ts             accès indexé aux 500 problèmes
    plumeSubjects.ts          les 500 sujets d’écriture (48 d’origine + 452 nouveaux)
    plumeSubjectsExtra.ts     les 452 nouveaux sujets d’écriture
  lib/
    daily.ts                  dates locales et jours depuis le 24 décembre 2026
    progress.ts               éléments terminés, défi du jour, progression, migration
    providers.ts              fournisseurs DeepSeek direct et OpenRouter, modèles, détection de clé
    reminder.ts               heure du rappel, calcul du prochain rappel, déclenchement quotidien
    streak.ts                 série quotidienne, historique par jour, suggestion du défi
    tutor.ts                  prompt système, appel IA partagé (DeepSeek/OpenRouter), erreurs
    validator.ts              vérification IA binaire (intégrale et énigme)
    plume.ts                  prompt La Plume, analyse JSON, comptage des mots
    leakGuard.ts              détection des valeurs finales dans les réponses
    starter.ts                construction du message « Point de départ »
    storage.ts                clé, fournisseur, rappel, défi du jour, défis terminés, conversations, objectif, progression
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

Les 478 autres intégrales viennent de 13 familles paramétrées dans `src/data/generated/`. Chaque famille garde 36 ou 37 cas (`quota`), choisis régulièrement dans sa liste complète de paramètres par `pickEvenlyIndices`. Chaque cas a la même valeur exacte, les mêmes formes interdites et un dossier complet pour le tuteur. Seule l’intégrale du jour est construite en mémoire.

## Ajouter ou modifier une énigme

- **Problème classique** : ajouter une entrée dans `CURATED_PUZZLES` (`src/data/puzzles.ts`) avec `title`, `theme`, `difficulty`, `statement`, `hints` (3), `answer` (valeur exacte, nombre ou LaTeX), `answerNote` (consigne courte pour la vérification) et `explanation` (affichée après un verdict correct). Les indices ne doivent pas contenir la réponse.
- **Problème généré** : ajouter une famille dans `src/data/generatedPuzzles.ts` (liste de paramètres, `quota`, fonction `build` qui calcule la réponse et rédige énoncé, indices et explication), puis l’ajouter à `FAMILIES`. La banque garde `quota` cas répartis régulièrement dans la liste. Pour rester à 500 énigmes, ajuster les quotas ou `TOTAL_PUZZLES`.

Après une modification, lancer `npm test` : les tests vérifient l’unicité des identifiants et des énoncés, la présence de tous les champs, les banques de 500 éléments, le choix du premier élément non terminé, la progression, le comptage des mots, l’analyse des réponses de La Plume et les verdicts binaires.

## Limites connues

- **Banques** : chaque banque contient 500 éléments. Une fois les 500 terminés, le défi affiche « Banque terminée » et ne propose plus de nouvel élément.
- **Intégrale** : le refus de révéler la réponse repose d’abord sur le prompt, puis sur un garde-fou par formes canoniques et approximations décimales. Un modèle peut toujours reformuler une valeur d’une manière non prévue ; ajouter la variante dans `forbiddenForms` si elle est repérée.
- **La Plume** : l’interdiction d’écrire la correction repose uniquement sur le prompt du modèle ; il n’y a pas de filtre côté client. Une erreur peut aussi être signalée à tort ou manquée.
- **Énigmes** : la vérification de la réponse est un appel IA séparé, comme pour l’intégrale. Si le réseau échoue ou si le modèle renvoie un verdict illisible, l’application affiche une erreur à réessayer et n’affiche jamais de verdict intermédiaire. L’explication n’est visible qu’après un verdict `correct`.
- **Appels OpenRouter** : ils se font directement depuis le navigateur. Il faut une connexion Internet et une clé avec des crédits pour le tuteur, la vérification des réponses, La Plume et les énigmes.
- **Changement de jour** : il se fait au rechargement de la page ; une page laissée ouverte pendant minuit garde les défis de la veille.
- **Application Android** : le rappel est une notification Android locale (alarme sans serveur). Certains téléphones (gestion de batterie du constructeur, mode économie d’énergie) peuvent la retarder ou la bloquer. Android efface les alarmes après un arrêt forcé de l’application (elles reviennent à la prochaine ouverture). La suggestion utilise l’historique enregistré lors du dernier passage dans l’application. La mise à jour se fait avec le bouton « Vérifier les mises à jour » ou en réinstallant l'APK.
