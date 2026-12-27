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
| `@archwayai/ui/frame`                            | Client (`'use client'`) | The app frame: `AppFrame` (shared bar, switchers, search, navigation, title, assistant and phone menu), `ArchwayMenu` (standalone menu for existing triggers), `AttentionList`, `AppIcon`, `StoreIcon`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `@archwayai/ui/ui`                               | Client (`'use client'`) | Core Archway New v3 primitives (`Button`, `Badge`, `Card`, `Dialog`, `Tabs`, `Select`, `SelectField`, `Checkbox`, `Switch`, `Toast`, `EmptyState`, `KpiCard`, `MetricStrip`, `FilterChips`, `NavItem`, `Tooltip`, etc.)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `@archwayai/ui/commerce`                         | Client (`'use client'`) | Clean-room storefront primitives (`RatingStars`, `QuantityStepper`, `ProductCard`, `CartLineItem`)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `@archwayai/ui/decision`                         | Client (`'use client'`) | Agent-first human-in-the-loop primitives: `DecisionCard`, fail-closed `EvidenceThumb`, deterministic `ImpactPreview`, read-only `ExecutiveAwarenessList`, `DeclineReasonPicker`, `AutonomyLadderBadge`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `@archwayai/ui/connect`                          | Client (`'use client'`) | Category-organized Connect catalog (`ConnectCatalogGrid` with domain category pills + Connected-first grouping), multi-account manage panel/drawer (`onDiscoverTools`, `onAddAccount`, `onRenameConnection`, `onReconnectConnection`, `onDisconnectConnection`, `renderIcon`), Connector Profiles & Config-as-Code (`ConnectProfilesList`, `ConnectProfilePanel`, `ConnectProfileDrawer`, `ConnectProfilesConfigPanel`, `ConnectProfilesConfigDialog`), bundled vendor SVG brand icons (`ConnectConnectorIcon`, `CONNECT_BRAND_ICONS`, `resolveConnectBrandIcon`), and custody primitives                                                                                                                                                                 |
| `@archwayai/ui/styles.css`                       | CSS                     | Archway New v3 semantic tokens (`--ds-*`), light/dark modes, default `ink`, legacy `teal` alias and optional `violet`, and `.aui-drawer-sheet` right-edge drawer styles                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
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

**Bar and navigation.** The organization name goes to `links.home`. Pass `appHome` for the app's
first page or let the frame use the app URL or first menu entry. Separate arrows switch the
organization (`onSwitchOrg`), app and store. The organization finder appears above seven
organizations. A single organization or an app without a switch callback still has an organization
menu for the supplied links, including Attention and Stores. An empty store list does not indicate
whether an app is installed. The app finder groups results by `group` and shows attention counts. Supply
`links.turnOnApp`, `links.addStore`, `links.invite` and `links.newOrg` only for authorized actions.
Join optional paths to the Console address just as you join `home`. A store with
`disabledReason: 'Setting up'` shows an amber dot beside the reason. Other reasons stay plain.

| `console`       | What the frame shows                                                                      |
| --------------- | ----------------------------------------------------------------------------------------- |
| The answer      | Organization, apps, stores and available choices                                          |
| `'loading'`     | The app's page and a reserved organization slot                                           |
| `'unavailable'` | The same page with a notice and an optional `onRetryConsole` button                       |
| `'none'`        | The app's own name, optional `organizationName` and store data, without a Console request |

**Store.** Use `store={{ kind: 'fixed', name, host }}` for one store. For a menu supply `chosen` and
`onChoose`, with optional `all` and `none` entries. An independent app can pass `store.stores`.
A detail page with `back` or list navigation shows the current store as a label. On a change, the
app keeps the page if available and otherwise opens its first page. Pass `store.draft` while there
is unsaved text. The frame asks before calling `save` and waits for success before `onChoose`.
Save by original store and restore on return. A rejection leaves the current store in place.

**Menu and settings.** Start `nav.groups` with unlabelled entries. Follow with labelled groups and a
bottom `nav.settings` link. In settings, pass the settings groups and a `nav.back` link to the app.
An item's `pages` appear when its id or a child matches `currentId`. Page actions go beside the title
and `tabs` below it. The phone menu includes the switchers, page navigation and any `approvals` link.

**Search.** An existing `search={{ label, onOpen }}` opens the app's panel. The `FrameSearch`
type keeps this callback required. For the built-in dialog, use `FrameSearchProvider` and
provide `onSearch(query, scope, signal)`. Return results synchronously or as a promise. An empty
query can return recent records and actions. Each result supplies `id`, `label` and `onSelect`.
The optional `group`, `detail`, `hint` and `icon` describe it. Use the abort signal to stop obsolete
requests. Inline callbacks are safe. The frame repeats a search only for a changed query, scope,
app, organization, store or an explicit retry. An open modal keeps its keyboard shortcuts.
The frame displays loading, empty and retry states. Pass `search.onAsk` or use the
frame's `assistant` for the last row.

```tsx
search={{
  label: 'Search Help Desk',
  onSearch: async (query, scope, signal) => {
    const hits = await findTickets(query, { everywhere: scope === 'everywhere', signal })
    return hits.map(hit => ({ id: hit.id, label: hit.subject, onSelect: () => openTicket(hit) }))
  },
}}
```

Command or Control plus K opens search. Up and Down move through results, Enter opens one and
Escape closes the dialog. Slash stays with the page. Pass `account.email` and `account.theme` for
the optional identity and theme controls. The app applies the selected light, dark or auto mode.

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
      eyebrow="Damaged in transit"
      headline="Approve $84 replacement order for #48219"
      trustLine="Policy match: carrier photo verified, within 30-day window"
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
