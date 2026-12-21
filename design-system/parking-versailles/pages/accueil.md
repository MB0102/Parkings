# Accueil Page Overrides

> **PROJECT:** Parking Versailles  
> **Updated:** 2026-12-21  
> **Page Type:** Comparison and rule verification

> Rules here override `MASTER.md`; `DESIGN.md` and the committed CSS are authoritative for implementation details.

---

## Page-Specific Rules

### Layout

- Maximum content width: 1180 px with fluid side gutters.
- Introduction and date/time panel share the first viewport on wide screens; they stack below 900 px.
- Options form one ordered, ruled list ordered by straight-line distance; no map and no card grid.

### Typography

- Lexend headings and Source Sans 3 body, both self-hosted.
- Preserve clear hierarchy and balanced headings without clipping real French copy.

### Components

- Native `details` expose tariffs, limitations and dated sources; no modal.
- Statuses combine icon shape and explicit text.
- Route links use documented coordinates and identify external navigation in their accessible names.
- Form errors name the field and recovery action; valid results receive focus and live announcement.

## Accessibility and Content Constraints

- Mobile targets are at least 44 × 44 CSS px.
- No availability guarantee, walking-distance implication, or unconditional free claim.
- Conflicting sources remain visible as conflicts rather than being resolved in the driver’s favour without evidence.
- Core options and official links remain readable without JavaScript.

## Verification

- `npm test` covers data invariants, rule boundaries, real-browser flows, keyboard, no-JS, reduced motion, axe scans, mobile targets, and reflow at 375/768/1024/1440 px.
- Browser geometry and contrast measurements supplement screenshots.
- Human visual approval remains open while image-analysis access returns 403.
