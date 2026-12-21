# Feature Specification: Stationnement près de Versailles-Chantiers

**Feature Branch**: `001-versailles-chantiers`

**Created**: 2026-12-21

**Status**: Implementation and verification in progress

**Input**: User description: "Créer une page dans le dépôt GitHub Parking pour savoir où se garer gratuitement près de la gare de Versailles-Chantiers, avec Spec Kit, UI/UX, tests et déploiement."

## User Scenarios & Testing

### User Story 1 - Comparer les options proches de la gare (Priority: P1)

A driver opening the page on a phone can compare nearby options, understand what is free, paid or unknown, for how long, and open a route to a suitable location.

**Why this priority**: This is the user's core request and the minimum useful product.

**Independent Test**: Open the page, review the option list at a mobile width, select an option, and follow its route link. The user can identify price conditions, limitations, source, and distance without external research.

**Acceptance Scenarios**:

1. **Given** the page is opened, **When** the driver reads the recommendations, **Then** each option shows its conditions, an estimated straight-line distance, a last-checked date, and a source link.
2. **Given** an option has only limited free time, **When** it is displayed, **Then** the limited duration and subsequent charge are visible rather than a generic "free" label.
3. **Given** the driver chooses an option, **When** they activate its route action, **Then** a route opens to the documented coordinates in a map service.
4. **Given** availability is unknown, **When** any option is displayed, **Then** the interface does not claim that a space is currently available.

### User Story 2 - Vérifier les règles selon la date et l'heure (Priority: P2)

A driver can enter a date and arrival time to understand when on-street parking in the Chantiers sector is normally charged and which municipal exceptions prevent a simple answer.

**Why this priority**: Many nearby streets are paid only during specific periods; an unconditional "free nearby" answer would mislead drivers.

**Independent Test**: Submit representative weekday, Sunday, holiday, August, lunch-break, evening, and boundary-time inputs and compare the explanation with the cited municipal rules.

**Acceptance Scenarios**:

1. **Given** a Monday-Saturday date outside August, **When** arrival is between 09:00-12:30 or 14:00-19:00, **Then** the result says on-street parking is normally paid during the applicable period.
2. **Given** the same date, **When** arrival is during 12:30-14:00 or outside the charged periods, **Then** the result describes the normal free period without overriding local signage.
3. **Given** a Sunday, public holiday, or August date, **When** the result is shown, **Then** it explains the general exception and identifies that listed streets and special zones may remain paid.
4. **Given** an invalid or incomplete date/time, **When** submitted, **Then** an accessible error explains how to correct it and the previous valid result is not presented as current.

### User Story 3 - Consulter les preuves et les limites (Priority: P3)

A cautious driver can inspect the evidence, understand source conflicts, and find official pages for current prices, restrictions, and parking rules.

**Why this priority**: Trust depends on transparent sourcing and on not converting incomplete open data into guarantees.

**Independent Test**: From any recommendation, open its source and the methodology; verify that unknowns and exclusions are explained.

**Acceptance Scenarios**:

1. **Given** the sources section is opened, **When** the driver reads it, **Then** official city, operator, and OpenStreetMap sources are distinguishable and dated.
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

- **FR-001**: The page MUST present nearby parking options around Versailles-Chantiers with conditions, limitations, estimated straight-line distance, source, and last-checked date.
- **FR-002**: The page MUST distinguish confirmed limited free parking, conditional time rules, paid fallback, and unresolved or conflicting information.
- **FR-003**: The page MUST provide a route action for each geolocated option using its documented coordinates.
- **FR-004**: The page MUST provide date and time inputs and explain normal Chantiers on-street charging periods with relevant exceptions and a signage warning.
- **FR-005**: The page MUST validate incomplete or invalid date/time input and announce an actionable error.
- **FR-006**: The page MUST expose a sources and methodology section describing freshness, distance calculation, licensing, and exclusions.
- **FR-007**: Core recommendations and official links MUST remain readable without JavaScript.
- **FR-008**: The interface MUST support keyboard use, visible focus, responsive reflow, reduced motion, and text alternatives for meaningful graphics.
- **FR-009**: The project MUST NOT republish ArcGIS records with contradictory parking labels or an unspecified reuse licence.
- **FR-010**: The project MUST include automated behavioral and real-browser tests and a repeatable static deployment workflow.

### Key Entities

- **Parking option**: identity, location, coordinates, straight-line distance, access type, free conditions, paid conditions, limitations, source, verification date, and confidence/status.
- **Rule evaluation**: requested local date/time, applicable normal period, general exception, street-specific exception warning, explanation, and source.
- **Source record**: publisher, title, URL, document date or page label, retrieval date, usage permission, and role in a recommendation.

## Success Criteria

### Measurable Outcomes

- **SC-001**: A driver can identify the free duration and main limitation of every displayed option without opening another page.
- **SC-002**: 100% of displayed recommendations have a source link, verification date, distance basis, and explicit availability caveat.
- **SC-003**: All specified weekday, weekend, holiday, August, and time-boundary test cases return the documented rule outcome.
- **SC-004**: The primary comparison and route flow works at 375, 768, 1024, and 1440 pixels with no horizontal page overflow.
- **SC-005**: All interactive controls are reachable and operable by keyboard and have accessible names; automated accessibility scanning reports no serious or critical violations.
- **SC-006**: Core content and official source links are present with JavaScript disabled.
- **SC-007**: The deployed HTML, CSS, JavaScript, and data endpoints return successful responses and the browser completes the primary flow on the published URL.

## Assumptions

- The first release is scoped to Versailles-Chantiers, not a nationwide parking directory.
- The station reference point is the OpenStreetMap railway station node at 48.7954702, 2.1355157; distances are calculated from that point.
- Official municipal and operator pages take precedence over OSM when rules conflict.
- The page is informational and does not provide live space availability, reservations, payments, or enforcement decisions.
- French public holidays are supplied as an explicit editable list for the simulated year; users remain responsible for checking local signage and temporary restrictions.
- The site will be published from the requested `MB0102/Parkings` repository using GitHub Pages.
