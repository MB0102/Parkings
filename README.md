# Stationnement près de Versailles-Chantiers

Guide statique en français pour comparer des options de stationnement autour de la gare de Versailles-Chantiers, consulter leurs sources datées et estimer les règles horaires générales de voirie.

## Ce que la page permet

- distinguer les conditions de gratuité limitée, les règles horaires et les replis payants ;
- consulter une distance à vol d’oiseau reproductible depuis le nœud gare OpenStreetMap `3497428295` et ouvrir un itinéraire vers les coordonnées documentées ;
- lire les limites, les contradictions de sources et les exclusions sans JavaScript ;
- simuler une date et une heure pour les périodes générales de redevance de la voirie à Chantiers, sans conclure sur un tronçon précis ni sur les parkings en ouvrage, avec renvoi vers la réglementation officielle.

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

Les rapports sont écrits dans `test-results/`, répertoire de sortie ignoré par Git et non versionné. Il est régénéré pour chaque vérification ; les preuves du candidat figé et leurs empreintes sont conservées séparément hors du dépôt. Le workflow CI publie `test-results/layout-audit.json` comme artefact de contrôle.

## Données et calcul des distances

`data/parking-options.json` est la référence des quatre options affichées. La liste éditoriale non exhaustive est explicitement limitée à Noailles, Sceaux, Limoges et Europe ; elle ne découle pas d’un seuil de distance et ne prétend pas à l’exhaustivité. Chaque option exige des coordonnées reproductibles, au moins une source officielle datée, une décision de réutilisation explicite, une localisation non contradictoire et des limitations documentées. `scripts/build_options.py` génère leur HTML statique ; `python3 scripts/build_options.py --check` impose la cohérence avec `index.html`.

Les distances utilisent la formule de Haversine avec un rayon terrestre de 6 371 008,8 m, depuis le point gare `48.7954702, 2.1355157`, arrondies au mètre. Ce sont des distances à vol d’oiseau, pas des distances à pied ou en voiture. Chaque option utilise le centre de la boîte englobante du way OpenStreetMap, avec les quatre bornes enregistrées dans le JSON. Il ne s’agit ni d’une place précise ni d’une entrée garantie.

Le simulateur applique uniquement les périodes générales de redevance de la voirie à Chantiers. Il ne couvre ni un tronçon sélectionné, ni les zones rouge/orange ou régimes spécifiques, ni les parkings. Les dimanches, jours fériés et mois d’août demandent une vérification distincte. Les jours fériés 2026–2027 sont générés par `scripts/build_holidays.py` et contrôlés contre la référence Etalab hors ligne ; une année sans calendrier explicite retourne une demande de vérification plutôt qu’une gratuité déduite. Si le chargement du calendrier échoue, le formulaire reste utilisable et affiche le même résultat prudent avec les exceptions dimanche/août détectables, sans conclure sur un jour férié.

## Sources et licences

Les sources, dates de consultation et périmètres de chaque affirmation sont enregistrés dans `data/parking-options.json` et dans `specs/001-versailles-chantiers/research.md`.

- réglementation et tarifs municipaux : reformulations limitées et datées de la Ville de Versailles, avec fondement CRPA enregistré dans `reuseDecisions` ; ce registre n’est ni une Licence Ouverte ni un avis juridique externe ;
- jours fériés : jeu Etalab « Jours fériés en France » sous Licence Ouverte 2.0 (`lov2`, métadonnée data.gouv.fr consultée le 21 décembre 2026), dates recalculées et comparées à la référence hors ligne ;
- contenu de l’exploitant souterrain : exclu de la republication par prudence, sans URL, coordonnées ou tarifs copiés ;
- localisation et certains tags de stationnement : © OpenStreetMap contributors, licence ODbL 1.0, https://www.openstreetmap.org/copyright ;
- polices Lexend et Source Sans 3 : auto-hébergées, licences OFL fournies dans `assets/fonts/`.

La Base nationale des lieux de stationnement n’est plus utilisée : sa page la déclare non maintenue et non actualisée. Les enregistrements du flux ArcGIS Versailles Grand Parc ne sont pas republiés : licence non spécifiée et coexistence non réconciliée des champs GRATUIT et Voies payantes. La rue Vergennes n’est pas recommandée comme option générale en raison de tags OSM contradictoires selon les tronçons.

## Structure

- `assets/rules.js` : validation et évaluation pure des règles ;
- `assets/app.js` : interaction, annonces accessibles et invalidation des résultats obsolètes ;
- `assets/styles.css` : mise en page responsive, focus et réduction des animations ;
- `tests/` : validation des données, règles, parcours navigateur et audit de mise en page ;
- `.github/workflows/` : tests et assemblage du site statique pour GitHub Pages ;
- `specs/001-versailles-chantiers/` : spécification, plan, données, contrats et tâches Spec Kit.

## Limites de vérification

Les tests automatisés vérifient le code et le rendu mesuré, pas la signalisation physique ni les tarifs effectivement appliqués sur place. L’inspection visuelle directe des captures n’a pas pu être réalisée dans l’environnement de développement : les mesures DOM, géométrie, contraste et axe-core constituent des preuves distinctes et ne doivent pas être présentées comme une approbation visuelle.
