# App frame example

Sample pages for `@archwayai/ui/frame`, with made-up data. It is not part of the package.

```bash
pnpm build
node examples/frame/server.mjs
```

The server prints its address. Set `PORT` to choose the port.

| Page            | Shows                                          |
| --------------- | ---------------------------------------------- |
| `/inbox`        | A list page with the store menu                |
| `/inbox/ticket` | A list beside a detail page                    |
| `/routes`       | A grouped menu                                 |
| `/routes/route` | A detail page with a store switch              |
| `/review`       | A detail page with a back link and one primary |
| `/orders`       | A menu with an entry's own pages below it      |
| `/reviews`      | An app inside another app's menu, with tabs    |
| `/home`         | Home, with the attention list                  |

The desktop layout of Home, with a top bar and no left column, is not included yet. `/home` uses the
same frame as an app.

Add to the address: `mode=dark`, `stores=none` or `stores=one`, `names=long`, `apps=all`,
`attention=0`, `incomplete=1` or `incomplete=all`, `open=apps`, `open=store`, `open=assistant` or
`open=account`. `unlisted=1` chooses a store Console does not list, and `bare=1` leaves out
approvals and the assistant.

`console` is `ready` unless you say otherwise. `console=loading` and `console=unavailable` stay so,
and `console=none` is an app without Console. `console=late` answers after two seconds and
`console=failed` cannot be read, and both pages say how many times they have mounted. With `hold=1`
they wait for an `ex:answer` event on the window instead of a timer.

## Browser check

Open `/check` on the running server. It loads every page at 1280, 768, 390 and 320, at 100% and 200%
text, lets the answer arrive or fail, also with no stores, an unlisted store and no tabs, and lists anything that remounted, moved, opened or changed an
open account menu. The page's title ends as `passed` or `failed`. The tests cover what a
server render shows; this covers what only a browser can.
