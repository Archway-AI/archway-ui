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

- **One frame.** The Archway button, store menu, app menu, title bar, search, assistant button and
  account menu come from `AppFrame`. An app does not draw its own copy of any of them. Console has a bar
  of its own and puts `ArchwayMenu` on its organization button, so the menu is the same everywhere.
- **Keep one menu through every state.** Do not draw another while something loads, fails or changes.
  Pass `ArchwayMenu` a `notice` for what it does not have, with an action when trying again can help,
  and `busy` while a change is under way. `currentHref` names the page being shown, and a place with
  `newTab` opens in a new tab.
- **Trying again shows.** While it runs, say so in the notice and pass the same action as `disabled`:
  its row stays, keeps the keyboard and cannot be chosen twice. A second failure then changes the words
  and is announced again. When the row goes away the keyboard stays on the menu, never on an entry
  that a second Enter would choose.
- **The Archway button changes the organization or the app.** It never picks a store. The store menu
  beside the title does that, on list pages.
- **A menu or a list, plus one main column.** Side panels open when they are needed.
- **An entry with its own pages lists them below it** while that part of the app is open.
- **Tabs below the title split one page into views.** An app shown inside another app's menu also uses
  them for its own pages. Tabs never repeat the menu.
- **One `h1`.** The frame draws it from `title`. A page inside the frame drops its own title and its
  outer padding.
- **Attention counts each open item once.** Use `summarizeAttention`. A suggestion is never counted.
  When an app could not be read, say so. Never show a lower number as if it were complete.
- **Keep the page white and the menu one step darker.** Use `--ds-ground` for the page, `--ds-rail`
  for the menu, `--ds-hover` for a pointer and `--ds-selected` for the current row. Dark mode uses
  neutral greys for surfaces, lines and text. Keep brown out of dark mode.
- **Give one action the filled button.** The default is ink with a white label. Dark mode reverses
  the pair. Use `--ds-edge` for outline buttons and `--ds-line-strong` for fields. Leave a 2 px gap
  around keyboard focus and draw a 2 px ring. At a scroll edge, keep the gap and ring inside the row.
- **Use ink for controls.** The `ink` and legacy `teal` presets use the default colors. Reserve
  `--ds-chart-teal` for charts. Give links in running text an underline.
- **Use `AppIcon` for apps.** Each glyph uses ink on a soft grey tile. Other companies keep their
  own logos and colors.
- **Call the assistant “Assistant”.** The outline button shows a small blue circle with an A.
  Keep its words, panel and suggestions neutral.
- **Pair a 6 px dot with plain words for a state.** Use `Badge` with `idle`, `ok`, `warn` or `err`.
  Only a late or failed state gets red words. A deadline still ahead gets an amber dot.
  Use `neutral` or `accent` for tags. Color alone never explains a state.
- **One name per thing.** On screen say "organization" and "store", not "workspace" or "tenant". App
  names come from Console's data, never from the slug.
- **Buttons say what they do**, such as "Refund and send reply". Copy uses sentence case and plain
  words.
- **Every page has its other states**: loading, nothing yet, no match for a filter, no access, not
  available. "Nothing yet" and "no match" are different sentences, and "nothing yet" names the next step.

## Put an app in the frame

1. **Sign in.** Add `createConsoleSignIn` on the app's server. The access token stays there. It is
   never in a page, an address or a log. Archway registers the app in Console once. The session ends
   with its token, so keep a person's unsaved work before you send them to sign in again. Sign out is
   a form that posts to `signOut`.
2. **Read the frame data** with `fetchConsoleFrame`, on the server. It answers null on any failure.
   Turn that null into `'unavailable'`.
3. **Draw `AppFrame`** around the page. Import `styles.css` and `shell.css`. Start `console` at
   `'loading'`, not `'none'`, so nothing moves when the answer arrives. Join `links` to your Console
   address. Leave `apps[].url` as it is.
4. **Remove the old frame**: its header, sidebar, organization switcher, sign-out button and page titles.
5. **Set the store.** Pass `kind: 'fixed'` for an app with one store. An app that works without a store
   offers `'none'` or `'all'`. The token decides which store a person may use, never the address.
6. **Report attention items** in the `archway.console-attention.v1` format, if work in the app can wait
   for a person.

An app that also runs without Console passes `console="none"` and keeps its own sign-in.

The options and one full example are in the README, under "App frame". `examples/frame` in this
repository runs every case.

## What the frame cannot do yet

An app cannot change the organization or the store through Console's sign-in yet. The token follows what
the person chose in Console. Leave `onSwitchOrg` out, so the menu does not offer a switch that does
nothing.

An app that opens inside another platform's admin, such as Shopify's, draws no frame there. That admin
already has a menu.

## Check before you call it done

- 1440, 768, 390 and 320 px wide, light and dark, and text at 200%.
- Console answering late, failing, and answering with no stores. Nothing on the page moves, loses focus
  or mounts twice.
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
