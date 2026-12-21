# Tasks: Stationnement près de Versailles-Chantiers

**Input**: Design documents from `specs/001-versailles-chantiers/`
**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/ui-contract.md
**Tests**: Requested explicitly; test tasks precede corresponding implementation.

## Phase 1: Setup

- [x] T001 Create static-project metadata, ignore rules, and local server in package.json, .gitignore, and scripts/serve.py
- [x] T002 Add CI and static Pages workflows in .github/workflows/test.yml and .github/workflows/pages.yml
- [x] T003 [P] Record product and visual direction in PRODUCT.md, DESIGN.md, .impeccable/surfaces/accueil.md, and design-system/parking-versailles/

## Phase 2: Foundational

- [x] T004 Add verified holiday fixtures and failing source-data tests in tests/fixtures/holidays.json and tests/test_sources.py
- [x] T005 Add failing rule boundary tests in tests/test_rules.mjs
- [x] T006 Add failing real-browser acceptance tests in tests/test_browser.mjs
- [x] T007 Implement curated records in data/parking-options.json, validating data-model.md fields ParkingOption.id, ParkingOption.name, ParkingOption.category, ParkingOption.address, ParkingOption.location.lat, ParkingOption.location.lon, ParkingOption.distanceMeters, ParkingOption.distanceBasis, ParkingOption.summary, ParkingOption.freeCondition, ParkingOption.paidCondition, ParkingOption.limitations, ParkingOption.availability, ParkingOption.status, ParkingOption.sources, ParkingOption.checkedAt, ParkingOption.route, SourceReference.publisher, SourceReference.title, SourceReference.url, SourceReference.documentDate, SourceReference.checkedAt, SourceReference.licence, and SourceReference.supports
- [x] T008 Implement pure evaluation in assets/rules.js, validating data-model.md fields RuleEvaluation.date, RuleEvaluation.time, RuleEvaluation.period, RuleEvaluation.title, RuleEvaluation.explanation, RuleEvaluation.warnings, and RuleEvaluation.sourceIds

**Checkpoint**: Source and rule tests pass before UI implementation.

## Phase 3: User Story 1 - Comparer les options (P1)

**Independent Test**: Read all options on mobile, inspect conditions/sources, and activate a coordinate-based route link.

- [x] T009 [US1] Build the semantic core option list, conditions, distances, source links, and route links in index.html
- [x] T010 [US1] Generate and verify the list from data/parking-options.json with a no-JS fallback using scripts/build_options.py and tests/test_sources.py
- [x] T011 [US1] Implement the responsive option-list visual system in assets/styles.css and self-hosted font rules in assets/fonts/
- [x] T012 [US1] Run source and browser comparison/route tests and inspect 375 px and 1440 px renders with DOM geometry; direct image inspection remains unavailable (403)

## Phase 4: User Story 2 - Vérifier les règles (P2)

**Independent Test**: Submit weekday, boundary, Sunday, holiday, August, and invalid inputs; verify outcome and recovery.

- [x] T013 [US2] Add labelled date/time controls, error summary, and result region in index.html
- [x] T014 [US2] Implement validation, rule rendering, focus/live announcements, and stale-result clearing in assets/app.js
- [x] T015 [US2] Implement form/result states and reduced-motion behavior in assets/styles.css
- [x] T016 [US2] Run all rule-boundary, keyboard, error-recovery, and browser result tests

## Phase 5: User Story 3 - Consulter les preuves (P3)

**Independent Test**: Read methodology and official links with JavaScript disabled; verify exclusions and attribution.

- [x] T017 [US3] Add sources, methodology, limitations, and no-JS guidance in index.html
- [x] T018 [US3] Add OSM/font attribution and project documentation in README.md, data/parking-options.json, and assets/fonts/
- [x] T019 [US3] Run no-JS, source-link, accessibility, and methodology tests

## Phase 6: Polish and delivery

- [x] T020 Run the complete test suite and Impeccable detector/audit at 375, 768, 1024, and 1440 px; fix verified findings in shipping files
- [ ] T021 Run read-only Spec Kit analysis and convergence; resolve any appended gaps and obtain `Converged`
- [ ] T022 Publish the reviewed branch/PR, merge to main, and verify the Pages workflow, live HTML/CSS/JS/JSON bytes, and real-browser flow

## Dependencies & Execution Order

Setup → Foundational → US1 → US2 → US3 → Polish/delivery. US1 has no dependency on US2/US3; US2 integrates the foundational rule module; US3 can be developed independently after the core HTML exists. Tasks marked [P] touch independent files.

## Parallel Example

T004, T005, and T006 can be authored in parallel because they use different test files. T009 and T013 both edit index.html and therefore must remain sequential.

## Implementation Strategy

MVP is US1: a truthful, sourced comparison with route actions. Add US2 time rules, then US3 evidence/methodology. Do not mark delivery complete until tests, convergence, and live deployment verification all pass.
