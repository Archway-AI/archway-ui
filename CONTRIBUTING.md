# Contributing to @archwayai/ui

## Requirements

- Node.js `>=22.6.0` (Node 24 LTS recommended)
- pnpm `>=10.0.0`

## Local workflow

```bash
pnpm install --frozen-lockfile
pnpm verify
```

`pnpm verify` must pass with zero warnings before opening a pull request. See `package.json` for the checks it runs.

The Node 24 CI job also runs the browser checks. After `pnpm verify` builds the package, run
`pnpm exec playwright install --only-shell chromium` once, then `pnpm run test:browser`.
It runs the frame and page examples in order, using bundled fonts and two temporary loopback
servers. A failed check, a browser exception or a timeout fails the command.

## Clean-room and licensing policy

All contributions are licensed under the [Apache License 2.0](./LICENSE). Do not submit proprietary, non-Apache-compatible, or commercial kit code. Every runtime dependency must be compatible with Apache-2.0 (such as MIT, BSD, ISC, or Apache-2.0).

See [AGENTS.md](./AGENTS.md) for package invariants and release rules.
