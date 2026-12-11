# Contributing to @archwayai/ui

Thank you for your interest in contributing to `@archwayai/ui`.

## Requirements

- Node.js `>=22.6.0` (Node 24 LTS recommended)
- pnpm `>=10.0.0`

## Local Workflow

```bash
pnpm install --frozen-lockfile
pnpm verify
```

`pnpm verify` must pass with zero warnings before opening a pull request:

- `pnpm build` — compiles ESM bundles, `.d.ts` declarations, CSS, and token JSON exports into `dist/`
- `pnpm typecheck` — strict TypeScript check
- `pnpm lint` — ESLint (`--max-warnings=0`, including React 19 `eslint-plugin-react-hooks`)
- `pnpm format:check` — Prettier formatting check
- `pnpm test` — `node:test` verification suite
- `npm pack --dry-run` — tarball manifest verification

## Clean-Room & Licensing Policy

All contributions are licensed under the [Apache License 2.0](./LICENSE). Do not submit proprietary, non-Apache-compatible, or third-party commercial kit code. Every runtime dependency must be compatible with Apache-2.0 (such as MIT, BSD, ISC, or Apache-2.0).

## Core Invariants

1. **Server-Component safety:** Pure utilities live in `src/helpers.ts` (`@archwayai/ui/helpers`) with zero React/DOM imports.
2. **Zero-import persistence:** `src/persistence.ts` must remain zero-import string constants with matching base64 SHA-256 digests (`dist/persistence.js` ends with `;`).
3. **Fail-closed disclosure:** `EvidenceThumb` (`omit_link_only`) never renders an `<img>` element; `ExecutiveAwarenessList` renders strictly read-only rows.
4. **Zoom accessibility:** `styles/shell.css` uses `rem` units throughout so 200% browser text scaling does not clip or overflow.
