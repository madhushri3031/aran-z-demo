# Product

<!-- impeccable:product-schema 1 -->

<!-- Written from the owner's brief (the project plan and chat), not from an interview.
     Lines marked (inferred) were not confirmed by the owner. -->

## Platform

web

## Stack

Owner-approved: Vite + TypeScript + Preact static build, hash routing,
ECharts (tree-shaken), self-hosted fonts, GitHub Pages at a configurable base path.

## Users

- Hackathon judges and visitors who open a public link and have a few minutes (inferred: mostly
  laptop, some phone).
- Security buyers and engineers evaluating a cloud-native application protection platform (CNAPP)
  (inferred).

## Product Purpose

Aran_Z is a public, front-end prototype of the Aran_Z CNAPP platform. It shows five modules (CSPM,
CWPP, CIEM, KSPM and ASPM) as one platform, and walks one fictional incident across them.
Success: a visitor understands what each module does and follows one attack path from exposure
to identity in a few minutes (inferred).

## Positioning

One platform where posture, workload, identity, Kubernetes and code findings link to each other,
so a single attack path is visible end to end.

## Operating Context

A static site with no backend and no network calls. All data is fictional and generated in the
browser from a fixed seed.

## Capabilities and Constraints

- Footer on every page: "Aran_Z prototype". No "demo", "sample", "fictional" or "simulated" wording
  in the UI.
- All data is invented and uses only obviously fake identifiers: acme-prod, 123456789012,
  192.0.2.x, example.com.

## Brand Commitments

- Display name "Aran_Z", exact casing with the underscore. Slug "aran-z-demo". Both are config values.
- "Aran" is a Tamil word for fortress or protection. The logo is an original abstract mark built on
  the idea of a fort or rampart. It imitates no existing logo.
- Footer line (config flag, default on): "Aran_Z prototype".

## Evidence on Hand

None. There are no customers, testimonials, benchmarks or prices, and none may be invented.

## Product Principles

1. One incident, many lenses: every module can link to the same attack path.
2. Dense but calm: an operator's tool, not a marketing page.

## Accessibility & Inclusion

WCAG 2.2 AA contrast, full keyboard use, prefers-reduced-motion respected, colour-blind-safe
severity colours that never carry meaning alone.
