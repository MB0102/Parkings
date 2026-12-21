# Feature Specification: Stationnement près de Versailles-Chantiers

**Feature Branch**: `001-versailles-chantiers`

**Created**: 2026-12-21

**Status**: Candidate implementation; local verification and Spec Kit analysis/convergence in progress; deployment verification pending

**Input**: User description: "Créer une page dans le dépôt GitHub Parking pour savoir où se garer gratuitement près de la gare de Versailles-Chantiers, avec Spec Kit, UI/UX, tests et déploiement."

## User Scenarios & Testing

### User Story 1 - Comparer les options proches de la gare (Priority: P1)

A driver opening the page on a phone can compare the curated options, understand what is free, paid or unknown, for how long, and open a route to documented coordinates.

**Why this priority**: This is the user's core request and the minimum useful product.

**Independent Test**: Open the page, review the curated option list at a mobile width, inspect an option, and follow its route link. The user can identify price conditions, every displayed limitation, source, and distance without external research. “Curated” means the explicit, non-exhaustive editorial list `rue-noailles-673668471`, `parking-sceaux`, `rue-limoges-22696292`, and `parking-europe`; each has documented coordinates, at least one dated official source, an explicit reuse decision, noncontradictory location evidence, and material limitations. The list is not an exhaustive inventory, a distance-based completeness rule, an optimal-choice claim, or a live-availability claim. Adding or removing an option requires an intentional editorial review; options are ordered by ascending straight-line distance.

**Acceptance Scenarios**:

1. **Given** the page is opened, **When** the driver reads the recommendations, **Then** each option shows its conditions, an estimated straight-line distance, a last-checked date, and a source link.
2. **Given** an option has only limited free time, **When** it is displayed, **Then** the limited duration and subsequent charge are visible rather than a generic "free" label.
3. **Given** the driver chooses an option, **When** they activate its route action, **Then** a route opens to the documented coordinates in a map service.
4. **Given** availability is unknown, **When** any option is displayed, **Then** the interface does not claim that a space is currently available.

### User Story 2 - Vérifier les règles selon la date et l'heure (Priority: P2)

A driver can enter a date and arrival time to understand when on-street parking in the Chantiers sector is normally charged and which municipal exceptions prevent a simple answer.

**Why this priority**: Many nearby streets are paid only during specific periods; an unconditional "free nearby" answer would mislead drivers.

**Independent Test**: Submit representative non-holiday weekday, Sunday, public-holiday, August, combined-exception, unavailable-calendar, lunch-break, evening, and boundary-time inputs and compare the explanation with the cited municipal rules. Sunday, public-holiday and August exception review takes precedence over the ordinary weekday scenarios; an unavailable calendar never suppresses independently detectable Sunday or August exceptions.

**Acceptance Scenarios**:

1. **Given** a Monday-Saturday date that is not a public holiday and is outside August, **When** arrival is between 09:00-12:30 or 14:00-19:00, **Then** the result says on-street parking is normally paid during the applicable period.
2. **Given** the same non-holiday weekday outside August, **When** arrival is during 12:30-14:00 or outside the charged periods, **Then** the result describes the normal off-charge period without claiming that parking is permitted or free on the selected segment and without overriding local signage. Public-holiday precedence is handled by AC3, never by AC1 or AC2.
3. **Given** a Sunday, public holiday, August date, or a date whose holiday calendar is unavailable, **When** the result is shown, **Then** it explains every independently detectable applicable exception, identifies that listed streets and special zones may remain paid, and never infers a holiday from an unverified calendar.
4. **Given** an invalid or incomplete date/time, **When** submitted, **Then** an accessible error explains how to correct it and the previous valid result is not presented as current.

### User Story 3 - Consulter les preuves et les limites (Priority: P3)

A cautious driver can inspect the evidence, understand source conflicts, and find official pages for current prices, restrictions, and parking rules.

**Why this priority**: Trust depends on transparent sourcing and on not converting incomplete open data into guarantees.

**Independent Test**: From any recommendation, open its source and the methodology; verify that unknowns and exclusions are explained.

**Acceptance Scenarios**:

1. **Given** the sources section is opened, **When** the driver reads it, **Then** official city and OpenStreetMap sources are distinguishable and dated, while excluded operator content is not republished.
2. **Given** source data conflicts with municipal rules, **When** methodology is reviewed, **Then** the conflicting record is excluded or clearly marked unresolved.
3. **Given** JavaScript is unavailable, **When** the page is read, **Then** core recommendations, limitations, and source links remain available.

### Edge Cases

- Exact boundaries at 09:00, 12:30, 14:00, and 19:00 must follow the documented inclusive/exclusive intervals and be covered by tests.
- August and Sunday exceptions must not be generalized to streets listed as exceptions.
- Parking lot opening hours and on-street charging hours must not be conflated.
- Distances are estimates from the station reference point and must not be described as walking time.
- OSM `fee=no` records contradicted by municipal rules and street segments with contradictory parking-access tags must not appear as recommendations.
- Conflicting official sources must be labelled as conflicting; the page must not choose the interpretation that appears most favourable to the driver.
- Missing OSM `fee` tags, stale tariffs, temporary works, and local signs must produce caution rather than invented certainty.
- Invalid form input must be announced and correctable by keyboard and assistive technology.

