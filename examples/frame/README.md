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
`attention=0`, `incomplete=1`, `open=apps`, `open=store` or `open=assistant`.
