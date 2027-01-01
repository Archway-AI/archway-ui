# Changelog

All notable changes to `@archwayai/ui` are documented in this file.

The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [0.15.1] - 2027-01-01

### Changed

- Replace example account placeholders and validation examples in `src/connect-drawer.tsx` with neutral sample values.
- Clean up the `isValidUpstreamToolName` doc comment in `src/connect-catalog.ts` and update the `0.15.0` breaking changes heading in `CHANGELOG.md`.

## [0.15.0] - 2026-12-28

### Upgrade checks for existing pages

These changes apply even if you leave your app code as it is.

- Page links inherit `AppFrame.LinkComponent`, including those in tables, empty states and
  decision cards. Check that your adapter forwards anchor props and children, keeps modified
  clicks and external links working, and adds icons only where intended.
- Without `rowLabel`, the primary cell text now names the row opener in place of the record ID.
  Check the spoken name and update tests that locate a row by ID. Supply `rowLabel` for
  repeated names or icon-only cells.
- Every `DataTable` now sets explicit table roles, so that a phone layout is still read as a
  table. Check tests and scripts that select by role.
- The actions column allows two short actions side by side and wraps between them on phones.
  Check long labels and the space left for data at high zoom. Set `--aui-table-actions-width`
  on the table parent to reserve a specific width.
- `ToastProvider` now renders directly in `document.body`, above dialogs and phone panels.
  Check Undo with Tab, pointer and Escape. Put theme variables and `--aui-toast-clearance`
  on the document root or body. Check that the lockfile resolves `radix-ui` to 1.8.1 or later
  in the 1.x series for dialog focus support.
- A phone `SidePanel` makes the background inert. Closing a panel leaves focus alone if it
  moved elsewhere. Check menus, keyboard dismissal and the return to the opener.
- An existing `UnsavedChanges` now also asks on browser Back and Forward. Check pages that
  relied on leaving this way without a question.
- Edited forms share one leave question. Check that each `onDiscard` resets its draft,
  remove duplicate Back listeners and check the router's base path. A second Back while
  the question is open can leave without confirmation.
- Missing and non-finite chart readings leave gaps. Check the spoken “No data” and that
  zero still draws a reading. `ChartPoint.value` remains a number.
- `DialogFooter` now draws a gray band to the edges of the dialog. Nothing may follow it. Dialog
  padding comes from `--aui-dialog-pad`, which is narrower on small phones. For other padding set
  that variable, for example `[--aui-dialog-pad:1rem]`, in place of a `p-*` class. Remove your own
  negative margins, borders and backgrounds from the footer.
- `SecretOnce` shows a failed copy below the key, so its buttons stay side by side.
- `CardHeader` has 12 px vertical padding and a full-width rule. `CardTitle` is 14 px on a
  20 px line in medium weight. `CardDescription` is 13 px on an 18 px line.
  `CardContent` has 16 px on all four sides. `CardFooter` has 16 px at the sides and 12 px above
  and below. In your cards, remove `border-*`, `p*-*` and title size classes from the header, a
  `border-t` from the part after it, and `pt-0` or `pt-6` from the content. Check headers with a
  description or controls, and wrappers of your own around these parts.
- `EmptyState` has a smaller title and an icon tile without a border. It draws every icon at 14 px
  in the text color, so remove a size or color from the icon.
- The account menu lists My settings, entries marked `personal` such as My accounts, the theme on
  one line, and then the app's entries. Put Sign out last. Remove your own My settings entry.
  `icon` takes the name of a frame icon. `shortcut` shows a key that your app handles itself. An
  open menu now keeps the entries it opened with: an added entry appears, and a removed one goes,
  the next time it opens. An entry renamed in place shows its new name at once if the number of
  entries stays the same. Entries that share a name keep the name and action they opened with, so give each
  entry a name of its own.
- On a wide screen the organization menu has no title when there is nothing to search. Its name
  for screen readers and the Close button for the keyboard remain. Phones show both.
- A frame notice can appear alongside the Console outage message. Check that each action
  retries the right request.

#### Frame and phone controls

- The primary page action now turns into an outline beside an open desktop `SidePanel`.
  Previously only the Assistant did this. Set `AppFrame.keepPrimaryOnPanel` to keep the fill
  beside either panel. Modal dialogs still take precedence.
- Phone page actions now look 32 px tall instead of 36 px. Ask goes from 34 to 32 px.
  The frame’s own top bar actions and Ask keep their 44 px touch targets.
- On phones and touch screens, a 32 px `Button` has a 40 px touch target. CSS adds
  4 px above and below without measuring the page. Leave at least 8 px between rows
  so adjacent targets stay separate, even when buttons wrap or a field appears later.
  CSS makes icon-only buttons at least 44 px wide. Text buttons keep their width.
  In tables the touch target is the visible button, even for icons.
- The Assistant badge goes from 28 to 20 px, its minimum header height from 64 to 56 px
  and its name from 15 to 14 px. The page title has a 24 px line and −0.015em tracking.
  The parent link changes from muted to dim.
