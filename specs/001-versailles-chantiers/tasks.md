# Tasks: Stationnement près de Versailles-Chantiers

**Input**: Design documents from `specs/001-versailles-chantiers/`
**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/ui-contract.md
**Tests**: Requested explicitly. T001–T021 record implemented scope; their checkboxes are not evidence that every test was observed red before implementation. Current verification evidence is recorded separately below.

## Phase 1: Setup

- [x] T001 Create static-project metadata, ignore rules, and local server in package.json, .gitignore, and scripts/serve.py
- [x] T002 Add CI and static Pages workflows in .github/workflows/test.yml and .github/workflows/pages.yml
- [x] T003 [P] Record product and visual direction in PRODUCT.md, DESIGN.md, .impeccable/surfaces/accueil.md, and design-system/parking-versailles/

## Phase 2: Foundational

- [x] T004 [P] Add verified holiday fixtures and source-data tests in tests/fixtures/holidays.json and tests/test_sources.py, including the plan's initial HTML/CSS/JS/data size budget
- [x] T005 [P] Add rule boundary tests in tests/test_rules.mjs, including off-charge intervals, exceptions, and combined Sunday/August cases with an unavailable calendar
- [x] T006 [P] Add real-browser acceptance tests in tests/test_browser.mjs, including keyboard error recovery
- [x] T007 Implement curated records in data/parking-options.json, validating data-model.md fields ParkingOption.id, ParkingOption.name, ParkingOption.category, ParkingOption.address, ParkingOption.location, ParkingOption.location.lat, ParkingOption.location.lon, ParkingOption.location.method, ParkingOption.location.bounds, ParkingOption.location.bounds.south, ParkingOption.location.bounds.north, ParkingOption.location.bounds.west, ParkingOption.location.bounds.east, ParkingOption.distanceMeters, ParkingOption.distanceBasis, ParkingOption.summary, ParkingOption.freeCondition, ParkingOption.paidCondition, ParkingOption.limitations, ParkingOption.badge, ParkingOption.accessType, ParkingOption.availability, ParkingOption.status, ParkingOption.sources, ParkingOption.checkedAt, ParkingOption.route, ParkingOption.route.provider, ParkingOption.route.url, SourceReference.id, SourceReference.reuseDecisionId, SourceReference.publisher, SourceReference.title, SourceReference.url, SourceReference.documentDate, SourceReference.checkedAt, SourceReference.licence, SourceReference.supports, ReuseDecision.id, ReuseDecision.scope, ReuseDecision.basis, ReuseDecision.decidedAt, ReuseDecision.decidedBy, ReuseDecision.source, StationMetadata.station, StationMetadata.station.name, StationMetadata.station.lat, StationMetadata.station.lon, StationMetadata.station.source, StationMetadata.distanceMethod, StationMetadata.checkedAt, Exclusion.id, Exclusion.reason, and Exclusion.sources
- [x] T008 Implement pure evaluation in assets/rules.js, validating data-model.md fields RuleEvaluation.date, RuleEvaluation.time, RuleEvaluation.period, RuleEvaluation.title, RuleEvaluation.explanation, RuleEvaluation.warnings, and RuleEvaluation.sourceIds

**Checkpoint**: Source and rule tests pass before UI implementation.

## Phase 3: User Story 1 - Comparer les options (P1)

**Independent Test**: Read all options on mobile, inspect conditions/sources, and activate a coordinate-based route link.

- [x] T009 [US1] Build the semantic core option list, conditions, distances, source links, and route links in index.html
- [x] T010 [US1] Generate and verify the list from data/parking-options.json with a no-JS fallback using scripts/build_options.py and tests/test_sources.py
- [x] T011 [US1] Implement the responsive option-list visual system in assets/styles.css and self-hosted font rules in assets/fonts/
- [ ] T012 [US1] Run source and browser comparison/route tests and inspect 375 px and 1440 px renders. DOM geometry is implemented; direct image inspection remains blocked and this task is not complete.

## Phase 4: User Story 2 - Vérifier les règles (P2)

**Independent Test**: Submit weekday, boundary, Sunday, holiday, August, and invalid inputs; verify outcome and recovery.

- [x] T013 [US2] Add labelled date/time controls, error summary, and result region in index.html
- [x] T014 [US2] Implement validation, linked error-summary recovery, field associations, focus/live announcements, and stale-result clearing in assets/app.js
- [x] T015 [US2] Implement form/result states and reduced-motion behavior in assets/styles.css
- [x] T016 [US2] Run all rule-boundary, combined-exception, unavailable-calendar, keyboard, error-recovery, and browser result tests

## Phase 5: User Story 3 - Consulter les preuves (P3)

**Independent Test**: Read methodology and official links with JavaScript disabled; verify exclusions and attribution.

