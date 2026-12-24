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
| `@archwayai/ui/frame`                            | Client (`'use client'`) | The app frame: `AppFrame` (app and organization menu, store menu, menu or list column, title bar, assistant panel, phone layout), `ArchwayMenu` (that menu on its own, for Console's bar, with its loading, failed and busy states), `AttentionList`, `AppIcon`, `StoreIcon`                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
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

[DESIGN.md](DESIGN.md) says how a whole app moves into the frame, step by step.

`AppFrame` draws where you are, the store, search, the assistant and the account around your page, which goes in `children`. It needs both stylesheets. `console` is Console's answer, `'loading'`, `'unavailable'` or `'none'`. The answer's `links` are paths in Console, so join them to your Console address first; `apps[].url` is already a full address. A custom `LinkComponent` must pass every prop, `ref` included, to its anchor. See `examples/frame/` for every option. Its `/check` page lets the answer arrive or fail in your browser and lists anything that remounted or moved, then tries the Archway menu's keyboard and announcements.

```tsx
import '@archwayai/ui/styles.css'
import '@archwayai/ui/shell.css'
import { AppFrame, type FrameConsole, type FrameLinks } from '@archwayai/ui/frame'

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

export function Inbox(props: {
  /* 'loading' until Console answers, 'unavailable' when it cannot be read. */
  answer: FrameConsole | 'loading' | 'unavailable'
  signOut: () => void
  openSearch: () => void
}) {
  const { answer, signOut, openSearch } = props
  return (
    <AppFrame
      appSlug="helpdesk"
      appName="Help Desk"
      console={typeof answer === 'string' ? answer : { ...answer, links: inConsole(answer.links) }}
      account={{ name: 'Nora Reyes', items: [{ label: 'Sign out', onSelect: signOut }] }}
      search={{ label: 'Jump to', shortcut: 'Ctrl K', onOpen: openSearch }}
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

**Console.** Say which of four cases you are in. Under the app's name and in the phone tab bar the frame then shows:

| `console`       | Under the app name                                             | Phone tab bar                    |
| --------------- | -------------------------------------------------------------- | -------------------------------- |
| the answer      | The organization                                               | Home, Apps and your own tabs     |
| `'loading'`     | A quiet bar. A screen reader hears "Loading organization"      | The places of Home and Apps      |
| `'unavailable'` | "Organization unavailable"                                     | The same words in the Apps place |
| `'none'`        | Nothing. For an app without Console, such as a self-hosted one | Your own tabs, or no bar         |

Start with `'loading'`, not `'none'`, so that nothing moves when the answer arrives. If your read gives `null` when it fails, pass `'unavailable'` instead. The answer fills in around your page, which does not remount. Keep the last answer while you read a new one. Without an answer the frame still shows the app's name and menu, the title, the store, your actions and the account.

**Store.** An app with one store passes `store={{ kind: 'fixed', name, host }}`. A store menu passes `chosen`: `{ kind: 'store', id, name, host }`, `{ kind: 'all' }` or `{ kind: 'none' }`. `onChoose` hands back a listed store with its name and host, so keep all of it. The header shows your name for a store before Console answers and when Console does not list it. `'none'` reads as your `none` entry, or "Choose a store" when you have none. The list is Console's, so without an answer the header shows the choice and offers no other.

**Menu pages and tabs.** An entry in `nav` can have `pages`. The menu lists them below it while the entry or one of them is open, so pass the open page's id as `currentId`. `tabs` is a row of links below the title, for the views of one page. An app that is shown inside another app's menu passes that menu as `nav` and its own pages as `tabs`.

**Search and account.** The frame shows `search.shortcut` and does not bind it. `actions` are for what the page does, not for search or signing out. A detail page on a phone leaves the account out, and search too when it has a store switch, so give it `back` to a page that has them.

**Mode.** Leave `mode` out and the frame follows `data-ds-mode` on `<html>`. If your own tokens are scoped to `data-ds-surface`, set that on `<html>` too.

**Pages inside the frame.**

- The frame draws the page's only `h1`. A page inside it drops its own title and keeps its description. Pages also drop their outer padding.
- The header and column are sticky. `overflow-x: hidden` on both `html` and `body` stops them; use `overflow-x: clip`.
- Under a `style-src` without `'unsafe-inline'`, the menu's scroll lock styles are blocked. Menus still open and close, take the arrow keys, give focus back on Escape, close on an outside click and keep the wheel from scrolling the page behind them. A server-rendered page also loses the app tile colors and the Shopify mark's color, which are `style` attributes.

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
