# Design System Master File

> This file is the concise, implementation-aligned design reference. `DESIGN.md` is the authoritative narrative; `pages/accueil.md` records page-specific constraints. Generated catalog suggestions that conflict with the committed municipal-wayfinding direction are not used.

---

**Project:** Parking Versailles  
**Updated:** 2026-12-21  
**Category:** Parking Finder  
**Mode:** Operate/Read

---

## Global Rules

### Color Palette

| Role | Hex | CSS Variable |
|------|-----|--------------|
| Ink | `#14213D` | `--ink` |
| Body | `#243147` | `--body` |
| Muted | `#4B5563` | `--muted` |
| Surface | `#F3F5F7` | `--surface` |
| Raised | `#FFFFFF` | `--raised` |
| Border | `#D6DDE3` | `--border` |
| Limited free | `#0F5C4D` on `#E7F3EE` | `--free` / `--free-bg` |
| Conditional review | `#8A3B12` on `#FFF4E8` | `--review` / `--review-bg` |
| Information/action | `#175CD3` on `#EAF1FF` | `--info` / `--info-bg` |
| Focus | `#175CD3` | `--focus` |

### Typography

- **Heading Font:** Lexend 500–700, self-hosted WOFF2.
- **Body Font:** Source Sans 3 400–700, self-hosted WOFF2.
- **Mood:** municipal wayfinding, factual, high contrast, calm.
- System fallbacks remain available; no Google Fonts runtime request is made.

### Spacing Variables

4 / 8 / 16 / 24 / 32 / 48 / 64 px; maximum content width 1180 px; reading measure approximately 65–75ch.

### Shadow Depths

Only the primary rule panel uses `0 8px 24px rgb(20 33 61 / 8%)`. Option rows use rules and spacing, not nested cards.

---

## Component Specs

- Compact header with text wordmark and section navigation.
- Two-column introduction/rule panel, collapsing to one column below 900 px.
- One ordered option list with distance, status, name, conditions, verification date, native `details`, and route action.
- Native labelled date/time inputs, a full-width submit button, an actionable error summary, and a focused live result region.
- Native `details` for conditions and sources; no modal.
- Authored inline SVG icons with consistent stroke; every status also has text.

## Style Guidelines

**Style:** Municipal wayfinding sheet, informed by Swiss functional hierarchy.

**Direction:** Make the limits of “free” as visible as the offer itself. Use ruled lists, compact distance labels, clear scale steps, and one functional form panel rather than a generic map or card grid.

### Page Pattern

Comparison and verification: introduction/caveat → date/time rule check → sorted options → general rule → sources/methodology.

## Anti-Patterns

- No emoji icons, decorative gradients, glass effects, or generic nested cards.
- No red/green status without a text label.
- No layout-shifting hover, invisible focus, low-contrast text, or motion without a reduced-motion alternative.
- No claim of live availability or unconditional free parking.

## Pre-Delivery Checklist

Before delivery, verify:

- [x] SVG icons only; clickable elements have pointer cursor.
- [x] Text contrast checked by browser/axe and explicit contrast measurements.
- [x] Visible keyboard focus and native keyboard operation.
- [x] `prefers-reduced-motion` respected.
- [x] Responsive reflow at 375, 768, 1024, and 1440 px.
- [x] No content hidden behind fixed navigation.
- [x] No horizontal scroll on mobile.
- [x] Mobile interactive targets at least 44 × 44 CSS px.
- [ ] Human visual review of current screenshots; automated image analysis currently returns 403, so visual approval is not claimed.
