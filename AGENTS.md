# AGENTS.md — archway-ui

Canonical Apache-2.0 source repository for `@archwayai/ui` (Archway New v3 design tokens, Server-Component-safe helpers, clean-room Radix App Shell, CSP-safe pre-paint persistence, core primitives, agent-first Decision UI components, and Connect custody & canary UI primitives).

## Rules

1. **Apache-2.0 clean-room only.** Never copy proprietary UI kits or introduce non-Apache-compatible dependencies. Keep `LICENSE`, `NOTICE`, `README.md`, and `CHANGELOG.md` in `package.json` `files`.
2. **Server-Component boundary.** Pure, React-free helpers belong in `src/helpers.ts` (`@archwayai/ui/helpers`). Client interactive components live in `'use client'` modules (`ui.tsx`, `shell.tsx`, `decision.tsx`, `connect.tsx`, `commerce.tsx`).
3. **Zero-import persistence contract.** `src/persistence.ts` must remain zero-import pure JS string constants with matching base64 SHA-256 hashes (`dist/persistence.js` must end with `;` for build-time `vm` extractors).
4. **Fail-closed disclosure, Connect custody safety, & read-only executive brief.** `EvidenceThumb` (`omit_link_only`) must never render an `<img>` tag, `ExecutiveAwarenessList` must remain strictly read-only (no approval buttons), `src/helpers.ts` (`isSafeConnectHttpsUrl` / `normalizeSafeConnectUrl`) and `ConnectRecoveryBanner` must reject non-HTTPS / unsafe URLs fail-closed, and `ConnectBotKeyCard` must keep secrets masked by default in SSR and client renders.
5. **React 19 strict hooks & `rem` zoom safety.** Never call `setState` synchronously inside effects (`eslint-plugin-react-hooks` enforced at `--max-warnings=0`). Keep `styles/shell.css` `rem`-scaled for 320px / 200% zoom compliance.
6. **Publishing is operator-gated (OIDC Trusted Publishing).** Do not run `npm publish` or push release tags without explicit operator authorization. `.github/workflows/release.yml` publishes via tokenless GitHub Actions OIDC (`id-token: write`, intentionally omitting `registry-url` from `actions/setup-node` so npm 11 uses OIDC provenance cleanly).

## Verification

Run before pushing:

```bash
pnpm verify
```

This runs `pnpm build`, `pnpm typecheck`, `pnpm lint`, `pnpm format:check`, `pnpm test`, and `npm pack --dry-run`.
