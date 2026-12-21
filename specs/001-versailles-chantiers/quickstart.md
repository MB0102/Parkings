# Quickstart Validation Guide

## Prerequisites

- Python 3.11+ minimum; local validation uses Python 3.14.9 and CI uses Python 3.12.
- Node.js 22.12.0+ minimum; local tests use Node.js 22.22.3 and CI uses the Node.js 22 release line.
- Playwright with Chromium for browser tests (development dependency only).

## Run locally

```bash
python3 scripts/serve.py --port 8931
```

Open `http://127.0.0.1:8931/`.

## Automated checks

```bash
npm ci
npx playwright install chromium
npm test
```

To regenerate the static option list after an intentional JSON change:

```bash
npm run build
npm test
```

Expected outcomes:

- Source validation confirms unique IDs, valid coordinates, source links, dates, distance calculations and bounding-box centres, paid-fallback safeguards, exclusion of contradictory records, exact HTML/JSON consistency, and the plan's initial payload below 500 KiB (fonts excluded).
- Rule tests cover 09:00, 12:29, 12:30, 13:59, 14:00, 18:59, 19:00, weekdays, Sunday, public holidays, August, combined exceptions with an unavailable calendar, and invalid input.
- Browser tests complete option comparison, source/route links, valid and invalid form submissions, keyboard operation, linked error recovery, no-JS reading, 44 px mobile targets, and 375/768/1024/1440 px reflow. A deterministic mid-animation scan verifies that the result transition never fades text opacity. An intercepted HTTP 503 for `data/holidays.json` verifies that submission remains available, returns `exception-review`, preserves Sunday/August and signage/special-zone warnings, keeps the non-validation warning distinct from input errors, and clears stale results.
- The layout audit runs axe-core at every impact level for rules tagged `wcag2a`, `wcag2aa`, `wcag21aa` or `wcag22aa` after expanding details at 375, 768, 1024 and 1440 px and reports no violations for those four scans. It also scans the unavailable-calendar result and validation states at 375 px with the same tags and no impact filter. Browser acceptance separately scans result, error, deterministic mid-animation result, unavailable-calendar mid-animation result and unavailable-calendar result/validation states for serious or critical violations among rules tagged `wcag2a`, `wcag2aa` or `wcag21aa`. None of these bounded scans establishes exhaustive axe-rule coverage or complete WCAG conformance.
- Browser screenshots and `layout-audit.json` are written to the ignored `test-results/` directory. This is intentional generated output, not reviewed source; final freeze manifests cover every tracked and unignored file, while fresh logs/audits are copied outside the repository with their hashes and exit codes.

## Optional external design detector

Impeccable is not a project dependency and is not run by `npm test` or CI. For an external advisory scan, pin the version and preserve its parsed JSON, command and version in the review provenance:

```bash
IMPECCABLE_CHROMIUM_FLAGS='--no-sandbox' npx --yes impeccable@4.13.16 detect --json .
```

The scan covers the project directory and can include generated artifacts; findings must be attributed to their actual files. A `[]` result or exit 0 does not establish direct visual approval.

## Spec Kit gates

```bash
python3 .specify/scripts/python/check_prerequisites.py --json --require-spec --require-tasks --include-tasks
```

Review `spec.md`, `plan.md`, `tasks.md`, and checklist status before implementation. Finish with a Spec Kit convergence assessment; do not claim feature completion without a `Converged` result.

## Deployment acceptance

After merge to `main`:

1. Confirm the Pages workflow for the exact head SHA concludes successfully.
2. Request the live HTML, CSS, JS, JSON, and self-hosted WOFF2/font-licence URLs with a cache-buster and verify successful responses and expected markers.
3. Open the live URL in a fresh browser session, submit valid and invalid rule inputs, and activate a route link.
4. Verify the published commit/content readback matches the reviewed artifact.