- [x] T017 [US3] Add sources, methodology, limitations, and no-JS guidance in index.html
- [x] T018 [US3] Add OSM/font attribution and project documentation in README.md, data/parking-options.json, and assets/fonts/
- [x] T019 [US3] Run no-JS, source-link, accessibility, and methodology tests

## Phase 6: Polish and delivery

- [ ] T020 Run the complete test suite and the optional external command `IMPECCABLE_CHROMIUM_FLAGS='--no-sandbox' npx --yes impeccable@4.13.16 detect --json .`, recording its parsed JSON and version outside the repository; enforce the plan's 500 KiB initial HTML/CSS/JS/data budget in tests/test_sources.py. Automated layout checks cover 375, 768, 1024 and 1440 px; direct visual inspection of all rendered states remains required and incomplete.

## Delivery Gates (outside implementation task scope)

- **G01 — pending**: Run Spec Kit analysis and convergence; resolve any appended implementation gaps and obtain `Converged` without changing tasks.md during the converged run.
- **G02 — pending**: Publish the reviewed branch/PR, merge to main, and verify the Pages workflow, live HTML/CSS/JS/JSON/font bytes, and real-browser flow. SC-007 is this post-deployment acceptance gate, not an implementation completion claim.

## Verification Evidence

Reviewed on 2026-12-21 against the local candidate:

- `npm test` exits 0 on the current remediation tree: 16 source tests, 13 rule tests, 127 browser acceptance checks, 12 computed-name/keyboard accessibility checks (139 `PASS` lines across browser and accessibility suites), and layout/state audit with `failures: []` and `axe: []` at all four widths. This run does not establish direct visual approval or Spec Kit convergence.
- Layout audit covers 375, 768, 1024 and 1440 px with details expanded, geometry, contrast samples, 44 px targets, clipped text, external runtime resources and axe-core scans at every impact level for rules tagged `wcag2a`, `wcag2aa`, `wcag21aa` or `wcag22aa`. It additionally scans the unavailable-calendar result and validation states at 375 px with the same tags and no impact filter. Browser acceptance separately scans result, error, deterministic mid-animation result, unavailable-calendar mid-animation result and unavailable-calendar result/validation states only for serious/critical impacts among rules tagged `wcag2a`, `wcag2aa` or `wcag21aa`. These bounded scans do not establish exhaustive axe-rule coverage or complete WCAG conformance.
- Chromium accessibility checks cover computed accessible names in default, details, result, error, unavailable-calendar result, unavailable-calendar validation and no-JS states; full Tab traversal; native date/time keyboard operation; Enter/Space disclosure toggles; and dynamic reduced-motion changes.
- The optional external detector `IMPECCABLE_CHROMIUM_FLAGS='--no-sandbox' npx --yes impeccable@4.13.16 detect --json .` exits 0 with parsed `[]`; it is not a project dependency, part of `npm test`, or a substitute for visual review. Its version, command, parsed JSON and log hash are recorded in external provenance.
- Initial HTML/CSS/JS/JSON payload is below 500 KiB excluding optional fonts.
- Direct image inspection failed with HTTP 403 in the development environment; DOM, geometry, contrast and axe results are not visual approval.
- Delivery gates G01/G02 remain pending until their actual convergence and deployment gates pass; they are excluded from the T001–T021 implementation denominator.
- Machine-readable provenance for this run (UTC timestamp, exit codes, tool versions, candidate manifest SHA-256, and log hashes) is stored outside the repository alongside that freeze's `provenance.json` and `hashes.json`; the exact external path is recorded in the review report. It does not close the reuse or visual-review gates.
- `test-results/` is an intentional ignored generated-output directory, not part of the reviewed candidate. Stale payloads, remote snapshots, old captures, and Python caches are excluded and removed before the final run; fresh logs and the layout audit are copied alongside the external freeze manifest.

## Dependencies & Execution Order

Setup → Foundational → US1 → US2 → US3 → Polish/delivery. US1 has no dependency on US2/US3; US2 integrates the foundational rule module; US3 can be developed independently after the core HTML exists. Tasks marked [P] touch independent files.

## Parallel Example

T004, T005, and T006 can be authored in parallel because they use different test files. T009 and T013 both edit index.html and therefore must remain sequential.

## Implementation Strategy

MVP is US1: a truthful, sourced comparison with route actions. Add US2 time rules, then US3 evidence/methodology. Do not mark delivery complete until tests, convergence, and live deployment verification all pass.

## Phase 7: Convergence

- [x] T021 Allow rule submission when the holiday calendar is unavailable so the UI displays the evaluator’s exception-review result, including independently detectable Sunday/August exceptions and signage/special-zone warnings, per FR-004, US2/AC3, SC-003, and data-model.md Rule boundaries (partial). Implemented in assets/app.js with persistent non-validation warning, keyboard/focus behavior and stale-result clearing; regression coverage is in tests/test_browser.mjs, tests/test_accessibility.mjs and tests/audit_layout.mjs. The new tests were observed failing against the disabled-submit behavior before the fix and pass after it.