- Page tabs go from 15 to 14 px. Tab counts grow from 12 to 13 px and change from muted
  to dim. The current menu count changes from ink to dim.
- Phone pickers show the title above the finder. Picker titles go from 16 to 14 px at
  weight 600. Change buttons use 13 px at 500. Menu details go from 12 to 13 px.
  Menu headings change from muted at 500 to dim at 400. If an app already supplies a
  second heading, remove the duplicate. Keep the sheet title accessible.
- Add a store gains a plus sign on desktop and a full-width outlined button at the foot
  of the phone picker. Omit `links.addStore` to leave it out. A store with
  `disabledReason: 'Setting up'` gets an amber dot. For another reason, supply that
  reason and omit `setup`. Use `setup: true` to keep the dot with a translated reason.
- The notice lead drops from 600 to 500 at 14 px on a 20 px line. The body uses muted
  13 px text on an 18 px line. Keyboard hints are 12 px.
- When a search group is pending or fails, the spoken count says “At least” to match the
  plus sign. Pass `scopeCounts` for a known total when showing a limited list.
- A result repeated in Recent counts once if both its `id` and visible `label` match
  the original. A different label with the same ID counts separately.

#### Page parts

- A medium `Button` goes from 36 to 32 px high and from 13.5 to 13 px text. A standalone
  `SelectTrigger` goes from 14 px at 400 to 13 px at 500, with a fixed 32 px height and dim
  placeholder. `SelectField` stays 36 px high with 14 px text at 400.
- `CardHeader` drops its 44 px minimum. `CardTitle` grows from 13 to 14 px and
  `CardDescription` goes from 13.5 to 13 px. Check the padding changes above.
- State labels in `Badge` go from 12 px at 500 to 13 px at 400. Neutral and accent
  keep their old styling. `TabsTrigger` and `FilterChips` use weight 400 until selected,
  then 500. Chip counts grow from 12 to 13 px. `Facts` values grow from 13 to 14 px.
- The `KpiCard` figure goes from 28 to 24 px and the label drops from 500 to 400.
  `MetricStrip` figures use a 30 px line instead of 32 px. `DialogTitle` uses an 18 px
  size on a 24 px line. `SidePanel` titles now specify ink and 14 px on a 20 px line
  at weight 600 instead of inheriting the surrounding type.
- The `Toast` title goes from 13.5 px at 600 to 14 px at 500. Its description goes
  from 12.5 to 13 px and its action from 12 to 13 px with a 32 px minimum height.
  The `EmptyState` description goes from 13.5 to 13 px and its eyebrow is 12 px.
  The `RadioGroup` legend goes from 14 to 13 px and its gap from 8 to 6 px.
- `RolePerspectiveSwitch` goes from 12 px at 500 to 13 px at 400 for unselected options.
  The role in `OrgSwitcher` and email in `NavUser` grow from 12 to 13 px.

#### Commerce, Connect and Decision

- The `ProductCard` title goes from 15 px at 600 to 14 px at 500. The subtitle changes
  from 12.5 px dim to 13 px muted. The `CartLineItem` title goes from 600 to 500,
  its variant from 12.5 to 13 px and its unit note to 13 px.
- Connect lists, presets and bot keys use 14 px titles at 500 in place of 15 px at 600.
  Details grow from 12 to 13 px. `ConnectRecoveryBanner` changes from card to rail
  background with 12 px vertical and 16 px horizontal padding, previously 16 px all around.
- Connect drawers and profiles replace the selected tab’s white card and shadow with
  selected gray. Section headings change from ink at 600 to muted at 500. Inputs and
  selects grow from 32 px high with 12 px text to 36 px with 14 px text. Info notes
  change from subtle to a rail background with 13 px text. Dialog titles go from
  16 to 18 px. Check 13 px descriptions and warnings and 12 px tool labels and codes.
- `DecisionCard` eyebrow and trust text grow from 12.5 to 13 px. Evidence captions
  use 12 px. `DomainBatchGrid` names go from 16 px at 600 to 14 px at 500 and figures
  from 26 to 24 px. The `ExecutiveAwarenessList` actor changes from 12.5 px muted at
  600 to 14 px ink at 500.
- `ReceiptAuditSection` padding goes from 20 to 16 px and values from 12 to 14 px.
  `DeclineReasonPicker` chips go from 12 px at 500 to 13 px at 400 in a 28 px control.
  Its note field grows from 13 to 14 px. `ImpactPreview` labels grow from 12 to 13 px.

#### Keeping an existing appearance

For a part that accepts `className`, pass only the values to keep. For example,
`<Button className="h-9 text-[0.84375rem]">Save</Button>` keeps the former medium size.
For internal parts, scope an override to the app and the relevant `data-slot` or frame
class after the package styles. For example, use `.aui-frame__page .aui-frame-button`
for a taller page action and `[data-slot="connect-recovery-banner"]` for the former
card background and padding. For portaled pickers, scope the rule on the portal side.
To keep a title for screen readers only, visually hide `.aui-frame-picker__title` while
retaining its accessible name. There is no global switch for the previous styles.

