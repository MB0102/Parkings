# UI Contract

## Primary comparison

- One `h1` names the page and location; section headings descend without skipped levels.
- Each option has an accessible heading, category text (not color alone), conditions, limitations, estimated straight-line distance, last-checked date, source link, and route link.
- Route links have accessible names containing the destination and open a coordinate-based external map URL.
- No option claims live availability.

## Rule form

- Controls: labelled local `date` input, labelled `time` input, and a submit button named “Vérifier les règles”.
- Invalid/incomplete submission: focus moves to an error summary with `role="alert"` or an `aria-live="assertive"` region; error text names the missing/invalid field and recovery action, and each field error links to its invalid control. The summary has an accessible name; concise inline errors remain visible and programmatically associated with their inputs through `aria-describedby`.
- Valid submission: result region receives focus or is announced through `aria-live="polite"`; it displays period, explanation, warnings, and municipal source links. The `off-charge` result concerns charging only and must not claim segment permission or gratuity.
- If the holiday calendar cannot load, submission remains available and returns `exception-review`; independently detectable Sunday/August exceptions and signage/special-zone warnings remain visible. A persistent warning distinct from validation errors identifies the unverified calendar. Changing inputs clears stale results without erasing that warning; a subsequent invalid submission presents its corrective error and focus normally.
- Changing inputs after a result marks the previous result stale or clears it; it must not remain presented as the result for new input.
- Without JavaScript, the form is hidden or disabled with an explanation; core recommendations and official rule links remain visible.

## Keyboard and visual states

- All actions are native links/buttons/inputs where possible; focus is visible with at least a 2 px outline and sufficient contrast.
- Interactive target size is at least 44 × 44 CSS pixels on coarse-pointer/mobile layouts.
- Meaningful status is conveyed by text and icon shape, not color alone.
- Motion is limited to one subtle result-transition treatment without opacity fading, so text contrast remains constant throughout the transition, and disabled under `prefers-reduced-motion: reduce`. A deterministic mid-animation axe scan covers the result state.
- Layouts reflow at 375, 768, 1024, and 1440 px with `document.documentElement.scrollWidth <= window.innerWidth`.

## Sources and methodology

- Official city sources and OSM are visually and textually distinguishable; excluded operator content is identified generically without republishing its URL or data.
- Methodology states distance formula/reference, retrieval dates, source precedence, licence constraints, and excluded contradictory records.
- External links identify when they leave the site; no external runtime request is required to read core content.
