# Stationnement près de Versailles-Chantiers

Guide statique en français pour comparer des options de stationnement autour de la gare de Versailles-Chantiers, consulter leurs sources datées et estimer les règles horaires générales de voirie.

## Ce que la page permet

- distinguer les conditions de gratuité limitée, les règles horaires et les replis payants ;
- consulter une distance à vol d’oiseau reproductible depuis le nœud gare OpenStreetMap `3497428295` et ouvrir un itinéraire vers les coordonnées documentées ;
- lire les limites, les contradictions de sources et les exclusions sans JavaScript ;
- simuler une date et une heure pour la règle générale du secteur Chantiers, avec renvoi vers la réglementation officielle.

La page ne fournit ni disponibilité en temps réel, ni réservation, ni paiement. Elle ne garantit pas qu’une place sera libre. La signalisation, les marquages au sol et les arrêtés temporaires sur place priment. Les conditions affichées doivent être confirmées avant déplacement, notamment lorsqu’un tableau tarifaire est ancien ou contredit un arrêté.

## Démarrer

Prérequis : Python 3.11 ou supérieur et Node.js 22.12 ou supérieur.

```bash
npm ci
npx playwright install chromium
npm test
npm run serve
```

Ouvrir `http://127.0.0.1:8931/`.

Le contenu essentiel est dans `index.html`. Après une modification volontaire de `data/parking-options.json`, régénérer et vérifier la liste statique :

```bash
npm run build
npm test
```

L’audit complémentaire mesure le rendu aux largeurs 375, 768, 1024 et 1440 pixels, le contraste, les cibles tactiles, les chevauchements de la frise horaire, axe-core et les états du formulaire :

```bash
npm run test:layout
```

Les rapports sont écrits dans `test-results/`, qui n’est pas versionné.

## Données et calcul des distances

`data/parking-options.json` est la référence des cinq options affichées. `scripts/build_options.py` génère leur HTML statique ; `python3 scripts/build_options.py --check` impose la cohérence avec `index.html`.

Les distances utilisent la formule de Haversine avec un rayon terrestre de 6 371 008,8 m, depuis le point gare `48.7954702, 2.1355157`, arrondies au mètre. Ce sont des distances à vol d’oiseau, pas des distances à pied ou en voiture. Les points de voirie représentent des tronçons OpenStreetMap, pas une place précise.

Le simulateur applique uniquement une règle générale. Les dimanches, jours fériés, mois d’août, voies à régime spécifique et parkings en ouvrage demandent une vérification distincte. Les jours fériés sont des fixtures explicites pour 2026 et 2027 dans `data/holidays.json` ; une année sans calendrier explicite retourne une demande de vérification plutôt qu’une gratuité déduite.

## Sources et licences

Les sources, dates de consultation et périmètres de chaque affirmation sont enregistrés dans `data/parking-options.json` et dans `specs/001-versailles-chantiers/research.md`.

- réglementation et tarifs municipaux : pages et documents de la Ville de Versailles, cités avec leurs liens ;
- parking EFFIA Chantiers : page de l’exploitant, citée avec son lien ;
- localisation et certains tags de stationnement : © OpenStreetMap contributors, licence ODbL 1.0, https://www.openstreetmap.org/copyright ;
- polices Lexend et Source Sans 3 : auto-hébergées, licences OFL fournies dans `assets/fonts/`.

La Base nationale des lieux de stationnement n’est plus utilisée : sa page la déclare non maintenue et non actualisée. Les enregistrements du flux ArcGIS Versailles Grand Parc ne sont pas republiés : licence non spécifiée et libellés contradictoires. La rue Vergennes n’est pas recommandée comme option générale en raison de tags OSM contradictoires selon les tronçons.

## Structure

- `assets/rules.js` : validation et évaluation pure des règles ;
- `assets/app.js` : interaction, annonces accessibles et invalidation des résultats obsolètes ;
- `assets/styles.css` : mise en page responsive, focus et réduction des animations ;
- `tests/` : validation des données, règles, parcours navigateur et audit de mise en page ;
- `.github/workflows/` : tests et assemblage du site statique pour GitHub Pages ;
- `specs/001-versailles-chantiers/` : spécification, plan, données, contrats et tâches Spec Kit.

## Limites de vérification

Les tests automatisés vérifient le code et le rendu mesuré, pas la signalisation physique ni les tarifs effectivement appliqués sur place. L’inspection visuelle humaine des captures n’a pas pu être réalisée dans l’environnement de développement : les mesures DOM, géométrie, contraste et axe-core constituent des preuves distinctes et ne doivent pas être présentées comme une approbation visuelle.