### New options for app pages

- `DataTable` supports `initialSort`, labeled `phone: 'extra'` cells and explicit table roles
  on small screens. Check server sort order and the reading order on a phone.
  `EditableCell` supports custom labels, validation and focus recovery. Check a rejected
  save and a save that removes the row.
- Use `rowExpansion` for child rows or detail content and `totals` for page or overall totals.
  Check the scope against the rows counted. Use `loadingRows` to keep real columns in place
  while loading. Check that Select all stays clear and disabled without rows.
- Turn on `keyboardNavigation` for J/K, arrows, X and Enter. Check that controls in cells
  keep their own keys and the selected count is announced once.
- `UnsavedChanges` accepts `leaveDialog` and `onNavigate`. Use `requestLeave` for tabs and
  commands. Check Stay and Leave for links, tabs and cancellable browser history, and the
  browser warning on reload.
- `useToast` shows one timed message with an optional action. Check that hover and focus
  pause even a replacement message and that Undo runs once.
- `Disclosure` accepts `openOnError`. Check native and app-supplied errors in collapsed fields.
- The arrow of `Disclosure` stands before the summary. Check summaries that carry their own icon.
- `DevicePreview` scales sandboxed HTML. Check both Desktop and Phone layouts with your content.
- `RangePlot` labels low, middle, high and zero. Check your formatter and the spoken values.
- `ReorderableList` supports buttons and dragging. Check stable IDs, focus and the announced
  position after a slow save.
- Chart data accepts null. Check gaps, isolated readings and focus rings near clipped edges.
- Frame search accepts groups with independent loading, failure and retry. Check that the
  chosen result stays active as other groups answer. Set `showScope` for a local app label
  and result count. Use `scopeCounts` to show known counts for both scopes for a given query.
- `SidePanel` accepts a `subtitle` below the title on desktop and phone. Screen readers
  receive it as the panel description.
- Menu links and page tabs accept `showZero` to display a count of zero and `countLoading` to
  show an ellipsis in place of a stale or missing count. Both default to off.
- The frame adds `notice`, `disabledReason`, `hideUnreadText`, `countLabel`, `countAtLeast`
  and search, pencil, lock and dollar icons. Check disabled stores and the spoken lower bound on counts.
- `DeclineReasonPicker` accepts custom wording, reasons and a destructive submit button.
  Check that only the final action looks destructive. `ConnectProfilePanel` and
  `ConnectProfileDrawer` accept custom labels. Check both layouts and revision wording.

### Shared controls for app pages

- Line charts keep a sharp 2 px stroke inside the plot and show a single reading as a dot.
- The bar sizes organization, app and store names to their contents. The arrows follow their
  names. A longer name can move the next name while search and account controls stay anchored.
- `DataTable.compactColumns` selects up to four data columns to keep beside a panel down to
  460 px at default text size. Tables of four or fewer columns do this automatically.
- `AppFrame` and `PageActions` accept a `titleBadge` beside the heading, including on phones.
- `account.status` adds a labeled dot to the initials and shows the status in the account menu
  alongside the app's existing `account.items`.

- Added `PageActions` for route titles, parent links and actions. A nested `SidePanel` uses
  the frame's side column and falls back to a modal when a host supplies its own bar.
- Added `onSearchApp` for a single scope and exported `FrameSearchControl` for standalone use.
  Existing search callbacks and frame-level controls still work.
- Added `ListControls`, removable filters, `TablePagination` and `Disclosure`. Small screens
  show Select all beside the table checkbox. Menu counts include thousands separators.
- Extended the title divider to the edges. The page action uses an outline behind a panel
  or dialog. Search keeps its focus indicator in high contrast without an extra box in normal use.
- Aligned facts, history and activity with card headings. Activity links accept a custom label.
  The UI entry point uses named exports for server component imports.

### Breaking changes

- The old combined organization menu under the app name is gone. Use the organization arrow for
  Stores, Attention and authorized settings, and the app arrow to change apps. Pass `onSwitchOrg`
  only when switching is available. The standalone `ArchwayMenu` export still works.
- The phone tab bar and `--aui-frame-tabs-h` are gone. Supply menu groups and remove bottom offsets
  for those tabs. The bar now spans the window. Read `--aui-frame-bar-now` inside `main` for sticky
  offsets. The initial draft removed that property. It now covers the extra phone store row.
- The title and actions now come first inside the same `main` landmark as the page content.
  The title row has its own spacing and side insets, independent of `main` padding.
  `.aui-frame__actions` exists only when the page has actions. `main` has `position: relative`,
  so it can now anchor absolutely positioned descendants that previously used the frame.
  `main` now uses CSS Grid. Adjacent margins on direct children add up. A centered box
  can shrink to its contents, so set `width: 100%` if it should fill the column. Wrap bare
  text in an element so the grid places it in the content column instead of the right gutter.
  The draft wrapper `.aui-frame__work` was removed. Target `.aui-frame > .aui-frame__main` as in 0.14.
