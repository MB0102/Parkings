# Parking Versailles Constitution

## Core Principles

### I. Truth before convenience
Every parking recommendation MUST cite a source, carry a verification date, and distinguish confirmed conditions from unknown or conflicting information. A missing `fee` tag MUST NOT be interpreted as free. Data whose licence permits republication, or whose reuse is uncertain, MUST NOT be copied into this project without an explicit licence decision.

### II. Actionable, honest answers
The primary experience MUST help a driver decide where to park near Versailles-Chantiers without promising availability. Distances MUST be identified as straight-line estimates, not walking or driving distances. Time-dependent rules MUST show their scope, exceptions, and the need to follow on-site signage.

### III. Test-first behavior (NON-NEGOTIABLE)
Behavioral rules and their boundary cases MUST have automated tests before or with implementation. Browser tests MUST exercise the real user flow, keyboard operation, responsive layouts, and accessible names. A failed test MUST block a completion claim until fixed or explicitly scoped out.

### IV. Simplicity and maintainability
The first version MUST be a dependency-light static site with small, inspectable modules and versioned source data. Build tooling and external runtime services MUST be justified in the plan. Source data MUST remain separable from presentation logic.

### V. Inclusive access and resilient delivery
Core content MUST remain readable without JavaScript. Interactive controls MUST have accessible names, visible focus, keyboard operation, and reduced-motion support. Layouts MUST reflow at 375, 768, 1024, and 1440 pixels without horizontal overflow. Deployment MUST be verified from the published bytes and in a browser, not inferred from a successful write.

## Source and content standards

Official municipal and operator pages take precedence over crowdsourced tags when they conflict. Each displayed option MUST include its address or location, distance basis, conditions, source link, and last-checked date. Availability, capacity, prices, and restrictions MUST NOT be invented. Contradictory OpenStreetMap and municipal records MUST be excluded or prominently marked unresolved.

## Development Workflow and Quality Gates

Development follows constitution, specification, planning, tasks, implementation, and convergence. Requirements quality and implementation completion are separate gates. Spec Kit convergence MUST return `Converged`; UI review MUST inspect rendered states at shipped sizes; deployment verification MUST include HTML and every runtime asset class.

## Governance

This constitution supersedes conflicting informal practices for this project. Amendments require a documented reason, semantic version bump, and review of dependent specifications and plans. Pull requests and release checks MUST verify compliance with these principles.

**Version**: 1.0.0 | **Ratified**: 2026-12-21 | **Last Amended**: 2026-12-21
