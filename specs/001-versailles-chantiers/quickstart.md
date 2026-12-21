# Quickstart Validation Guide

## Prerequisites

- Python 3.11+ for source validation and the local static server.
- Node.js 22+ for JavaScript unit tests.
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

- Source validation confirms unique IDs, valid coordinates, source links, dates, distance calculations, paid-fallback safeguards, exclusion of contradictory records, and exact HTML/JSON consistency.
- Rule tests cover 09:00, 12:29, 12:30, 13:59, 14:00, 18:59, 19:00, weekdays, Sunday, public holidays, August, and invalid input.
- Browser tests complete option comparison, source/route links, valid and invalid form submissions, keyboard operation, no-JS reading, 44 px mobile targets, and 375/768/1024/1440 px reflow.
- axe-core reports no serious or critical accessibility violations on the tested default and result states.

## Spec Kit gates

```bash
python3 .specify/scripts/python/check_prerequisites.py --json --require-spec --require-tasks --include-tasks
```

Review `spec.md`, `plan.md`, `tasks.md`, and checklist status before implementation. Finish with a Spec Kit convergence assessment; do not claim feature completion without a `Converged` result.

## Deployment acceptance

After merge to `main`:

1. Confirm the Pages workflow for the exact head SHA concludes successfully.
2. Request the live HTML, CSS, JS, and JSON URLs with a cache-buster and verify successful responses and expected markers.
3. Open the live URL in a fresh browser session, submit valid and invalid rule inputs, and activate a route link.
4. Verify the published commit/content readback matches the reviewed artifact.