- On phones, page actions moved from a fixed position at the bottom of the window to the title
  row. Remove any bottom padding reserved for them.
- Replace `.aui-frame__where-org` and `.aui-frame__store-label` with `[data-part="org"]` and
  `[data-part="store"]`. For the store name in the bar, replace `.aui-frame__store-name` with
  `.aui-frame__bar [data-part="store"] .aui-frame-menu__label`.
- Replace `.aui-frame__title-menu` with the “Open menu” button on phones and
  `.aui-frame-title-menu` with its `[data-picker="menu"]` dialog. Use “Change app” to switch apps.
- The frame listens for Command K and Control K when search is present. Remove duplicate shortcuts,
  or prevent the default action from your own handler before the frame handles it. Open modal
  dialogs own the keyboard.

### Added

- `DataTable` includes responsive rows, sorting, page selection, bulk actions, Show more and list states. Pass `SidePanel` to `AppFrame.panel` to open a record beside the list.
- `Facts`, `History`, `Steps`, `SettingRow`, `Textarea`, `RadioGroup`, `CodeBlock`, `SecretOnce`, `Chart` and `LonePage` are available from the UI entry point.
- `AppFrame.actions.content` accepts controls such as `UnsavedChanges`. `DialogFooter` groups the review actions.
- `TabsList` accepts the page variant and `TabsTrigger` accepts a count. `Badge` adds `info` and `bad` dots with neutral text.
- `AppFrame` now has separate organization, app and store switchers, a shared phone menu and settings navigation with a back link.
- `search.onSearch` supplies results for the app and Everywhere. The frame handles keyboard navigation, loading, no results, retry and the Assistant handoff. Existing `search.onOpen` callbacks still work.
- Store menus accept local stores and an optional draft save callback. Account menus can show email and theme controls.

- `MetricStrip` shows key numbers in one frame with thin lines between them. Use it in place of a row of cards.
- `FilterChips` picks one filter for a list. The chosen one is grey, so the page keeps one filled button.
- `--ds-selected` for the current row or choice, and `--ds-edge` for the edge of an outline button. The theme bridge exposes `bg-ds-selected` and `border-ds-edge`.

### Changed

- The bar spans the page above the menu. Names open home pages and arrows change context. Page actions share a separate title row. Detail pages show the store without an arrow.

- The page is white and the menu is `#fafaf9`. Dark mode uses neutral greys. The current row has a grey fill.
- The default action uses ink with a white label, reversed in dark mode. The `ink` and `teal` presets both use these colors. Use `--ds-chart-teal` for chart data. The exported tokens follow the new defaults.
- App icons use ink on soft grey. The Assistant button has an outline. The shared `AssistantBadge` draws its blue arch in the bar, panel, search, attention list and ready replies. The submit button reads “Ask”.
- `StoreIcon` no longer uses the Shopify logo or the Archway mark for stores. Pass `name` for initials and optionally `logoUrl` for the store's own logo. Failed images revert to initials. Without a name, stores use the same shop glyph.
- `Badge` uses the arch for `agent`. `info` and `--ds-info` now use grey. `idle`, `ok`, `warn` and `err` show a 6 px dot and plain words. Remove any extra dot you supply. Keep `neutral` and `accent` for tags. The new `idle` tone covers states such as Disabled.
- Outline buttons have a thinner edge. Fields keep a darker one. Keyboard focus has a 2 px gap and a 2 px ring.
- The default segmented `TabsList` has no border. The page variant underlines the current view.
- Switches, checkboxes, standalone selects, filters and metric values use more compact sizes. Filter chips have 6 px corners. `SelectField` forwards `aria-describedby` to its trigger.
- Buttons and dialog text wrap between words. Button height utilities work again. Dialogs scroll when space is limited and are 1rem narrower on phones.
- Toasts now have a maximum width of 320 px, down from 448 px. Simple ink toasts show a check.
- `EmptyState` uses the surrounding page or card border and background. Its top and bottom padding increased from 40 px to 88 px each.
- Full-screen panels use the shared dialog primitives. `SidePanel.recordKey` distinguishes switching records from a title update. `DataTable.onSort` delegates ordering to the app. Partial lists identify local sorts and keep selection during a reload.
- `SecretOnce` offers a retry after a failed load and confirms dismissal of an uncopied key.
- Headings in the Connect components, `ExecutiveAwarenessList` and `ReceiptAuditSection`, and the `EmptyState` eyebrow, are no longer drawn in capitals. The eyebrow is no longer monospace. Connect category labels and the default `ReceiptAuditSection` title are in sentence case.
- `eyebrow` of `DecisionCard` is optional. Without it, no label is drawn above the headline.
- `ReceiptAuditSection` uses monospace only for IDs and digests. The revision uses tabular figures.
- Rendered text no longer joins facts with a middle dot. It uses a comma, words or separate elements.
- The Connect sign-in methods have plain names:
  - "OAuth 2.1 · CIMD" is now "OAuth 2.1, client ID metadata".
  - "OAuth 2.1 · DCR" is now "OAuth 2.1, dynamic registration".
  - "OAuth 2.1 · Static client" is now "OAuth 2.1, static client".
  - "API key · Vaulted Bearer" is now "API key".
