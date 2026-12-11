# Changelog

All notable changes to `@archwayai/ui` are documented in this file.

The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [0.1.0] - 2026-12-11

### Added

- Initial public Apache-2.0 release of `@archwayai/ui`.
- Archway New v3 semantic token system (`@archwayai/ui/tokens`, `./styles.css`, `./tailwind.css`, and `./tokens/archway.{light,dark}.json`).
- Pure Server-Component-safe navigation & display helpers (`@archwayai/ui/helpers`: `initialsOf`, `isCurrent`, `isWithin`, `findActiveEntry`).
- Zero-import CSP-hashed pre-paint persistence scripts (`@archwayai/ui/persistence`).
- Clean-room Radix + React 19 composable `AppShell`, `Sidebar*`, `Header`, `OrgSwitcher`, `NavUser`, `ArchwayAppShell`, `RolePerspectiveSwitch`, and `rem`-scaled `./shell.css`.
- Core Radix UI primitives (`@archwayai/ui/ui`) and agent-first human-in-the-loop primitives (`@archwayai/ui/decision`: `DecisionCard`, fail-closed `EvidenceThumb`, read-only `ExecutiveAwarenessList`, `DeclineReasonPicker`, `AutonomyLadderBadge`).
