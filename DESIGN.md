# Archway app design guide

How an Archway app gets the shared look, menus and sign-in. This is the one place that says it. Each
app's own `DESIGN.md` holds only what differs in that app.

This file ships in the `@archwayai/ui` package. In an app, read the copy for the version you have:
`node_modules/@archwayai/ui/DESIGN.md`. The frame and this file come with version 0.12.0. Earlier
versions have neither. Pages below a menu entry and tabs below the title come with 0.13.0, which has no
`ArchwayMenu`. That comes with the next version.

## Who owns what

| Part                                               | Owner                 | An app does                                                     |
| -------------------------------------------------- | --------------------- | --------------------------------------------------------------- |
| Colors, type, buttons, tables, light and dark      | `@archwayai/ui`       | Uses them. Adds no second set of tokens                         |
| The frame around the page                          | `@archwayai/ui/frame` | Passes its menu, title and page to `AppFrame`                   |
| Organization, other apps, stores, attention counts | Console               | Reads them with `fetchConsoleFrame`. Never counts for the frame |
| Signing in                                         | Console               | Uses `createConsoleSignIn` on its own server                    |
| What needs a person in this app                    | The app               | Reports each item once, in the shared format                    |
| The page itself                                    | The app               | Everything inside the frame                                     |

`fetchConsoleFrame`, `createConsoleSignIn` and the shared formats belong to `@archwayai/console-kit`,
from the [growth kit repository](https://github.com/Archway-AI/archway-growth-kit). Both functions need
the first npm release of that package. Check npm for it before you start.

## Rules for every app

- **Use one frame in Console and in each app.** `AppFrame` draws a full-width 56 px bar. From
  left to right it shows organization, app, store, space, search (280 px), Assistant and the person.
  Omit unavailable parts. Keep the remaining controls in order. Names and their arrows take
  the space they need. The space between parts stays equal as the names change.
- **Names go home.** The organization name opens Console home. The app name opens its first page.
  A separate 24 px arrow changes each one when a choice exists. Supply `onSwitchOrg` only if
  switching is available. Keep Stores, Attention and other authorized links in the organization
  menu even with only one organization. The app menu groups Sell, Engage, Data and Run. Pass management links
  only for actions the signed-in person can perform. Phone pickers show the title and Close
  above the finder. Pass `links.addStore` for Add a store at the foot of the store picker.
  Set `setup: true` on a store being prepared. The picker disables the row and shows an
  amber dot with “Setting up” or your own `disabledReason`. Existing stores with just
  `disabledReason: 'Setting up'` keep the same dot.
- **Give the account menu one order.** My settings, the person's own entries, the theme on one
  line, then the app's entries with Sign out last. The arrow keys pass through the three themes
  as they pass through the entries. An open menu keeps its rows. An in-place rename updates the
  words and action together. When the entry count changes, a rename waits until the next open.
  Give each entry a name of its own. Entries that share one keep the name and action they opened with.
  On a wide screen an organization menu with only links has no visible title.
- **Use the store's initials.** Pass the store name to `StoreIcon` for a soft square with its
  initials. Supply `logoUrl` for the store's own picture. If it fails to load the initials
  return. Supply a name even when the initials are decorative. Only the organization uses the Archway mark in the bar. All stores keeps its grid.
- **Show availability at the initials.** When the app knows the person's status, pass
  `account.status` with a `tone` of `idle`, `ok`, `warn` or `bad` and a short `label` such as
  “Ready for calls”. The label names the dot for screen readers and appears in the menu.
  Use `account.items` for the app's entries. Give each a `label` and either an `onSelect`
  callback to change availability or an `href` for a link such as Keyboard shortcuts.
- **Choose the store on a list.** A detail page shows a label. In `onChoose`, keep the equivalent
  page when it exists and otherwise open the first page. When there is unsaved text, supply
  `store.draft`. The frame asks before the change. Save the text under the original store and
  restore it on return. If saving fails, the frame keeps the current store.
- **Keep navigation in the 232 px menu.** Start with the main entries, add named groups, then put
  settings at the bottom. Within settings supply the settings groups and `nav.back` to return.
  For a list beside a detail, keep the list in the same column.
- **Give the page a 56 px title row.** Put the parent link first, then the title and page actions.
  Keep title and actions inside the main landmark. The main element is a direct child of the frame
  so that full-height canvases and single-column editors can control their layout.
  The title has its own side inset of 1rem on phones and 1.75rem on desktop. The default grid
  gives the page content the same inset. A full-height flex column can set zero padding on
  `main` to fill the space below the title. Keep phone actions in the title row.
  Let long text wrap. Assistant opens alongside the page when there is room.
- **Search starts in the current app.** Use Command or Control plus K. The app supplies results
  with `onSearchApp(query, signal)` for one source or `groups` for independent sources. Set
  `showScope` to label local search with the app name. Only `onSearch(query, scope, signal)`
  offers both the app and Everywhere. Pass `scopeCounts: { query, app, everywhere }` for known
  totals. If you return only the first matches, pass the full total in `scopeCounts` for that
  query. Omit unknown totals. Counts for a different query stay hidden. Result IDs are local
  to each group. To count a match only once, give its Recent row the same `id` and visible
  `label` as the original. A Recent row with a different ID or label counts separately.
  For an empty query, return real history under `group: 'Recent'` or a source headed Recent.
  Give slower searches separate sources so earlier results can be opened right away. The local
  count shows a plus while more results may arrive. The last row asks Assistant when available. Leave the slash
  key to the list on the page. Modal dialogs keep keyboard focus. Search still works beside an open non-modal panel or popover. Refresh a search on a changed
  query, scope, app, organization, store or an explicit retry.
- **Let a route supply its own heading.** Import `PageActions` from `@archwayai/ui/frame`.
  Mount it once inside the route. Pass `title`, `back={{label, href}}` and the controls as children.
  Omitted values inherit the layout defaults. Use `back={null}` to hide the parent.
  Removing the component restores the layout. Keep the default title on `AppFrame` for server
  rendering. Without a frame, actions render in place and the host owns the title.
  For one short label beside the title, pass `titleBadge={<Badge>Sample data</Badge>}`
  to `AppFrame` or `PageActions`. The route badge replaces the frame badge until the route
  closes. The badge stays beside the title on phones, outside the heading text.
  Use a primary Button in the heading. It becomes outlined behind a panel or dialog.
- **For an embedded host**, mount `FrameSearchControl` from `@archwayai/ui/frame` in the host's bar.
  Supply `appName` and the same `search` object. Set `contextKey` to a stable value that changes
  when the store or organization changes. The control owns the shortcut. Load both the base and
  shell styles. Menu counts use thousands separators. For menu links and page tabs, set
  `showZero` to show a supplied zero and `countLoading` to show an ellipsis while loading.
  Omit the count when it is unknown.
- **On phones**, put the menu, app, search, Assistant and account in the first row. Keep the store
  below. The menu reaches the organization, app and store controls with one more tap.
- **An entry with its own pages lists them below it** while that part of the app is open.
- **Tabs below the title split one page into views.** An app shown inside another app's menu also uses
  them for its own pages. Tabs never repeat the menu.
- **One `h1`.** The frame draws it from `title`. A page inside the frame drops its own title and its
  outer padding.
- **Attention counts each open item once.** Use `summarizeAttention`. A suggestion is never counted.
  When an app could not be read, say so. Never show a lower number as if it were complete.
- **Set the theme on `html`.** Set `data-ds-mode` to `light` or `dark` there. Full-screen side
  panels and dialogs render in `body`, outside the app wrapper. A theme on the wrapper alone
  leaves those controls in the default theme.
- **Keep the page white and the menu one step darker.** Use `--ds-ground` for the page, `--ds-rail`
  for the menu, `--ds-hover` for a pointer and `--ds-selected` for the current row. Dark mode uses
  neutral greys for surfaces, lines and text. Keep brown out of dark mode.
- **Give one action the filled button.** The default is ink with a white label. Dark mode reverses
  the pair. Use `--ds-edge` for outline buttons and `--ds-line-strong` for fields. Leave a 2 px gap
  around keyboard focus and draw a 2 px ring. At a scroll edge, keep the gap and ring inside the row.
- Let button labels wrap between words. Keep enough room for the longest word. A height
  utility can make a button more compact. On phones and touch screens, CSS adds 4 px above and below
  each `Button`, giving a 32 px button a 40 px touch target. Keep at least 8 px between rows so
  wrapped buttons and fields that appear later have separate targets without measuring the page.
  Icon-only buttons are at least 44 px wide. Give each one an accessible name. Text buttons
  keep their width. In tables the target is the visible button, even for icons.
  The frame’s own top bar actions keep a 44 px touch target.
- **Use ink for controls.** The `ink` and legacy `teal` presets use the default colors. Reserve
  `--ds-chart-teal` for charts. Give links in running text an underline.
- **Use `AppIcon` for apps.** Each glyph uses ink on a soft grey tile. Other companies keep their
  own logos and colors.
- **Call the assistant “Assistant”.** Use `AssistantBadge` from the frame or UI entry point.
  It draws a blue arch with an A. Dark mode uses light blue with a dark letter. Use `decorative`
  beside the name or in a named button. On its own it announces “Assistant”. Keep the panel and
  suggestions neutral. The 56 px panel head uses the 20 px badge and grows with longer text.
  Label the submit button “Ask”.
- **Reserve blue for the assistant.** Use `Badge tone="agent"` for “Reply ready” and `info`
  for a grey information dot. People and other agents keep neutral initials.
- **Use the component defaults for text.** Page and dialog titles use 18 px on 24 px.
  Panel titles use 14 px on 20 px. Buttons use 13 px on 18 px in a 32 px control.
  Page tabs use 14 px text with a 13 px count. Use 6 px between a field label and its input.
  Figures in `MetricStrip` and `KpiCard` use 24 px on 30 px.
- **Pair a 6 px dot with plain words for a state.** Use `Badge` with `idle`, `info`, `ok`, `warn`, `bad` or `err`.
  Use `bad` for a red dot with plain words. Only `err` (late or failed) gets red words. A deadline still ahead gets an amber dot.
  Use `neutral` or `accent` for tags. Color alone never explains a state.
- **One name per thing.** On screen say "organization" and "store", not "workspace" or "tenant". App
  names come from Console's data, never from the slug.
- **Buttons say what they do**, such as "Refund and send reply". Copy uses sentence case and plain
  words.
- **Every page has its other states**: loading, nothing yet, no match for a filter, no access, not
  available. "Nothing yet" and "no match" are different sentences, and "nothing yet" names the next step.

## Build a page

Import page parts from `@archwayai/ui/ui`. Load the shared styles once. Include the package in the
app's Tailwind scan. See [the running examples](examples/parts/README.md).

### Lists and details

- Use `TabsList variant="page"` for views within a page. Put a number in `TabsTrigger count`.
  Keep the segmented default for a compact choice. Use `AppFrame.tabs` for links between pages.
- Above the list, use `FilterChips` for one choice and `MetricStrip` for related numbers.
  Tell people whether the numbers cover this page or all matching records.
- Wrap the chips in `ListControls`. Supply the search field's `label`, `query` and `onSearch`.
  Pass existing filter controls in `filters` to open them in a panel. Each entry in
  `appliedFilters` has an `id`, a `label` and an `onRemove` callback.
- For server pages, render `TablePagination` below the table. Pass `offset` (zero based),
  `rowCount` (visible rows), `total` (all matches), `pageSize`, `loading` and `onOffsetChange`.
  Supply `pageSizes` and `onPageSizeChange` together to offer a choice. The app resets the offset
  on size or filter changes and handles requests. Use `listState` from `@archwayai/ui/helpers`
  for the initial loading, empty, filtered, failed and ready cases.
- Give `DataTable` a label, stable row IDs and columns. Add a second line with `detail`.
  Single lines start at 52 px and two lines at 60 px. Longer text can grow. A `Card` supplies
  the outside border when the table sits inside one.
- Use `rowHref` for a record link or `onOpen` for a panel. Put independent actions in `rowActions`.
  Mark the phone columns with `primary`, `secondary`, `value` and `state`. Choose one per position.
  Keep other details in the record. With no marks the first four columns fill these positions.
- Tables with up to four data columns keep their columns down to 28.75rem (460 px at
  default text size). For a wider table, pass `compactColumns={['rating', 'review', 'customer', 'date']}`
  to choose the IDs to keep at 55rem and below. The table keeps their original order and
  always includes the record opener. Selection and actions remain available. Below 28.75rem,
  or if more than four data columns remain at 55rem and below, the phone layout takes over.
- Add a comparator to make a column sortable. For server sorting, pass
  `onSort={({ id, direction }) => …}` to `DataTable`. Request the matching page and supply
  its rows in order. The direction is `ascending` or `descending`. Without this callback the
  comparator sorts only the loaded rows. The table says “Sorts the loaded rows” when the list
  is partial. Show more appends to the same list. Set `total` to the matching count.
  Pass `loading`, `empty`, `nothing` or `failed` as the table state and offer a retry when possible.
- Pass `selectionActions` to work on checked rows on this page. Change `pageKey` on a new page
  or filter to clear local checks. Keep the key for Show more. To carry IDs between pages,
  own `selection.ids` and `selection.onChange` and put the full count and actions outside the table.
  The header checkbox only changes the visible page.
- The page's primary button becomes outlined beside an open panel or Assistant. Set
  `keepPrimaryOnPanel` on `AppFrame` to keep it filled when the page action remains primary.
  A modal dialog still takes precedence.
- Mount `SidePanel` anywhere in the page while a record is open. The frame makes space beside
  the page. The original `AppFrame.panel` slot also works. Without a frame, such as inside Shopify,
  the panel opens as a full-screen modal at every width. Give it a record title, body,
  optional footer and an `onClose` that removes it. Keep the opener mounted for focus return.
  Pass `subtitle` for a second line such as an order reference. It describes the panel for
  screen readers and leaves the title as the panel name.
  Pass `recordKey` when switching records in the same panel. Resolving a title keeps focus
  where the user left it. The list remains interactive beside the panel. On a phone, Back
  returns to the list. There is one panel position. Filter covers the open record and
  closing Filter brings that same record back. A full-screen panel uses the shared dialog
  primitives, so a select list or confirmation inside it can open above it.
- Use `Disclosure` for extra details. Pass a short `summary` and the content as children.
  The arrow stands before the words, so the summary needs no icon of its own.
  Native details properties, including `open` and `onToggle`, work as usual.
- Give a card with a heading a `CardHeader` with a `CardTitle`. The title uses 14 px medium
  text on a 20 px line. Put an optional `CardDescription` on a second line. The header adds
  12 px above and below, 16 px on both sides and a full-width rule. A table or list of rows
  follows it directly, without `CardContent`.
- Place `Facts` and `History` directly inside `CardContent` with the same horizontal padding as
  `CardHeader`. `ExecutiveAwarenessList` supplies its own card title and accepts a `linkLabel` for
  read-only links such as Open.
- Use `Facts` for label and value pairs. Send `History` events newest first with a person
  and a readable time. Add an ISO date or timestamp when available.

### Table options

Give DataTable an `initialSort` such as `{id:'date', direction:'descending'}` with
`onSort` to preserve server order. Use `phone:'extra'` for each additional column
that needs its own line below the main cells. Explicit table roles preserve grid row semantics.
Return `<EditableCell label="Note" value={row.note} onSave={saveNote} />` from a
non-opener cell. Update the row on success. Reject with a user-facing Error to keep the draft.
Enter saves and Escape cancels. Both return focus to the edit button. If saving removes
that row, focus returns to the table. Composition keys leave edits alone and a pending save
ignores repeat submissions and Escape. Supply `labels={{edit:'Change',save:'Apply',cancel:'Keep',error:'Try again.'}}`
to set the controls and fallback error. On phones an extra cell shows its column label.

### Expandable rows and totals

Set `rowExpansion={row => ({ rows: row.items })}` for read-only children, or return
`{ content: <Steps … /> }` for a full-width detail. Return `null` for a leaf. Use stable
IDs for parents and siblings. Enter or Space toggles the arrow. Sorting, selection and
pagination count the parents. Supply `totals={{ scope: 'page', cells: { units: 20 } }}`
for the rows shown or `scope: 'all'` for the whole result. The app computes these figures.

Return two short buttons or links together from `rowActions`, for example Edit item and
Save copy in a fragment. The table gives the pair more room on a wide screen. On a phone
they get a separate line and wrap between actions. Set `--aui-table-actions-width` on the
table parent to reserve a specific column width for longer labels.

### Loading in place

Keep the tabs, search and filters mounted above the table. Pass the same columns with
`state="loading" loadingRows={10}` to reserve ten records. The header stays visible, the
placeholders use the real phone positions and a single status announces loading.
With no rows, Select all is unchecked and disabled.
Omit `loadingRows` for the original generic placeholder.

### Row shortcuts

Opt in with `<DataTable keyboardNavigation … />`. Tab to a row, move with J or Down and
K or Up, press X to toggle selection, or Enter to open the record (or expand it when
there is no opener). Controls inside rows keep their usual keys. A single live status
announces the selected count, including selected IDs on other pages. If the focused
row disappears, focus moves to the next row, the previous one at the end, or the
table when there are no rows left.

### Phone panel focus

In the panel example, open an order on a phone. While `<SidePanel title="Order" onClose={close}>`
covers the list, the app behind it is inert. Tab stays inside, including menus opened
from the panel. Escape closes the panel and returns to the opener. A wide split view
keeps both areas available.

### Reorder a list

Use `<ReorderableList label="Menu" items={links} getId={link => link.id} getLabel={link => link.title} onReorder={setLinks} />`.
Supply stable unique IDs and update the order in the callback. Use `renderItem` for
custom content. Drag the grip onto another row, or use Move up and Move down. The item
keeps focus and its new position is announced. At the ends the unavailable direction
stays focusable so a keyboard user can reverse direction.

### Forms and feedback

- Use `LonePage` for sign-in or one question. Supply the person's email when known and one
  heading in the page body. For a longer form, pass numbered stages to `Steps` with `current`
  starting at one.
- Give each `SettingRow` a visible label. Match `htmlFor` to the field ID. For a second line,
  point the field's `aria-describedby` at the ID followed by `-description`. Use a `Switch` for
  an on/off setting, `SelectField` for a list, `Textarea` for longer text and `RadioGroup` for
  visible choices under a legend.
- Put `UnsavedChanges` in `AppFrame.actions.content`. Keep the draft and saved values in the app.
  Pass only changed fields with their before and after text. Restore the saved values on discard.
  Reject a failed save to keep the review open. On success, update the saved values.
  See [Guard unsaved edits](#guard-unsaved-edits) for links, tabs and browser history.
- Put confirm and cancel buttons in `DialogFooter`, the last part of the dialog. It draws the gray
  band under the buttons, so it needs no border or background. Use one short `Toast` for a saved result.
  Give an `EmptyState` a useful next action.
- Use `CodeBlock` for repeatable instructions. Use `SecretOnce` for a newly issued key.
  Supply a client-side `reveal` callback and clear the app's copy on dismissal. The server
  must enforce one-time access across reloads. Try again repeats a failed load. After a
  successful load, Escape, Close and a click outside ask before hiding an uncopied key.
  Done always hides it.

### Guard unsaved edits

Give `UnsavedChanges` a `leaveDialog={{ description: 'Your note will be lost.' }}`.
It asks “Leave without saving?” with Stay here and Leave. Override `title`, `stayLabel`
or `leaveLabel` for local wording. When several forms have edits, the page asks once.
Stay here keeps every draft. Leave calls every edited form's `onDiscard` before continuing.
Reset each draft there. If the button that asked remains on the page, it regains focus.

Use `onNavigate` to route same-origin links. It receives the path, query and fragment,
including any base path. Remove that prefix once if the router adds it automatically.
Without a handler the browser loads the address. For controlled tabs and commands use
`ref.current?.requestLeave(() => setTab(next))`. Links to sections of the same page and
history moves between those sections leave drafts alone.

For Back and Forward within a document, the guard can ask only when the browser sends a
cancellable Navigation API event. Leave resumes the original entry with `navigation.traverseTo`.
If someone presses Back again while the question is open, the browser can force the second
Back to leave the page. Unsaved edits can be lost. Where cancellation is unavailable, use
the router's blocker with the same handle. Closing the window or reloading uses the browser's
own warning and wording.

### A single place for feedback

Wrap the app once in `<ToastProvider>`. Inside it, call `const show = useToast()`, then
`show({ title: 'Order archived', actionLabel: 'Undo', onAction: restore })`.
The latest message replaces the previous one in one polite status region. Hover or focus
keeps it open. The four-second timer restarts when both leave. Set `durationMs: 0` for
manual dismissal. The provider puts the status region directly in `document.body`, above
phone panels and dialogs. Tab reaches Undo. Using it once returns focus to the control
that raised the message. Escape closes an open dialog and leaves the message in place.
Set `--aui-toast-clearance` on `html` or `body` for a taller bottom action bar. Set theme
variables there too if they normally live inside the app. Standalone `Toast` still works.

### Reveal a field error

Use `<Disclosure summary="Delivery address" openOnError>` around the fields.
It opens on a native validation failure or a field marked `aria-invalid="true"`,
including errors added after a save. Clearing the error leaves the section open.
Omit `openOnError` to keep manual control.

### Decline reasons

On DeclineReasonPicker set `labels={{title:'Reason', hint:'', submit:'Decline'}}`.
Override section, group, placeholder, note and cancel the same way. Pass
`options={[{code:'timing_only', label:'Too late', learningHint:'Try earlier'}]}` to
choose the reasons and their wording. Reserve `submitVariant="danger"` for the final decision.

### Account access

Set `labels={{bindings:'What it can use', assignments:'Who has it', add:'Add account', slug:'Address name', save:'Apply'}}`
on ConnectProfilePanel or ConnectProfileDrawer. Omitted labels keep their defaults.
Set editDescription and editFooter for custom revision wording. Keep warnings accurate.

### Shop preview

`<DevicePreview title="Shop preview" srcDoc={html} />` displays the HTML the app renders.
Desktop and Phone switch the sandboxed frame between 1440 and 390 CSS pixels.
The preview scales down to fit its container while media queries still see the device
width. Supply `desktopWidth`, `phoneWidth` or `height` for different dimensions.
Use positive pixel values. Scripts and form submissions are disabled.

### Charts

Pass `Chart` a label and nonnegative points. Use `bars` for comparisons, `line` for a series
and `share` for fractions of one, or pass the total as `max` for counts. The same `formatValue`
supplies hover and focus readings and the screen-reader table. Pass `value: null` for a gap.
`ChartPoint.value` stays numeric for readers. `ChartProps.data` accepts `ChartReading` with a
number or null. Null and all non-finite values, including NaN and either infinity, break the line, show
“No data” and contribute no height to the chart. Tab enters the chart once.
Arrow keys move between points. Home and End jump to the first and last.

### Range of a result

`<RangePlot low={-2} middle={1} high={4} formatValue={n => n + '%'} />` draws the
interval, a dot for the estimate and a dashed line at zero. The accessible name includes
all three numbers. Supply a common `extent` at least as large as every absolute value
to compare several results. Missing, non-finite or out-of-order values draw no plot.

## Put an app in the frame

1. **Sign in.** Add `createConsoleSignIn` on the app's server. The access token stays there. It is
   never in a page, an address or a log. Archway registers the app in Console once. The session ends
   with its token, so keep a person's unsaved work before you send them to sign in again. Sign out is
   a form that posts to `signOut`.
2. **Read the frame data** with `fetchConsoleFrame`, on the server. It answers null on any failure.
   Turn that null into `'unavailable'`.
3. **Draw `AppFrame`** around the page. Import `styles.css` and `shell.css`. Start `console` at
   `'loading'`, not `'none'`, so the page and tools stay in place while names resolve. Join `links` to your Console
   address. Leave `apps[].url` as it is.
4. **Remove the old frame**: its header, sidebar, organization switcher, sign-out button and page titles.
5. **Set the store.** Pass `kind: 'fixed'` for an app with one store. An app that works without a store
   offers `'none'` or `'all'`. The token decides which store a person may use, never the address.
6. **Report attention items** in the `archway.console-attention.v1` format, if work in the app can wait
   for a person.

An app that runs independently passes `console="none"`, its own sign-in, `appHome` and its local
store. The frame makes no Console request. If an expected Console connection fails, pass
`'unavailable'` and optionally `onRetryConsole`. Keep the page mounted under the notice.

The options and one full example are in the README, under "App frame". `examples/frame` in this
repository runs every case.

### In-app navigation

Give `AppFrame` the router's `LinkComponent`. Tables and other page links inherit it,
including inside panels. Outside a frame, or to override it, pass `LinkComponent` directly.
Forward the anchor props, including `href`, its children and accessibility attributes. The
primary cell names a row link unless you supply `rowLabel`. Empty states, navigation items,
product cards, evidence, decision cards, domain batches and awareness lists accept the same
adapter. Tabs and pagination use callbacks.
Closing a side panel returns focus only if it was still in that panel.

### Independent search results

For several app sources pass `search={{label:'Find', groups:[{heading:'Orders', onSearchApp:findOrders}, {heading:'People', onSearchApp:findPeople}]}}`.
Each provider gets the query and abort signal. Return an empty list for no matches and reject
on failure. Keyboard selection stays on the first available result or the chosen row as other
groups arrive. Group headings name the options. Retry runs just the failed group. When every
group fails the dialog says “Search failed.”

### Frame feedback

Use `AppFrame.notice={{text:'Some apps could not be loaded', action:{label:'Retry', onSelect:reload}}}`.
The app notice and its action stay visible alongside a Console outage. Give a store `disabledReason:'Paused'` to explain why
it cannot be chosen. Set `hideUnreadText` on AppFrame or ArchwayMenu to omit missing count
messages. Keep lower bounds on partial counts. Use `countLabel:'14 open items'` alongside
`count:14` on navigation items, pages, back links or phone approvals for hover and speech.
For a lower bound add `countAtLeast: true`. The same example shows “14+” and reads
“at least 14 open items”.

Keep `max(0.25rem, 4px)` of padding inside the clipped line plot so the keyboard
outline fits even with small root text. A reading between gaps keeps its dot visible.

### Menu icons

Use `icon:'search'` for a page that finds records, `icon:'pencil'` for editing, `icon:'lock'` for access and `icon:'dollar'` for
dollar amounts. Keep the text label beside the icon.

## What the frame cannot do yet

The frame cannot change the sign-in token. Apps must authorize organization and store changes.
Leave `onSwitchOrg` out when the app cannot switch. Keep using the standalone `ArchwayMenu` where
a previous integration owns the trigger. Its `notice` and `busy` props keep retries in place.

An app that opens inside another platform's admin, such as Shopify's, draws no frame there. That admin
already has a menu.

## Check before you call it done

- 1440, 768, 390 and 320 px wide, light and dark, and text at 200%.
- Console answering late, failing, and answering with no stores. Keep the bar stable and preserve
  the page, focus and typed input. A failure notice may move content down.
- An owner, a member, a person with no organization, and a person who is signed out.
- Keyboard only: open and close each menu, and focus returns to its button.
- The first paint is no slower than before, measured on a production build.
- Look at the pictures as well as the test results.

## Each app's own `DESIGN.md`

Keep it under a page. Link it from `AGENTS.md`, or from the README when there is no `AGENTS.md`.

- **Today**: what the app has now and the date you checked. Say plainly what is missing. Do not describe
  a frame the app does not have yet.
- **Where it is in the code**: the frame, the sign-in, the store choice, the attention report.
- **The design for this app**: what the design asks here and not of every app. Keep it apart from Today,
  and mark what is not confirmed. A rule that would help every app belongs in this file instead.
- **How to run it** and look at it.

Change it in the same pull request as the screens.
