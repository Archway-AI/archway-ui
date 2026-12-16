# Changelog

All notable changes to `@archwayai/ui` are documented in this file.

The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [0.5.0] - 2026-12-16

### Added

- Local zero-network vendor brand icon registry (`CONNECT_BRAND_ICONS`, `resolveConnectBrandIcon`, `ConnectBrandIconSpec`) with 33 bundled Simple Icons (CC0-1.0) SVG paths, 12 clean monogram marks, automatic `-mcp` slug normalization, and official MCP fallback mark in `@archwayai/ui/connect`, `@archwayai/ui/helpers`, and `@archwayai/ui`.
- Optional `renderIcon` prop across `<ConnectCatalogCard />`, `<ConnectCatalogGrid />`, `<ConnectManagePanel />`, and `<ConnectManageDrawer />` for host-supplied connector icons.
- One-click **Sync live tools** workflow (`onDiscoverTools`, `ConnectDiscoveredTool`, `ConnectDiscoveredCatalog`) inside `<ConnectManagePanel />` and `<ConnectManageDrawer />`, surfacing live upstream tool names, descriptions, and fail-closed read vs governed-write suggestions for explicit operator save.

### Changed

- Updated `<ConnectConnectorIcon />` to render bundled vector brand marks and light/dark-safe brand tints instead of generic placeholder icons.
- Raised fallback `DEFAULT_MAX_RESPONSE_BYTES` in `buildConnectCatalog` from `256 KiB` to `1024 KiB`.

## [0.4.0] - 2026-12-16

### Added

- Server-Component-safe Connect catalog domain model and pure helpers (`buildConnectCatalog`, `filterConnectCatalog`, `countConnectCatalogBuckets`, `formatConnectShortDate`, `isConnectGrantExpired`, `isValidConnectToolName`, `validateConnectPolicyLimits`, plus `ConnectCatalogItem`, `ConnectCatalogInput`, `ConnectCatalogOptions`, `ConnectFederationOverview`, `ConnectServerRecord`, `ConnectConnectionRecord`, `ConnectGrantRecord`, `ConnectCatalogState`, `ConnectCatalogCategory`, `ConnectCatalogFilter`, `ConnectCatalogCounts`, and `ConnectPolicyLimitsInput` types) exported from `@archwayai/ui/helpers`, `@archwayai/ui/connect`, and `@archwayai/ui`.
- Clean-room Connect catalog and management components (`<ConnectConnectorIcon />`, `<ConnectCatalogCard />`, `<ConnectCatalogGrid />`, `<ConnectManagePanel />`, and three-tab `<ConnectManageDrawer />` with `ConnectDrawerTab`, `ConnectPolicyPatch`, and `ConnectCreateGrantInput` types) exported from `@archwayai/ui/connect` and `@archwayai/ui`.
- Right-edge `.aui-drawer-sheet` positioning and `@keyframes aui-sheet-in` slide-in animation (with `prefers-reduced-motion` guard and `rem` offsets) in `@archwayai/ui/styles.css`.

## [0.3.0] - 2026-12-14

### Added

- New `@archwayai/ui/connect` entry point (also re-exported from `@archwayai/ui`) shipping clean-room Apache-2.0 Connect custody and canary UI primitives: `<ConnectConnectorList />`, `<ConnectPresetPicker />`, fail-closed `<ConnectRecoveryBanner />`, and SSR-masked `<ConnectBotKeyCard />`.
- Server-Component-safe Connect URL validators (`isSafeConnectHttpsUrl`, `normalizeSafeConnectUrl`) in `@archwayai/ui/helpers` enforcing canonical printable-ASCII public HTTPS hostnames with zero userinfo, fragments, backslashes, port `0`, punycode homographs, or private/IP literals.

## [0.2.1] - 2026-12-13

### Added

- Composable `<ImpactPreview />` component (`ImpactPreviewProps`, `ImpactPreviewMetric`, `ImpactTone`) exported from `@archwayai/ui/decision` and `@archwayai/ui` for deterministic pre-approval operational impact summaries inside `<DecisionCard artifact={<ImpactPreview ... />} />` (fail-quiet when `exceptionsCount === 0`, 200% zoom `rem`-only typography).
- Repository-only CI-verified runnable starter in `examples/quickstart/` (kept out of the published npm tarball).

## [0.2.0] - 2026-12-11

### Added

- Server-Component-safe `@archwayai/ui/brand` entry point exporting `ARCHWAY_MARK_PATH`, `BRAND_BOX`, `BRAND_VIEW_BOX`, and `<ArchwayMark />` (Apache-2.0 §6 trademark notice included in `NOTICE`).
- Full `--ds-fill`, `--ds-overlay`, `--ds-cta-fill`, `--ds-cta-label`, and `Geist Sans` fallback tokens in `./styles.css`, plus light/dark `--ds-accent-soft` / `--ds-accent-edge` / `--ds-brand-hover` overrides for `[data-ds-preset='ink']` and explicit `color-scheme: dark` on `[data-ds-mode='dark']`.
- Automated regression test enforcing zero `px` font-size declarations across all `src/` and `styles/` files for 200% browser zoom compliance.

### Changed

- Converted all remaining `px` typography sizes across `src/ui.tsx`, `src/decision.tsx`, and `styles/styles.css` (plus `--ds-radius-*` tokens and `.aui-shell` / `.aui-decision-card` spacing) to `rem` units.

## [0.1.0] - 2026-12-11

### Added

- Initial public Apache-2.0 release of `@archwayai/ui`.
- Archway New v3 semantic token system (`@archwayai/ui/tokens`, `./styles.css`, `./tailwind.css`, and `./tokens/archway.{light,dark}.json`).
- Pure Server-Component-safe navigation & display helpers (`@archwayai/ui/helpers`: `initialsOf`, `isCurrent`, `isWithin`, `findActiveEntry`).
- Zero-import CSP-hashed pre-paint persistence scripts (`@archwayai/ui/persistence`).
- Clean-room Radix + React 19 composable `AppShell`, `Sidebar*`, `Header`, `OrgSwitcher`, `NavUser`, `ArchwayAppShell`, `RolePerspectiveSwitch`, and `rem`-scaled `./shell.css`.
- Core Radix UI primitives (`@archwayai/ui/ui`) and agent-first human-in-the-loop primitives (`@archwayai/ui/decision`: `DecisionCard`, fail-closed `EvidenceThumb`, read-only `ExecutiveAwarenessList`, `DeclineReasonPicker`, `AutonomyLadderBadge`).
