# Data Model

## ParkingOption

| Field | Type | Rules |
|---|---|---|
| `id` | string | Required, unique, stable kebab-case identifier |
| `name` | string | Required, human-readable name |
| `category` | enum | `limited-free`, `time-rule`, `paid-fallback` |
| `address` | string | Required display address or location description |
| `location.lat`, `location.lon` | number | Required; latitude -90..90, longitude -180..180 |
| `distanceMeters` | integer | Required, non-negative; Haversine from station reference |
| `distanceBasis` | string | Required; must identify straight-line estimate and station reference |
| `summary` | string | Required; precise user-facing conditions, not a generic free claim |
| `freeCondition` | string/null | Required for limited-free options; null for paid fallback and time-rule options when no free period is established |
| `paidCondition` | string/null | Paid period/rate or null when not established |
| `limitations` | string array | Required; may be empty only when no limitation is known |
| `availability` | string | Must state that live availability is unknown |
| `status` | enum | `official-confirmed`, `official-dated`, `unresolved-excluded` |
| `sources` | SourceReference array | At least one; every displayed claim must be traceable |
| `checkedAt` | ISO date | Required; date claims were last checked |
| `route` | object | Required provider name and coordinate-based URL |

Only `official-confirmed` and `official-dated` records may be rendered as recommendations. `unresolved-excluded` records are validation fixtures/documentation, not recommendations.

## SourceReference

| Field | Type | Rules |
|---|---|---|
| `publisher` | string | Required organization/publisher |
| `title` | string | Required source title |
| `url` | HTTPS URL | Required and publicly accessible |
| `documentDate` | string/null | Source's own date/version label, if any |
| `checkedAt` | ISO date | Required retrieval/review date |
| `licence` | string | Required reuse/attribution note |
| `supports` | string array | Claims supported by this source |

## RuleEvaluation

| Field | Type | Rules |
|---|---|---|
| `date` | ISO local date | Required, valid calendar date |
| `time` | `HH:MM` | Required, 00:00..23:59 |
| `period` | enum | `paid`, `normally-free`, `exception-review` |
| `title` | string | Required concise outcome |
| `explanation` | string | Required scope and reasoning |
| `warnings` | string array | Required signage, August, Sunday, and special-zone caveats as applicable |
| `sourceIds` | string array | Required traceability to municipal sources |

### Rule boundaries

- Charged intervals are `[09:00,12:30)` and `[14:00,19:00)`.
- `12:30–14:00` is normally free under the general rule.
- Sunday and listed public holidays trigger exception review, not an unconditional free claim.
- August triggers exception review because listed streets remain paid.
- Special zones (including Rue Jacques Boyceau and Allée Pierre de Coubertin) always require consulting their specific rule; the generic evaluator must not label them free.
- The evaluator covers the general Chantiers sector only and never overrides signs or temporary orders.

## Exclusions

The top-level `exclusions` array records rejected candidates and why they are not recommendations. It is documentation, not display data. Entries MUST include an `id` and `reason`; source URLs are optional. Contradictory street-wide candidates and datasets with unresolved licence or contradictory labels belong here rather than in `options`.

## Relationships

A ParkingOption references one or more SourceReferences. A RuleEvaluation references municipal SourceReferences. Option distances derive from the single station reference recorded in data metadata. No user-submitted data is persisted.
