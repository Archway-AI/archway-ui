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
| `/review`       | A detail page with a back link and one primary |
| `/home`         | Home, with the attention list                  |

The desktop layout of Home, with a top bar and no left column, is not included yet. `/home` uses the
same frame as an app.

Add to the address: `mode=dark`, `stores=none` or `stores=one`, `names=long`, `apps=11`,
`attention=0`, `incomplete=1` or `incomplete=all`, `open=apps`, `open=store`, `open=assistant` or `open=account`.

Add `console=none` for a page Console has not answered, `console=late` for an answer that arrives
after two seconds, or `console=failed` for one that cannot be read. These pages also say how many
times they have mounted.
