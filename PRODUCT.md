# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

delegated: static HTML/CSS/JavaScript with versioned JSON and development-only browser tests, chosen to keep the requested page portable and deployable on GitHub Pages.

## Users

Inferred from the explicit brief: drivers arriving near Versailles-Chantiers, often on a phone, who need to compare free, paid and conditionally free parking and understand restrictions before leaving their vehicle.

## Product Purpose

Help a driver choose a nearby parking option without confusing limited free time, time-dependent on-street rules, paid fallback, and unknown availability. Success means the driver can identify the conditions, limitations, distance, and official source for each option.

## Positioning

The page privileges traceable municipal/operator evidence over a dense map of unverified points. It explains why an option is free and when that claim stops applying.

## Operating Context

Used before or during a trip around Versailles-Chantiers. External map links handle routing; the page itself does not reserve, sell, or report live space availability.

## Capabilities and Constraints

- Curated options with conditions, limitations, straight-line distances, sources, and verification dates.
- Date/time explanation for the general Chantiers on-street rule and its exceptions.
- Core content readable without JavaScript; no runtime third-party requests.
- No nationwide coverage, live availability, payments, reservations, or enforcement decisions.
- Ambiguous or licence-unclear ArcGIS records are not republished.

## Evidence on Hand

Official Ville de Versailles parking/tariff pages and municipal order A 2022/1280; EFFIA Chantiers page; OpenStreetMap station, parking and segment coordinates. Research URLs and retrieval dates are recorded in `specs/001-versailles-chantiers/research.md`. The Sceaux tariff/order conflict and the Vergennes segment conflict are explicitly disclosed. The Sceaux order text includes both the first-hour-free statement in article 3 and charging from the second hour in article 12.

## Product Principles

1. Conditions before labels.
2. Official evidence before crowdsourced tags.
3. No implied availability.
4. Mobile reading and routing first.
5. Unknowns remain visible.

## Accessibility & Inclusion

Keyboard-operable native controls, visible focus, semantic headings, accessible error/result announcements, text-plus-color statuses, reduced-motion support, and reflow at 375/768/1024/1440 px are required.
