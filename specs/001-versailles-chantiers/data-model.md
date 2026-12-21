# Data Model

## ParkingOption

| Field | Type | Rules |
|---|---|---|
| `id` | string | Required, unique, stable kebab-case identifier |
| `name` | string | Required, human-readable name |
| `category` | enum | `limited-free`, `time-rule`, `paid-fallback` |
| `address` | string | Required display address or location description |
| `location` | object | Required container for `location.lat`, `location.lon`, `location.method` and conditional `location.bounds` |
| `location.lat` | number | Required; latitude -90..90 |
| `location.lon` | number | Required; longitude -180..180 |
| `location.method` | enum | Required; currently `osm-way-bbox-centre` with four recorded bounds |
| `location.bounds` | object, conditional | Required for `osm-way-bbox-centre`; `location.lat`/`lon` are the rounded mean of opposite bounds, not a geometric centroid |
| `location.bounds.south` | number | Required with bounding box; minimum latitude of the OSM way nodes, less than `north` |
| `location.bounds.north` | number | Required with bounding box; maximum latitude of the OSM way nodes, greater than `south` |
| `location.bounds.west` | number | Required with bounding box; minimum longitude of the OSM way nodes, less than `east` |
| `location.bounds.east` | number | Required with bounding box; maximum longitude of the OSM way nodes, greater than `west` |
| `distanceMeters` | integer | Required, non-negative; Haversine from station reference |
| `distanceBasis` | string | Required; must identify the straight-line estimate, station node `3497428295`, and the OSM way bounding-box centre |
| `summary` | string | Required; specific source-bound user-facing conditions, not a generic free claim |
| `freeCondition` | string/null | Required for limited-free options; may document an established free period for time-rule options; null for paid fallback or when no free condition is established |
| `paidCondition` | string/null | Paid period/rate or null when not established |
| `limitations` | string array | Required; every material limitation is displayed; the first concerns current validity, legality/signage or a source conflict, followed by location/access precision when relevant |
| `badge` | string | Required non-empty category/condition label; paid fallbacks must not be labelled free |
| `accessType` | string | Required parking type and, where relevant, zone/segment scope |
| `availability` | string | Must state that live availability is unknown |
| `status` | enum | `official-confirmed` for currently confirmed official conditions, or `official-dated` for dated/undated official evidence requiring confirmation |
| `sources` | SourceReference array | At least one; every displayed claim must be traceable |
| `checkedAt` | ISO date | Required; date claims were last checked |
| `route` | object | Required container for `route.provider` and `route.url` |
| `route.provider` | string | Required provider name |
| `route.url` | HTTPS URL | Required coordinate-based route URL |

Only the four explicitly reviewed option IDs `rue-noailles-673668471`, `parking-sceaux`, `rue-limoges-22696292`, and `parking-europe`, with status `official-confirmed` or `official-dated`, may be rendered as recommendations. This is a non-exhaustive editorial list, not a distance-based completeness rule or complete inventory. Adding or removing an option requires intentional editorial review. Rejected candidates belong in `Exclusion` records, not in `options`.

## SourceReference

| Field | Type | Rules |
|---|---|---|
| `id` | string | Required, stable kebab-case identifier; unique per option and resolvable by `RuleEvaluation.sourceIds` when shared |
| `reuseDecisionId` | string | Required reference to a `ReuseDecision.id` documenting the exact reuse scope and basis |
| `publisher` | string | Required organization/publisher |
| `title` | string | Required source title |
| `url` | HTTPS URL | Required and publicly accessible |
| `documentDate` | string/null | Source's own date/version label, if any |
| `checkedAt` | ISO date | Required retrieval/review date |
| `licence` | string | Required reuse/attribution note |
| `supports` | string array | Claims supported by this source |

## ReuseDecision

| Field | Type | Rules |
|---|---|---|
| `id` | string | Required, unique, stable kebab-case identifier |
| `scope` | string | Required; exact copied or reformulated content covered by the decision |
| `basis` | string | Required; licence or documented editorial/legal basis and its limits; never imply external legal validation |
| `decidedAt` | ISO date | Required decision date |
| `decidedBy` | string | Required responsible editorial actor |
| `source` | HTTPS URL/null | Supporting public reference or null when no source is republished |

## StationMetadata

| Field | Type | Rules |
|---|---|---|
| `station` | object | Required container for `station.name`, `station.lat`, `station.lon` and `station.source` |
| `station.name` | string | Required station display name |
| `station.lat` | number | Required latitude of the station reference, -90..90 |
| `station.lon` | number | Required longitude of the station reference, -180..180 |
| `station.source` | string | Required stable station identifier and source; currently OSM node `3497428295` |
| `distanceMethod` | string | Required reproducible Haversine method, including radius `6371008.8 m`, metre rounding and OSM bounding-box-centre semantics |
| `checkedAt` | ISO date | Required metadata review date |

Top-level metadata, not a displayed option. Tests recalculate every option distance from these values.

## RuleEvaluation

| Field | Type | Rules |
|---|---|---|
| `date` | ISO local date | Required, valid calendar date |
| `time` | `HH:MM` | Required, 00:00..23:59 |
| `period` | enum | `paid`, `off-charge`, `exception-review`; `off-charge` concerns only the municipal charge, not permission or gratuity |
| `title` | string | Required non-empty outcome |
| `explanation` | string | Required scope and reasoning |
| `warnings` | string array | Required signage, August, Sunday, and special-zone caveats as applicable |
| `sourceIds` | string array | Required traceability; every ID resolves to a `SourceReference.id` and the UI renders every referenced link |

### Rule boundaries

- Charged intervals are `[09:00,12:30)` and `[14:00,19:00)`.
- `12:30–14:00` and other times outside the charged intervals are normally outside the municipal charge under the general rule; this does not prove that parking is permitted or free on a specific segment.
- Sunday and listed public holidays trigger exception review, not an unconditional free claim.
- August triggers exception review because listed streets remain paid.
- Special regimes outside the evaluator's stated scope always require consulting their own rule; the generic evaluator must not label them free.
- The evaluator covers only the general on-street charging periods of the Chantiers sector. It does not apply to off-street parking such as Sceaux or Europe, to a specifically selected street segment, or to other sectors. It does not establish permission to park on a segment, and never overrides signs or temporary orders. Any explicit non-default area must return exception review.
- When the holiday calendar is unavailable, the evaluator still reports independently detectable Sunday and August exceptions and never infers a holiday from an unverified year. The UI keeps rule submission available, presents `exception-review` and its signage/special-zone warnings, and labels the loading failure as a persistent non-validation warning rather than suppressing the result.

## Exclusion

| Field | Type | Rules |
|---|---|---|
| `id` | string | Required, unique, stable kebab-case identifier |
| `reason` | string | Required explanation of the conflict, licence restriction, or other exclusion |
| `sources` | string array | Optional source URLs supporting the exclusion |

The top-level `exclusions` array contains `Exclusion` records. It records rejected candidates and why they are not recommendations. It is documentation, not display data. Contradictory street-wide candidates and datasets with unresolved licence or unreconciled labels belong here rather than in `options`.

## Relationships

A ParkingOption references one or more SourceReferences through embedded records. A RuleEvaluation references municipal SourceReferences by their stable `id`; shared official documents may reuse the same ID across options, but IDs must not repeat within one option. Every SourceReference references a ReuseDecision by `reuseDecisionId`. Option distances derive from StationMetadata. No user-submitted data is persisted.
