# Implementation Plan: Stationnement près de Versailles-Chantiers

**Branch**: `001-versailles-chantiers` | **Date**: 2026-12-21 | **Spec**: [spec.md](./spec.md)

## Summary

Build a static, mobile-first parking guide for Versailles-Chantiers. It combines a small, dated set of traceable options with an explainable on-street rule evaluator. OpenStreetMap is used for explicit location and parking-access tags only where they do not conflict with municipal rules; ambiguous ArcGIS data and contradictory street segments are not recommended. The site is deployable to GitHub Pages without a runtime backend.

## Technical Context

**Language/Version**: HTML5, CSS3, ES2022 JavaScript; Python 3.14.9 local / 3.12 CI, with Python 3.11+ minimum for validation utilities; Node.js 22.22.3 local / 22 CI, with Node.js 22.12.0 minimum declared in `package.json`.
**Primary Dependencies**: No runtime libraries. Development-only Playwright and axe-core for browser/accessibility tests. Impeccable is an optional external design detector, not a project dependency or part of `npm test`/CI.
**Storage**: Versioned JSON source data and HTML content; no database or user data collection.
**Testing**: Python `unittest` for source/rule fixtures; Node `node:test` for JavaScript rules; Playwright for real-browser flows and axe-core for accessibility scanning. An optional external detector is run separately as `IMPECCABLE_CHROMIUM_FLAGS='--no-sandbox' npx --yes impeccable@4.13.16 detect --json .`; its parsed JSON and version are recorded in external provenance, and its result does not replace visual review.
**Target Platform**: Modern evergreen desktop and mobile browsers; static GitHub Pages hosting.
**Project Type**: Single static web application
**Performance Goals**: Initial HTML/CSS/JS/data below 500 KiB (512000 bytes) excluding optional fonts; no framework startup; core content server-rendered in HTML.
**Constraints**: Works without JavaScript for core content; no third-party runtime requests; no horizontal overflow at 375/768/1024/1440 px; visible keyboard focus and reduced-motion support.
**Scale/Scope**: One page, the four explicitly reviewed curated options, one rule evaluator, sources/methodology, conflict disclosures, and static deployment.

## Constitution Check

- **Truth before convenience**: PENDING REMEDIATION REVIEW — every retained option has dated sources and a `reuseDecisions` record; conflicting and unclear records are disclosed or excluded. The recorded municipal/tariff reuse bases are editorial decisions, not external legal validation, and require independent review before this gate can pass.
- **Actionable, honest answers**: PASS — route links, explicit limitations, source links, and scoped time-rule explanations are planned.
- **Test-first behavior**: PASS — rule/data tests and browser acceptance tests are tasks before corresponding implementation.
- **Simplicity and maintainability**: PASS — static files, native browser APIs, small data/rule modules, no backend.
- **Inclusive access and resilient delivery**: PARTIAL — no-JS content, semantic controls, responsive layouts, keyboard/reduced-motion tests, and live-byte/browser verification at post-deployment gate G02 are planned or measured. Direct visual inspection of rendered states remains incomplete; G02 is excluded from implementation-convergence coverage.

No complexity exception is requested. Constitution gates for reuse review and direct visual inspection remain open; they are not converted to PASS by green automated tests.

## Project Structure

### Documentation (this feature)

```text
specs/001-versailles-chantiers/
├── spec.md
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/
│   └── ui-contract.md
├── checklists/
│   └── requirements.md
└── tasks.md
```

### Source Code (repository root)

```text
├── index.html                 # Semantic core content and application mount points
├── assets/
│   ├── styles.css             # Responsive visual system
│   ├── app.js                 # UI integration and progressive enhancement
│   ├── rules.js               # Pure date/time evaluation, also testable in Node
│   └── fonts/                 # Self-hosted font files and licence
├── data/
│   ├── parking-options.json   # Curated, sourced option records
│   └── holidays.json          # Generated 2026–2027 holiday fixtures checked against Etalab
├── tests/
│   ├── test_rules.mjs         # Node unit/boundary tests
│   ├── test_browser.mjs       # Playwright user-flow/responsive tests
│   ├── test_accessibility.mjs # Chromium AX names, full keyboard traversal and dynamic motion
│   ├── audit_layout.mjs       # Geometry, contrast, axe and form-state audit
│   ├── test_sources.py        # Source-data invariants and distances
│   └── fixtures/              # Explicit holiday and rule fixtures
├── scripts/
│   ├── build_holidays.py      # Generate and verify holiday fixtures against the Etalab reference
│   ├── build_options.py       # Generate and verify static options from sourced JSON
│   └── serve.py               # Local static server for tests/preview
├── .github/workflows/
│   ├── test.yml               # CI on pull requests and main
│   └── pages.yml              # Static Pages deployment
├── design-system/parking-versailles/
├── specs/001-versailles-chantiers/
├── .specify/
├── README.md
├── PRODUCT.md
├── DESIGN.md
└── .gitignore
```

**Structure Decision**: A single static project keeps the requested page easy to inspect, test, and host. Pure rules are separated from DOM integration so boundary behavior can be tested without a browser.

## Phase 0: Research Decisions

See [research.md](./research.md). Resolved decisions: static native web stack; official-source precedence; explicit holiday fixtures generated by `scripts/build_holidays.py` and checked against the Etalab reference; straight-line distance formula; self-hosted fonts; Playwright/axe development tooling; GitHub Pages Actions deployment.

## Phase 1: Data and Interface Contracts

- [data-model.md](./data-model.md) defines option, source, reuse-decision, station-metadata, rule-evaluation, and exclusion records and validation invariants.
- [contracts/ui-contract.md](./contracts/ui-contract.md) defines accessible names, form behavior, result states, route links, and no-JS behavior.
- [quickstart.md](./quickstart.md) defines local run, test, and acceptance commands.

Post-design constitution re-check: PARTIAL. No external runtime data dependency is introduced. Reuse decisions are recorded, but independent review and direct visual inspection remain open.

## Implementation Sequence

1. Add failing source/rule/browser tests and fixtures.
2. Implement curated data and pure rule evaluation; run unit tests.
3. Build semantic HTML, responsive visual system, and progressive enhancement.
4. Run real-browser, keyboard, no-JS, responsive, and accessibility checks; inspect captures and fix findings.
5. Run Spec Kit analysis and implementation convergence; then publish through a reviewed branch/PR, merge, and verify workflow plus live bytes and browser flow as post-deployment gate G02.

## Complexity Tracking

No violations or additional complexity requiring justification.