## Requirements

### Functional Requirements

- **FR-001**: The page MUST present the explicit, non-exhaustive editorial list `rue-noailles-673668471`, `parking-sceaux`, `rue-limoges-22696292`, and `parking-europe`, with conditions, limitations, estimated straight-line distance, source, and last-checked date. Inclusion requires documented coordinates, at least one dated official source, an explicit reuse decision, noncontradictory location evidence, and material limitations; the list is not a distance-based completeness rule and changes require intentional editorial review.
- **FR-002**: The page MUST distinguish limited free parking with dated conditions, conditional time rules, paid fallback, and unresolved or conflicting information.
- **FR-003**: The page MUST provide a route action for each geolocated option using its documented coordinates.
- **FR-004**: The page MUST provide date and time inputs and explain normal Chantiers on-street charging periods with relevant exceptions, including combined exceptions when the holiday calendar is unavailable, and a signage warning.
- **FR-005**: The page MUST validate incomplete or invalid date/time input and announce an actionable error.
- **FR-006**: The page MUST expose a sources and methodology section describing freshness, distance calculation, licensing, and exclusions.
- **FR-007**: Core recommendations and official links MUST remain readable without JavaScript.
- **FR-008**: The interface MUST support keyboard use, visible focus, responsive reflow, reduced motion, and text alternatives for meaningful graphics.
- **FR-009**: The project MUST NOT republish ArcGIS records with unreconciled parking labels or an unspecified reuse licence.
- **FR-010**: The project MUST include automated behavioral and real-browser tests and a repeatable static deployment workflow.

### Key Entities

- **Parking option (`ParkingOption`)**: identity, location, coordinates, straight-line distance, access type, free conditions, paid conditions, limitations, source, verification date, and confidence/status.
- **Rule evaluation (`RuleEvaluation`)**: requested local date/time, applicable normal period, general exception, street-specific exception warning, explanation, and source IDs.
- **Source record (`SourceReference`)**: stable identity, publisher, title, URL, document date or page label, retrieval date, reuse decision, usage permission, and role in a recommendation.
- **Reuse decision (`ReuseDecision`)**: exact reuse scope, licence or documented basis and limits, decision date, responsible actor, and supporting source.
- **Station metadata (`StationMetadata`)**: station identity, coordinates and source, plus the reproducible distance method and metadata review date.
- **Exclusion (`Exclusion`)**: stable identity, reason and supporting URLs for rejected candidates or datasets.

## Success Criteria

### Measurable Outcomes

- **SC-001**: A driver can identify the free duration when applicable, the paid condition otherwise, and every material limitation of each displayed option without opening another page. The first limitation must concern current validity, legality/signage or a source conflict; remaining limitations must cover location/access precision when relevant.
- **SC-002**: 100% of displayed recommendations have a source link, verification date, distance basis, and explicit availability caveat.
- **SC-003**: All specified weekday, weekend, holiday, August, combined-exception, unavailable-calendar, and time-boundary test cases return the documented rule outcome.
- **SC-004**: The primary comparison and route flow works at 375, 768, 1024, and 1440 pixels with no horizontal page overflow.
- **SC-005**: All interactive controls are reachable and operable by keyboard and have accessible names; the layout audit reports no axe-core violations at any impact level for rules tagged `wcag2a`, `wcag2aa`, `wcag21aa` or `wcag22aa` at the four tested widths with details expanded and in the unavailable-calendar result/validation states at 375 px, and browser result/error/deterministic mid-animation/degraded scans report no serious or critical violations for rules tagged `wcag2a`, `wcag2aa` or `wcag21aa`. These bounded scans do not establish exhaustive axe-rule coverage or complete WCAG conformance.
- **SC-006**: Core content and official source links are present with JavaScript disabled.
- **SC-007** (post-deployment acceptance gate G02, excluded from implementation-convergence coverage): The deployed HTML, CSS, JavaScript, JSON data, and self-hosted font endpoints return successful responses and the browser completes the primary flow on the published URL.

## Assumptions

- The first release is scoped to Versailles-Chantiers, not a nationwide parking directory.
- The station reference point is the OpenStreetMap railway station node at 48.7954702, 2.1355157; distances are calculated from that point.
- Official municipal pages take precedence over OSM when rules conflict; excluded operator content is not republished without a sufficiently clear reuse basis.
- The page is informational and does not provide live space availability, reservations, payments, or enforcement decisions.
- French public holidays are generated for the simulated years and checked against the Etalab reference; years without a verified calendar require review. Users remain responsible for checking local signage and temporary restrictions.
- The site will be published from the requested `MB0102/Parkings` repository using GitHub Pages.
