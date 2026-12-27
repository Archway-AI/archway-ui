# Page parts

From the package root run `pnpm build`, then `node examples/parts/server.mjs`. To use a local app's
Tailwind v4 and PostCSS installation instead, set `TAILWIND_PROJECT` to the app directory.
The server uses the built UI package. It listens on loopback at port
4113 by default. Set `PORT` to change the port. Optionally set `EXAMPLE_FONT` and `EXAMPLE_MONO`
to local Instrument Sans and Geist Mono font files.

Open [the example list](http://127.0.0.1:4113/) or [run browser checks](http://127.0.0.1:4113/check).
Add `mode=dark` to an example's query string to view dark mode. The checks exercise selection,
sorting, panel focus, unsaved text, one-time display, keyboard readings, chart tables and reflow
at normal and double text size. Repeat with reduced motion enabled.

- [App controls](http://127.0.0.1:4113/app-cases) shows a title badge, availability in the
  account menu and a six-column table. Open a record and narrow the window to see four columns
  beside the panel. Try `?arrows=all` and `?arrows=none` to compare the bar.
- [Orders](http://127.0.0.1:4113/orders) uses filters, tabs, counts, selection and Show more.
  [Recent orders](http://127.0.0.1:4113/orders?state=simple) keeps the selection between pages.
- [Receipts](http://127.0.0.1:4113/receipts) opens a record beside the list or in a full phone view.
- [Customer account](http://127.0.0.1:4113/settings) starts with a change to review and a phone preview.

All records, sign-in responses and keys are examples. Changes stay in the current page.
