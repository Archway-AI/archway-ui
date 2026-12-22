# @archwayai/ui

[![CI](https://github.com/Archway-AI/archway-ui/actions/workflows/ci.yml/badge.svg)](https://github.com/Archway-AI/archway-ui/actions/workflows/ci.yml)
[![npm version](https://img.shields.io/npm/v/@archwayai/ui.svg)](https://www.npmjs.com/package/@archwayai/ui)
[![License: Apache-2.0](https://img.shields.io/badge/License-Apache_2.0-blue.svg)](./LICENSE)

Clean-room **Apache-2.0** React 19 UI system: Archway New v3 design tokens, Tailwind v4 bridge, Radix primitives, composable App Shell, CSP-safe pre-paint persistence, agent-first Decision UI components, and Connect custody & canary UI primitives.

## Entry Points

| Import                                           | Environment             | Purpose                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| ------------------------------------------------ | ----------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `@archwayai/ui/tokens`                           | Server & Client         | Archway New v3 tokens (`ARCHWAY_V3_LIGHT_TOKENS`, `ARCHWAY_V3_DARK_TOKENS`, `ARCHWAY_V3_PAPER_EXPORTS`) and `cn()`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `@archwayai/ui/helpers`                          | Server & Client         | Pure nav/display, Connect URL safety, vendor brand icon registry (`CONNECT_BRAND_ICONS`, `resolveConnectBrandIcon`), storefront helpers (`clampQuantity`, `isSafeNavigationHref`, `formatRatingAriaLabel`), and Connect catalog/category/multi-account/profile helpers (`initialsOf`, `isCurrent`, `isWithin`, `findActiveEntry`, `isSafeConnectHttpsUrl`, `normalizeSafeConnectUrl`, `buildConnectCatalog`, `filterConnectCatalog`, `countConnectCatalogBuckets`, `CONNECT_DOMAIN_CATEGORIES`, `resolveConnectDomainCategory`, `countConnectDomainCategories`, `formatConnectAccountLabel`, `slugifyConnectAccountLabel`, `slugifyConnectProfileName`, `countStaleProfilePins`, `countProfileAssignmentsByType`, etc.) — safe in React Server Components |
| `@archwayai/ui/brand`                            | Server & Client         | Archway Refined A 32x32 path constant (`ARCHWAY_MARK_PATH`, `BRAND_BOX`, `BRAND_VIEW_BOX`) and `<ArchwayMark />` SVG component (trademarks reserved per Apache-2.0 §6)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `@archwayai/ui/persistence`                      | Server & Client         | Zero-import pre-paint sidebar (`data-sidebar`) and theme (`data-ds-mode`) scripts + verified base64 SHA-256 constants for strict CSP                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| `@archwayai/ui/shell`                            | Client (`'use client'`) | Radix + React 19 `AppShell`, `SidebarProvider`, `Sidebar*`, `Header`, `OrgSwitcher`, `NavUser`, `ArchwayAppShell`, `RolePerspectiveSwitch`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| `@archwayai/ui/frame`                            | Client (`'use client'`) | The app frame: `AppFrame` (app and organization menu, store menu, menu or list column, title bar, assistant panel, phone layout), `AttentionList`, `AppIcon`, `StoreIcon`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| `@archwayai/ui/ui`                               | Client (`'use client'`) | Core Radix & Archway New v3 primitives (`Button`, `Badge`, `Card`, `Dialog`, `Tabs`, `Select`, `SelectField`, `Checkbox`, `Switch`, `Toast`, `EmptyState`, `KpiCard`, `NavItem`, `Tooltip`, etc.)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| `@archwayai/ui/commerce`                         | Client (`'use client'`) | Clean-room storefront primitives (`RatingStars`, `QuantityStepper`, `ProductCard`, `CartLineItem`)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `@archwayai/ui/decision`                         | Client (`'use client'`) | Agent-first human-in-the-loop primitives: `DecisionCard`, fail-closed `EvidenceThumb`, deterministic `ImpactPreview`, read-only `ExecutiveAwarenessList`, `DeclineReasonPicker`, `AutonomyLadderBadge`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `@archwayai/ui/connect`                          | Client (`'use client'`) | Category-organized Connect catalog (`ConnectCatalogGrid` with domain category pills + Connected-first grouping), multi-account manage panel/drawer (`onDiscoverTools`, `onAddAccount`, `onRenameConnection`, `onReconnectConnection`, `onDisconnectConnection`, `renderIcon`), Connector Profiles & Config-as-Code (`ConnectProfilesList`, `ConnectProfilePanel`, `ConnectProfileDrawer`, `ConnectProfilesConfigPanel`, `ConnectProfilesConfigDialog`), bundled vendor SVG brand icons (`ConnectConnectorIcon`, `CONNECT_BRAND_ICONS`, `resolveConnectBrandIcon`), and custody primitives                                                                                                                                                                 |
| `@archwayai/ui/styles.css`                       | CSS                     | Archway New v3 semantic tokens (`--ds-*`), light/dark modes, `teal`/`ink`/`violet` presets, and `.aui-drawer-sheet` right-edge drawer styles                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| `@archwayai/ui/shell.css`                        | CSS                     | `rem`-scaled responsive App Shell and rail layout styles (200% zoom safe)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| `@archwayai/ui/tailwind.css`                     | CSS                     | Tailwind v4 `@theme` bridge                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `@archwayai/ui/tokens/archway.{light,dark}.json` | JSON                    | Design-tool token exports                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |

## Installation

```bash
pnpm add @archwayai/ui
```

`react` and `react-dom` (`^19`) are required peer dependencies. `lucide-react` (`>=0.445 <2`) is an optional peer dependency — install it only if you import `@archwayai/ui/ui`, `@archwayai/ui/commerce`, `@archwayai/ui/decision`, or `@archwayai/ui/connect` (`@archwayai/ui/shell`, `./persistence`, `./tokens`, `./helpers`, and `./brand` require no icon library).

```tsx
import '@archwayai/ui/styles.css'
import '@archwayai/ui/shell.css'
import { AppShell } from '@archwayai/ui/shell'
```

### App frame

`AppFrame` takes data for everything it draws and `children` for the page. It needs both stylesheets. A custom `LinkComponent` must pass every prop, `ref` included, to its anchor. `links` are paths in Console, so join them to your Console address first. `apps[].url` is already a full address. See `examples/frame/` for every option.

```tsx
import '@archwayai/ui/styles.css'
import '@archwayai/ui/shell.css'
import { AppFrame, type AppFrameProps, type FrameLinks } from '@archwayai/ui/frame'

type Frame = Pick<AppFrameProps, 'org' | 'apps' | 'stores' | 'attention' | 'links'>

/* The address your app already uses to sign in, with no slash at the end. */
const CONSOLE = 'https://console.example.com'

function inConsole(links: FrameLinks): FrameLinks {
  const join = (path: string) => `${CONSOLE}${path}`
  return {
    home: join(links.home),
    stores: join(links.stores),
    people: links.people === null ? null : join(links.people),
    attention: join(links.attention),
    orgSettings: links.orgSettings === null ? null : join(links.orgSettings),
    mySettings: join(links.mySettings),
  }
}

export function Inbox({ frame }: { frame: Frame }) {
  return (
    <AppFrame
      {...frame}
      links={inConsole(frame.links)}
      appSlug="helpdesk"
      title="Inbox"
      nav={{
        kind: 'menu',
        currentId: 'inbox',
        groups: [{ items: [{ id: 'inbox', label: 'Inbox', href: '/inbox' }] }],
      }}
    >
      <p>Your page.</p>
    </AppFrame>
  )
}
```

### Agent-First Decision Card (Human-in-the-Loop)

```tsx
import '@archwayai/ui/styles.css'
import { DecisionCard, EvidenceThumb } from '@archwayai/ui/decision'

export function RefundDecision() {
  return (
    <DecisionCard
      eyebrow="CX · DAMAGED IN TRANSIT"
      headline="Approve $84 replacement order for #48219"
      trustLine="Policy match: carrier photo verified · within 30-day window"
      artifact={
        <EvidenceThumb
          src="/evidence/claim-48219.jpg"
          alt="Damaged stoneware mug photo"
          mode="inline"
          badge="EXIF stripped"
          detailsHref="/decisions/dec_48219"
        />
      }
      primaryLabel="Approve replacement"
      onPrimary={() => {}}
      declineLabel="Decline"
      onDecline={() => {}}
      detailsHref="/decisions/dec_48219"
    />
  )
}
```

## Runnable Quickstart

See [`examples/quickstart/`](./examples/quickstart) for a minimal, CI-verified starter demonstrating strict CSP pre-paint hashes (`@archwayai/ui/persistence`), Server-Component-safe `<ArchwayMark />` (`@archwayai/ui/brand`), and agent-first Decision UI primitives (`@archwayai/ui/decision`).

## Development

```bash
pnpm install --frozen-lockfile
pnpm verify
```

`pnpm verify` runs `build`, `typecheck`, `lint` (`--max-warnings=0`, including React 19 hooks rules), `format:check`, `test` (`node:test`), and `npm pack --dry-run`.

## Security & Contributing

- See [CONTRIBUTING.md](./CONTRIBUTING.md) for development workflow and contribution guidelines.
- See [SECURITY.md](./SECURITY.md) for vulnerability disclosure.
- See [CHANGELOG.md](./CHANGELOG.md) for release history.

## License

Licensed under the [Apache License 2.0](./LICENSE). See [NOTICE](./NOTICE).
