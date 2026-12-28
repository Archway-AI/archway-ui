# App frame example

These pages use made-up data and the locally built `@archwayai/ui/frame` package. The example stays
out of the package. Run these commands at the repository root.

```bash
pnpm build
node examples/frame/server.mjs
```

The server prints its address. Set `PORT` to choose the port. Add `mode=dark` to any example to
see the dark palette.

## Open a state directly

| Address                          | What to try                                                                          |
| -------------------------------- | ------------------------------------------------------------------------------------ |
| `/inbox`                         | Follow the organization or app name home, or use its separate arrow to switch.       |
| `/inbox?console=none`            | Use Help Desk on its own. Add `stores=many` to try the app's local store list.       |
| `/inbox?console=unavailable`     | Keep working while Console is down. Try again restores the switches.                 |
| `/inbox?open=org&orgs=many`      | Find an organization. Leave off `orgs=many` for the short list.                      |
| `/inbox?open=apps`               | Find an app or open Console home. Add `org=other-1` to see a member's choices.       |
| `/inbox?open=store`              | Choose a store or all stores.                                                        |
| `/inbox?open=search`             | Browse recent records and actions.                                                   |
| `/inbox?open=search&q=moss+bowl` | Compare Help Desk with Everywhere. Use the last row to ask Assistant.                |
| `/studio/commerce?open=search`   | See how the same panel searches a different app.                                     |
| `/inbox?open=assistant`          | Ask a question beside the inbox.                                                     |
| `/inbox?open=account`            | Switch between light, dark and automatic theme.                                      |
| `/inbox?state=off`               | Open a store where Help Desk is off.                                                 |
| `/inbox?state=denied`            | Ask for access.                                                                      |
| `/inbox?state=loading`           | Check the loading rows and count-free menu.                                          |
| `/inbox?state=failed`            | Retry a failed inbox load.                                                           |
| `/inbox?draft=1&open=confirm`    | Keep the draft and change to Fieldwork EU. Choose All stores to see the reply again. |
| `/inbox?compact=1`               | On a phone, see tickets first and filters and New ticket below the list.             |
| `/inbox?open=menu`               | Open the phone menu with the organization, app and store controls.                   |

With `/inbox?draft=1`, edit the unsent reply before changing store. Add `save=failed` to see the
reply and the original store survive a failed save. Drafts live in the page for this
example and clear on a reload. With `/inbox?view=ready`, change to Fieldwork EU. The app keeps that
view because it exists there. Repeat from `/inbox?view=approval` to see the app fall back to All.

Press ⌘K or Ctrl K for search. Arrow keys move between results, Enter chooses one and Escape closes
the panel. In the inbox, press `/` to filter just the visible list. Try
`/inbox?open=search&search=slow` and replace `slow` with `loading`, `empty` or `failed`. For an
app that supplies only its own `onOpen`, try `/inbox?search=legacy`.

## Menus

Open `/studio/<slug>` for the app's first page and `/studio/<slug>/settings` for the settings
menu with a back link. Each example supplies groups to the shared frame.

| Apps                                               | Slugs                                                  |
| -------------------------------------------------- | ------------------------------------------------------ |
| Console, Commerce, Subscriptions, Reviews          | `console`, `commerce`, `subscriptions`, `reviews`      |
| Convert, Campaigns, Help Desk, CRM                 | `convert`, `campaigns`, `helpdesk`, `crm`              |
| Connections, Analytics, Automations, Action Ledger | `connections`, `attribution`, `flows`, `action-ledger` |
| Knowledge, Content, Links                          | `knowledge`, `content`, `links`                        |

## Other examples and browser checks

- `/inbox/ticket` has a list beside a detail page. `/review` has a back link and one main action.
- `/routes` has a grouped menu. Its detail page at `/routes/route` shows a store label.
- `/orders` has a menu entry with its own pages. `/reviews` embeds an app with tabs.
- `/home` has the attention list. `/menu` exercises the standalone organization menu.

Try `stores=none`, `stores=one`, `names=long`, `apps=all`, `attention=0`, `incomplete=1`
or `incomplete=all`. Use `unlisted=1` for a store missing from Console or `bare=1` to omit
approvals and the assistant.

Console is ready by default. `console=loading` holds the response. `console=late` and
`console=failed` resolve after two seconds and show how often the page mounted. Add `hold=1`
to wait for an `ex:answer` event on the window.

Open `/check` to run browser checks, including delayed answers, large text, keyboard navigation
and bar alignment between apps. The title becomes `passed` or `failed` when the checks finish.

## Host layouts and keyboard behavior

- `/canvas` grows a drawing area to the bottom of the window. `/editor` uses one full-width column
  with the side menu hidden.
- `/inbox?orgs=one` has one organization. `/inbox?switch=none` omits the switching callback.
- `/inbox?modal=1` opens a package dialog. Command K and Ctrl K must leave it in front.
- `/inbox?search=dialog` lets the app open that dialog for search. Focus the Find a ticket button,
  press the shortcut twice, then Escape. Focus should return to the original button.
- `/inbox?search=inline&open=search` counts requests from an inline callback. Type `retry` to try
  a failed request again.