- The Connect category labels also change in `CONNECT_DOMAIN_CATEGORIES`, in `getConnectDomainCategoryMeta` and in the section `aria-label`s.
- Titles that an app passes in now appear exactly as written.
- Tests in an app that look for the old text need the new text.
- `DomainBatchGrid` and `DeclineReasonPicker` no longer have a shadow.

### Fixed

- `AttentionList` reserves red deadline text for overdue items. An item due within the hour still has time left.
- `AppFrame` no longer draws a ring around the whole page after a click on the page and then a key press.

## [0.14.0] - 2026-12-24

Upgrading from 0.14.0? See [Frame and phone controls](#frame-and-phone-controls) for
the new button touch areas, icon widths and Recent counts.

### Added

- `ArchwayMenu`: the menu of the Archway button on its own, for Console, which has a bar instead of `AppFrame`. `places` lists Console's own entries after Stores.
- `ArchwayMenu` states. `notice` is a line under the apps, or in their place, with an optional action that keeps the menu open. It is announced when the menu opens and when it changes. While the action runs, pass it as `disabled`: its row stays and keeps the keyboard. `busy` stops the apps and Switch from being chosen. `currentHref` marks the page being shown, and a place with `newTab` opens in a new tab.
- `ArchwayMenu` leaves out the Attention row when it lists no app and nothing waits, the line for an empty role, and a store count of zero while there is a notice.
- Typing in the Switch list of the Archway menu finds an organization by its name. The initials drawn before it were part of what was matched.
- The Archway menu that a person opens is drawn in the document's body, so a header around its button can no longer size or clip it.
- Icons and colors for CRM, Links, Content and Pixel, and the icons `chain`, `contact`, `page` and `target` for menu entries.

### Changed

- The Attention row of the Archway menu has the warning color only while something waits. Otherwise it is calm and says "All clear", or "No counts yet" while no app reports.

## [0.13.2] - 2026-12-24

### Fixed

- `styles/shell.css` suppresses visual focus outlines on programmatically focused non-interactive headings (`h1`, `h2`, `h3`, `.aui-frame__title` with `tabindex="-1"`), preventing focus boxes around page titles on route transitions while keeping screen-reader focus and interactive keyboard focus rings intact.

## [0.13.1] - 2026-12-23

### Changed

- The main buttons of `DecisionCard` (also with `highRisk`), `DeclineReasonPicker` and the Connect components have the app's color instead of black. An app with the `ink` preset sees no change. `Button` keeps its `ink` variant.

### Fixed

- `initialsOf` strips parenthetical suffixes (such as `(Shadow)`) and leading/trailing punctuation before extracting initials, so store names like `Storybook Press (Shadow)` render `SP` instead of `S(`.

## [0.13.0] - 2026-12-22

### Added

- `pages` on a menu entry of `AppFrame`: the entry's own pages, listed below it in the left column and in the phone menu while it or one of them is open.
- `label` on a `list` nav of `AppFrame`: the list's name, when the link back leads somewhere else.
- A `box` icon for menu entries.
- `tabs` on `AppFrame`: a row of links below the title, for the views of one page or the pages of an app shown inside another app's menu. On a phone it scrolls sideways to the current page.

## [0.12.0] - 2026-12-22

### Added

- `DESIGN.md`, the design guide for every Archway app. It ships in the package.
- `@archwayai/ui/frame` with `AppFrame`, `AttentionList`, `AppIcon` and `StoreIcon`: one frame for every app, in light, dark and on a phone, drawn from its first paint, with `console` saying whether there is an answer, one on the way, none to be had or no Console at all, with search and an account menu in its header and app color tokens in `styles.css`. `helpers` also exports `safeShellHref` and `SHOPIFY_BRAND_ICON`. `ArchwayAppShell` and `AppShell` are unchanged.

## [0.11.5] - 2026-12-20

### Fixed

- Preserved ASCII same-document fragment links (`/^#[A-Za-z0-9._:/?&=%~+-]{0,2047}$/`, such as `#qa`, `#feeds`, and `#/orders?tab=open`) inside `safeShellHref` for `ArchwayAppShell`, `AppShell`, `Header`, `OrgSwitcher`, and skip links, while keeping `NavUser` `signOutAction` strictly gated by `isSafeNavigationHref` (rejecting fragment actions) and collapsing malformed, oversized, non-string, or unsafe fragments to `#`.
- Updated `isCurrent`, `isWithin`, and `findActiveEntry` in `@archwayai/ui/helpers` to evaluate `#...` fragment links separately from pathnames so hash-mode `AppShell` navigation highlights only the active fragment and never matches fragmentless `/`.
- Tightened `isSafeNavigationHref` to require canonical `http://`/`https://` or single-slash `/` paths within 2,048 printable-ASCII characters, blocking scheme-without-slashes (`https:evil.example`), C1/bidi/Unicode whitespace characters, and `xn--` punycode homographs.

## [0.11.4] - 2026-12-20

### Changed

- Indexed non-revoked grants once by active connection inside `buildConnectCatalog`, reducing catalog construction from `O(C * G)` to `O(C + connections + G)` while preserving grant order and active-count parity.
- Replaced `Array.includes` checks in Connect drawer and profile editors with `Set` lookups and added 200-row incremental pagination for large grant and assignment lists.
- Gated `ArchwayAppShell`, `AppShell`, `Header`, `OrgSwitcher`, and `NavUser` dynamic `href` and `action` props through `isSafeNavigationHref`, sanitized and capped discovered upstream tool descriptions against bidi and control characters, and exported canonical `UPSTREAM_TOOL_NAME_RE` and `isValidUpstreamToolName`.
- Added Estate scaling regression tests (`tests/connect-scale.test.ts`), an opt-in offline timing driver (`scripts/bench-connect-catalog.mjs`), release-workflow OIDC and SPDX runtime license checks, and copy cleanup across Connect components.

## [0.11.3] - 2026-12-20

### Changed

- Upgraded the `slack` Connect brand mark from the `Sl` monogram to a clean-room 4-fold symmetric geometric Slack octothorpe SVG path (`viewBox="0 0 24 24"`, `#E01E5A` light / `#EC759A` dark) authored by Archway AI for nominative integration identification.

## [0.11.2] - 2026-12-19

### Changed

- Added dark-mode contrast lifting (`darkColor`) and `.aui-brand-mark` CSS custom properties (`--aui-brand-color` / `--aui-brand-color-dark`) across all 78 colored Connect brand marks below `5.0:1` on Obsidian dark cards (`#16161A`), bringing all 150 `CONNECT_BRAND_ICONS` entries to WCAG AA `>= 4.5:1` across every Archway dark surface (`#16161A`, `#1C1C21`, `#1E1E24`) while preserving exact brand hues on light Warm Stone cards.
- Added optical wide-mark scaling (`wide: true`, `size-6` inside the `size-9` icon tile) for wide horizontal wordmarks and symbols (`gusto`, `cloudflare`, `cloudflarebrowser`, `cloudflareworkers`), resolving the small dark-red Gusto wordmark legibility and contrast issue observed in dark-mode QA.

## [0.11.1] - 2026-12-19

### Added

- Upgraded 5 Connect brand icons (`quickbooks`, `xero`, `aftership`, `gusto`, and `sanity`) from monograms to official `simple-icons@16.41.0` CC0-1.0 SVG vector paths (`viewBox="0 0 24 24"`) with WCAG `>= 3.0:1` contrast verified across all 8 Archway New v3 Warm Stone light and Obsidian/Carbon dark surfaces (tuning `gusto` to `#D94836`).
- Added server-safe Connect discovery helpers (`partitionDiscoveredConnectTools`, `matchesVerifiedConnectDiscovery`, and `countUnsavedDiscoveredConnectTools`) in `@archwayai/ui/helpers` and `@archwayai/ui/connect` with fail-closed write/destructive precedence, runtime type guards, and `connectionId`/`connectionRevision`/`serverId` verification.
- Added inline **Bot access** guidance (`connect-bot-unsaved-sync-hint` and `connect-bot-empty-tools-hint`) with 1-click return to **Permissions**, lifted `PermissionsDraft` state across tab switches to preserve operator selections, hardened fail-closed write governance against upstream `suggestedReadTools`, and added optional `initialDiscoveredCatalog` on `ConnectManagePanelProps`/`ConnectManageDrawerProps`.

## [0.11.0] - 2026-12-18

### Added

- Support for Connect Wave 2.5D, 2.5E, and 2.5E-2 connector presets (33 new connectors, 137 total verified connectors) across `@archwayai/ui/helpers`, `@archwayai/ui/connect`, and `@archwayai/ui`:
  - Added clean-room `CONNECT_BRAND_ICONS` entries for `tapcart`, `builder-cms`, `builder-code`, `loyaltylion`, `shiphero`, `fairing`, `sourcemedium`, `grin`, `xero`, `braze`, `richpanel`, `replo`, `pagefly`, `kustomer`, `junip`, `shippo`, `aftership`, `omnisend`, `polar-analytics`, `knocommerce`, `avalara-avatax`, `avalara-returns`, `superfiliate`, `intelligems`, `rebuy`, `shipstation`, `smile`, `judgeme`, `loop-subscriptions`, `shopify-admin-oauth` (reusing CC0-1.0 `SHOPIFY_PATH` + `#5E8E3E`), `quickbooks`, `impact`, and `cin7-core` with unique non-colliding monograms and WCAG `>= 3.0:1` contrast verified across all 8 Archway light and dark surfaces.
  - Added domain category mappings (`KNOWN_SLUG_DOMAIN_CATEGORIES`) and compact search keywords (`KNOWN_SLUG_KEYWORDS`) for all 33 presets matching canonical Connect preset metadata.

## [0.10.0] - 2026-12-17

### Added

- Support for Connect Wave 2.5C native virtual MCP adapters (`shopify-admin`, `youtube`, `pinterest-ads` — 104 total verified connectors) across `@archwayai/ui/helpers`, `@archwayai/ui/connect`, and `@archwayai/ui`:
  - Added `shopifyadmin` and `pinterestads` entries to `CONNECT_BRAND_ICONS` (joining existing `youtube` CC0-1.0 SVG mark, all WCAG >= 3.0:1 verified in both light and dark modes).
  - Added `shopifyadmin`, `youtube`, and `pinterestads` domain categories and search keywords to `KNOWN_SLUG_DOMAIN_CATEGORIES` and `KNOWN_SLUG_KEYWORDS`.

## [0.9.1] - 2026-12-16

### Changed

- Replaced the warm brown-tinted Stone-900 dark mode surfaces (`#0C0A09` / `#141210` / `#1C1917` / `#24211F` / `#292524`, solid `#3F3F46` hairlines, and `#857D77` field borders) across `styles/styles.css`, `src/tokens.ts`, and `dist/tokens/archway.dark.json` with Archway New v3's neutral Obsidian / Carbon dark palette:
  - Ground `#09090B`, Rail `#111114`, Surface / Card `#16161A`, Overlay `#1A1A1F`, Subtle / Surface Strong `#1C1C21`, Hover `#24242B`.
  - Neutral muted/dim inks (`#D4D4D8`, `#A1A1AA`), translucent hairlines (`rgb(250 250 249 / 0.1)` and `rgb(250 250 249 / 0.06)`), WCAG-AA field border (`#70707A`, >= 3.0:1 across card, subtle, and hover surfaces), obsidian dark shadows, and `#09090B` `--ds-on-brand` across teal, ink, and violet dark presets.
  - Light mode Warm Stone palette (`#F8F7F5` ground, `#F3F2EF` rail, `#FFFFFF` card, `#1C1917` ink) remains unchanged.

## [0.9.0] - 2026-12-16

### Added

- Support for Connect Wave 2.5B auth modes and 101 live-verified connector presets across `@archwayai/ui/helpers`, `@archwayai/ui/connect`, and `@archwayai/ui`:
  - Extended `ConnectTrustClass` (`external_api_key`), `ConnectAuthMode` (`api_key_bearer`), `ConnectCanaryPreset` (`staticOAuthProvider`, `staticOAuthConfigured`, `requiresCustomEndpoint`, `endpointPlaceholder`), `ConnectServerRecord` (`oauthStaticProvider`), and `ConnectCatalogItem`.
  - Added `ConnectApiKeyInput` and optional `onConnectApiKey` callback on `<ConnectManagePanel />` and `<ConnectManageDrawer />` for masked one-time API key vaulting and inline per-account key rotation (clearing key input immediately on submit, cancel, or unmount).
  - Added gateway app-setup status badges (`App setup required`) for unconfigured `oauth21_static` presets and `Configure` action labels for `requiresCustomEndpoint` connectors.
  - Expanded `CONNECT_BRAND_ICONS`, `KNOWN_SLUG_DOMAIN_CATEGORIES`, and `KNOWN_SLUG_KEYWORDS` for all 31 Wave 2.5B connectors (Ahrefs, 21 official Google Workspace / Ads / Analytics / Commerce / Cloud / Maps MCPs, GitHub, Slack, HubSpot, Browser Use, Browserbase, Tinybird, Shopify Storefront, Okendo, and Databricks) using active CC0-1.0 SVG paths and WCAG-verified clean-room monograms.

## [0.8.0] - 2026-12-16

### Added

- Expanded `CONNECT_BRAND_ICONS` across `@archwayai/ui/helpers`, `@archwayai/ui/connect`, and `@archwayai/ui` for Connect Wave 2.5A (70 verified connectors) and upcoming Wave 2.5B connectors:
  - Added active CC0-1.0 Simple Icons monochrome SVG paths for TikTok / TikTok Ads, Meta / Meta Ads, Railway, Clerk, ElevenLabs, DigitalOcean, Upstash, ClickHouse, Robinhood, Grafana, PagerDuty, GitLab, Algolia, ClickUp, New Relic, Databricks, Cloudflare Browser / Workers, BigQuery (`bigquery` / `googlebigquery`), Google Ads, Google Analytics, Google Cloud, Google Docs, Google Sheets, Google Slides, YouTube, Pinterest, and X.
  - Added clean-room branded monograms for Triple Whale, Northbeam, ShipBob, Recharge, Skio, Loop Returns, Attentive, Postscript, Yotpo, Firecrawl, Higgsfield, Link by Stripe, Shop, DataForSEO, Fullstory, Gusto, Honeycomb, LaunchDarkly, Semgrep, Sanity, and Twilio (keeping Slack on its clean-room monogram).
- Hardened `CONNECT_BRAND_ICONS` with prototype-free (`Object.create(null)`) deeply frozen entries and expanded `KNOWN_SLUG_DOMAIN_CATEGORIES` / compact `KNOWN_SLUG_KEYWORDS` across all 70 Wave 2.5A connector presets.

### Changed

- Realigned fallback domain categories in `resolveConnectDomainCategory` to match canonical Connect Wave 2.5A preset metadata: `neon` and `supabase` moved from `analytics_data` to `engineering_cloud`, and `context7` and `atlassian` moved from `engineering_cloud` to `knowledge_docs`.

## [0.7.0] - 2026-12-16

### Added

- Core Archway New v3 primitives in `@archwayai/ui/ui` and `@archwayai/ui`: ergonomic `<SelectField />` wrapper around Radix Select, accessible 4-tone `<Toast />` (`ink`, `ok`, `warn`, `err` with `role="status"` / `role="alert"` live-region semantics), `<EmptyState />` with fail-closed link checks, `<KpiCard />` enforcing `tabular-nums` Instrument Sans and Archway's unavailable-is-not-zero (`-`) rule, and standalone Decision B `<NavItem />`.
- New `@archwayai/ui/commerce` entry point (also re-exported from `@archwayai/ui`) shipping clean-room storefront primitives: `<RatingStars />`, `<QuantityStepper />`, `<ProductCard />` (fail-closed `href` validation + sold-out state), and `<CartLineItem />`.
- Server-Component-safe helpers in `@archwayai/ui/helpers` (`clampQuantity`, `isSafeNavigationHref`, `formatRatingAriaLabel`), also re-exported from `@archwayai/ui/commerce`.

### Changed

- Enhanced `<Checkbox />` in `@archwayai/ui/ui` to render an indeterminate minus indicator (`data-indicator="indeterminate"`) and accent styling when `checked="indeterminate"`, and switched its sizing to `rem` for 200% browser zoom compliance.

## [0.6.0] - 2026-12-16

### Added

- Connector catalog domain categories, category filter pills, and richer multi-token search across `@archwayai/ui/connect`, `@archwayai/ui/helpers`, and `@archwayai/ui`:
  - Added `ConnectDomainCategory`, `ConnectDomainCategoryFilter`, `CONNECT_DOMAIN_CATEGORIES`, `getConnectDomainCategoryMeta`, `resolveConnectDomainCategory`, and `countConnectDomainCategories`, plus optional `domainCategory` and `tags` metadata on `ConnectCanaryPreset` and `ConnectServerRecord`.
  - Updated `filterConnectCatalog` with an optional 4th `domainCategory` parameter and multi-token search matching names, slugs, descriptions, category labels, use-case keywords, account labels/slugs/upstream IDs, and tools.
  - Updated `<ConnectCatalogGrid />` with category filter pills (`selectedCategory`, `onCategoryChange`), Connected-first + domain-category grouped sections (`groupByCategory`, default `true`), and a search clear button.
- Multi-account federated connection support across `@archwayai/ui/connect`, `@archwayai/ui/helpers`, and `@archwayai/ui`:
  - Extended `ConnectConnectionRecord` with optional `accountLabel`, `accountSlug`, `upstreamAccountId`, and `connectedBy`, and added pure helpers `formatConnectAccountLabel`, `slugifyConnectAccountLabel`, and `isValidConnectAccountSlug`.
  - Updated `<ConnectCatalogCard />` to display `Connected · N accounts`, secondary reconnect warning badges, and multi-account summaries, and updated `<ConnectManageContent />` header to surface secondary reconnect warnings.
  - Added **Connected accounts** management inside `<ConnectManagePanel />` and `<ConnectManageDrawer />` (Settings tab inline rename with optimistic `expectedRevision`, per-account reconnect/disconnect, `+ Add account` inline form with live slug preview, and multi-account selector for **Sync live tools** and **Grant bot access**) via optional backward-compatible callbacks (`onAddAccount`, `onRenameConnection`, `onReconnectConnection`, `onDisconnectConnection`).
- Reusable Connector Profiles and Config-as-Code UI primitives exported from `@archwayai/ui/connect` and `@archwayai/ui` (plus pure types and helpers from `@archwayai/ui/helpers`):
  - Components: `<ConnectProfilesList />`, `<ConnectProfilePanel />`, `<ConnectProfileDrawer />`, `<ConnectProfilesConfigPanel />`, and `<ConnectProfilesConfigDialog />` (including fresh-diff + 2-step danger confirmation for `prune`/`repinConnections`, optimistic `expectedConnectionRevision` pin fencing, orphaned-tool recovery pills, and degraded binding status alerts).
  - Types & helpers: `ConnectProfileRecord`, `ConnectProfileBindingRecord`, `ConnectProfileAssignmentRecord`, `ConnectProfileUpsertInput`, `ConnectProfileAssignInput`, `ConnectProfilesConfig`, `ConnectProfilesDiff`, `slugifyConnectProfileName`, `isValidConnectProfileSlug`, `isValidConnectAliasPrefix`, `isValidConnectPrincipalId`, `isConnectProfileAssignmentExpired`, `countStaleProfilePins`, and `countProfileAssignmentsByType`.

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
