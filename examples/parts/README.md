# Page parts

From the package root run `pnpm build`. Point `TAILWIND_PROJECT` at a local app that already
resolves Tailwind v4, PostCSS and `@tailwindcss/postcss`, then run `node examples/parts/server.mjs`.
The example uses that app's compiler and the built UI package. It listens on loopback at port
4113 by default. Set `PORT` to change the port. Optionally set `EXAMPLE_FONT` and `EXAMPLE_MONO`
to local Instrument Sans and Geist Mono font files.

Open [the example list](http://127.0.0.1:4113/) or [run browser checks](http://127.0.0.1:4113/check).
Add `mode=dark` to an example's query string to view dark mode. The checks exercise selection,
sorting, panel focus, unsaved text, one-time display, keyboard readings, chart tables and reflow
at normal and double text size. Repeat with reduced motion enabled.

- [Orders](http://127.0.0.1:4113/orders) uses filters, tabs, counts, selection and Show more.
  [Recent orders](http://127.0.0.1:4113/orders?state=simple) keeps the selection between pages.
- [Receipts](http://127.0.0.1:4113/receipts) opens a record beside the list or in a full phone view.
- [Customer account](http://127.0.0.1:4113/settings) starts with a change to review and a phone preview.

All records, sign-in responses and keys are examples. Changes stay in the current page.
