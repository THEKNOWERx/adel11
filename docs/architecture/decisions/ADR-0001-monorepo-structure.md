# ADR-0001: Adoption of Monorepo Structure for Multi-Platform Architecture

- **Status**: Accepted
- **Date**: 2026-11-18
- **Context**:
  MED-RESCUE involves multiple user touchpoints: a citizen mobile app, a responder mobile app, an administrative portal, shared libraries (types, design tokens, client SDK), and backend services. Managing these in disconnected repositories risks drift between API contracts, duplicated types, mismatched design tokens, and disjointed release cadence.

- **Decision**:
  Adopt a unified monorepo structure utilizing npm workspaces for the JavaScript/TypeScript applications and packages, alongside a Python backend service and Docker infrastructure definitions.

- **Consequences**:
  - **Positive**:
    - Atomic changes across shared types, API clients, and client applications.
    - Single source of truth for design tokens and clinical validation logic.
    - Centralized CI/CD and security audit pipelines.
  - **Negative**:
    - Requires disciplined CI tooling to avoid unneeded test runs on unrelated code changes.
    - Polyglot repository (Node + Python) requires clear environment isolation documentation.
