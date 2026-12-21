# Research: Stationnement près de Versailles-Chantiers

## Decision: static native web application

**Rationale**: The requested scope is one informational page with a small deterministic rule evaluator. Native HTML/CSS/JavaScript avoids a framework runtime, keeps core content readable without JavaScript, and deploys directly to GitHub Pages.

**Alternatives considered**: React/Vite and a server-backed application were rejected as unnecessary operational and build complexity for this scope.

## Decision: official sources override conflicting crowdsourced tags

**Rationale**: The Ville de Versailles publishes parking pages and municipal order A 2022/1280, effective 2022-07-01. These official sources support specific claims with links and retrieval dates. The underground operator's content is excluded from republishing as a precaution pending a sufficiently clear reuse basis; no operator URL or copied tariff/location data is retained. Old documents and tariff tables still require on-site confirmation.

**Alternatives considered**: Using all OSM `fee=no` records was rejected after municipal-order cross-checks found contradictions. Republishing Versailles Grand Parc ArcGIS records was rejected because labels such as `ZONE_=GRATUIT` coexist with `TEMPS=Voies payantes`, and data.gouv.fr reports the licence as `notspecified`.

## Decision: curated options rather than a live map dataset

**Rationale**: A small, non-exhaustive set of traceable options is more useful and honest than hundreds of unverified points. The current editorial list is explicitly limited to `rue-noailles-673668471`, `parking-sceaux`, `rue-limoges-22696292`, and `parking-europe`; it is not derived from a distance threshold and makes no completeness claim. Inclusion requires reproducible coordinates, dated official evidence, an explicit reuse decision, noncontradictory location evidence and material limitations. Adding or removing an option requires intentional editorial review. The page links to external maps for routing instead of implying live availability.

**Alternatives considered**: A live Overpass map and automatic ArcGIS import were rejected for the first release because freshness, licence, access restrictions, and local rules cannot be guaranteed.

## Decision: pure rule module with explicit exceptions

**Rationale**: Normal Chantiers on-street charging is 09:00–12:30 and 14:00–19:00, generally Monday–Saturday except public holidays and August. Sundays, holidays, August, and listed streets require explicit explanations rather than a binary free/paid label.

**Alternatives considered**: A single national rule or a generic “free at night/weekend” badge was rejected because municipal exceptions and parking-lot hours differ.

## Decision: verified holiday fixtures

**Rationale**: Movable French public holidays are generated with the Anonymous Gregorian computus for Easter Sunday, then Easter Monday (+1 day), Ascension (+39 days) and Whit Monday (+50 days). Fixed metropolitan holidays are added explicitly. `scripts/build_holidays.py --check` compares all 22 generated dates for 2026–2027 with the independently downloaded Etalab reference in `tests/fixtures/holidays-reference.json` and checks both runtime/test fixture files byte-for-byte. The Etalab API and Service-Public F2405 were also consulted on 2026-12-21.

**Alternatives considered**: Hard-coding unverified dates or shipping the erroneous probe output was rejected.

## Decision: straight-line distance, clearly labelled

**Rationale**: Haversine distance from OSM railway station node 3497428295 (`48.7954702, 2.1355157`) provides reproducible estimates without implying a pedestrian route. Every retained option uses the arithmetic centre of its recorded OSM way bounding box — the mean of each axis's minimum and maximum coordinates, rounded to seven decimals — with all four bounds stored for recalculation. This is not a geometric centroid.

**Alternatives considered**: Walking/driving distances were rejected because they require a routing provider and can change by entrance and access restrictions.

## Decision: self-hosted fonts and no third-party runtime calls

**Rationale**: Local assets improve privacy, predictable loading, and offline/test behavior. System fallbacks remain available if a font fails.

**Alternatives considered**: Google Fonts runtime links and external map tiles were rejected for the first release.

## Decision: Playwright and axe-core for verification

**Rationale**: Real-browser tests can exercise form input, route links, responsive reflow, keyboard behavior, no-JS content, and accessibility scanning. Chromium is already present in the environment.

**Alternatives considered**: DOM-only tests were rejected because they cannot verify layout, focus, or real browser interaction.

## Decision: GitHub Actions Pages deployment

**Rationale**: The requested repository had no site and Pages was not configured when research began. A standard static-site workflow can publish the complete root site while CI runs tests. Composio exposes Pages configuration and workflow-run reads even though local `gh` is unauthenticated.

**Alternatives considered**: Manual hosting or an external static host was rejected because the user requested deployment from the GitHub repository.

## Decision: paid fallback and explicit source conflicts

**Rationale**: The municipal tariff table dated 2025-01-01 lists Sceaux first hour at 2.20 EUR, while order A 2022/1280 article 3 alinéa 3 describes a free first hour on that parking followed by quarter-hour charging; article 12 separately describes charging from the second hour. These official documents diverge on the first hour, so the page displays Sceaux only as a paid fallback and tells the driver to confirm. Europe remains a dated limited-free lead, explicitly labelled with its 2025 table date.

**Alternatives considered**: Choosing the older order to claim a free first hour, or hiding Sceaux entirely, was rejected because it would either mislead the driver or conceal a useful nearby fallback.

## Decision: segment-level street recommendations

**Rationale**: Municipal order article 7 lists Noailles and Limoges in the green zone. OSM supplies segment-specific parking-access tags: Noailles way 673668471 has street-side parking on both sides; Limoges way 22696292 has a lane on the left and no parking on the right. These explicit segments are more defensible than street-wide claims.

**Alternatives considered**: Recommending Rue de Vergennes as a whole was rejected because nearby OSM segments contradict one another, including `parking:both=no`.

## Source register

- Ville de Versailles, “Stationnements et parkings”: https://www.versailles.fr/130/se-deplacer/stationnements-et-parkings.htm — consulted 2026-12-21; confirms 15-minute green-light bays and August exceptions.
- Ville de Versailles, “Tarifs de stationnement”: https://www.versailles.fr/349/se-deplacer/stationnements-et-parkings/tarifs-de-stationnement.htm — consulted 2026-12-21; page titled 2026 while tables are labelled 2025; Europe first hour free 08:00–19:00 daily. Sceaux first hour is listed at 2.20 EUR, diverging from order A 2022/1280 article 3 alinéa 3, which describes a free first hour on that parking; article 12 separately describes charging from the second hour. Sceaux is therefore a paid fallback with an explicit divergence, never a free recommendation.
- Ville de Versailles, payment portal FAQ and “Nouvelle réglementation du stationnement payant.pdf”, order A 2022/1280 effective 2022-07-01: https://paiementenligne.versailles.fr/faq — consulted 2026-12-21; articles 3, 7, 10, 12 and 13 define Sceaux, Chantiers streets, maximum durations and exceptions.
- Underground operator content: excluded from republishing as a precaution; no operator page URL, address, coordinates, opening hours, height or tariff grid is copied into the candidate. The exclusion is a documented editorial decision, not a definitive legal interpretation.
- OpenStreetMap/Nominatim, station node 3497428295 and option geometry — consulted 2026-12-21; ODbL attribution required for derived coordinates. Curated street options use way 673668471 (Noailles, `parking:both=street_side`) and way 22696292 (Limoges, `parking:left=lane`, `parking:right=no`, where left/right follow the OSM way direction). Rue de Vergennes is excluded because nearby ways variously state `parking:both=no` and one-sided lane parking; the page must not generalize one segment to the whole street.
