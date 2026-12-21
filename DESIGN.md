# Design: Parking Versailles

## Direction

A municipal wayfinding sheet translated to a mobile web page: clear road-sign hierarchy, measured distances, explicit rule panels, and no decorative map chrome. The physical use scene is a driver checking options outdoors in daylight, so the default is a light, high-contrast surface with dark navy ink.

## Tokens

- Ink: `#14213D`; body: `#243147`; muted: `#4B5563`.
- Surface: `#F3F5F7`; raised surface: `#FFFFFF`; border: `#D6DDE3`.
- Confirmed/limited free: `#0F5C4D` on `#E7F3EE`.
- Conditional review: `#8A3B12` on `#FFF4E8`.
- Paid/information: `#175CD3` on `#EAF1FF`.
- Focus: `#175CD3` with a white offset where needed.
- Headings: Lexend 500–700; body: Source Sans 3 400–700, self-hosted variable WOFF2 with system fallbacks.
- Spacing: 4/8/16/24/32/48/64 px; content max 1180 px; reading measure 68ch.
- Corners: 10–14 px on functional panels; 999 px only for compact status labels.
- Shadows: `0 8px 24px rgba(20, 33, 61, 0.08)` for the primary form only; lists use rules and spacing instead of nested cards.

## Components

- A compact header with text wordmark and section links.
- A two-column first viewport: task introduction and the date/time rule panel.
- A single ordered list of parking options; each row carries status, name/address, conditions, distance, details, and actions.
- Native `details` elements for tariffs and evidence; no modal.
- Inline authored SVG icons with a consistent 2 px stroke; status always includes text.
- Result panel with `paid`, `off-charge` and `exception-review` variants and an actionable error summary.

## Motion

One 180 ms ease-out result reveal using opacity and a small translate. Content is visible by default; `prefers-reduced-motion: reduce` removes transition and animation.

## Accessibility and responsive rules

One H1, descending heading levels, skip link, native controls, 44 px primary targets, visible 2 px focus outline, 4.5:1 minimum text contrast, no horizontal overflow at 375/768/1024/1440 px, and full core content without JavaScript.
