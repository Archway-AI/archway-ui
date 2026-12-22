# Agent rules for archway-ui

Canonical Apache-2.0 source repository for `@archwayai/ui` (Archway New v3 design tokens, Server-Component-safe helpers, clean-room Radix App Shell, CSP-safe pre-paint persistence, core UI components, Decision UI components, and Connect custody and canary components).

## Rules

1. **Apache-2.0 clean-room only.** Never copy proprietary UI kits or introduce non-Apache-compatible dependencies. Keep `LICENSE`, `NOTICE`, `README.md`, `DESIGN.md`, and `CHANGELOG.md` in `package.json` `files`.
2. **Server-Component boundary.** Put pure, React-free helpers in `src/helpers.ts` (`@archwayai/ui/helpers`). Keep interactive client components in `'use client'` modules (`ui.tsx`, `shell.tsx`, `decision.tsx`, `connect.tsx`, `commerce.tsx`, `frame.tsx`).
3. **Zero-import persistence contract.** Keep `src/persistence.ts` as zero-import pure JS string constants with matching base64 SHA-256 hashes (`dist/persistence.js` must end with `;` for build-time `vm` extractors).
4. **Fail-closed disclosure, Connect custody safety, and read-only executive brief.** `EvidenceThumb` (`omit_link_only`) must never render an `<img>` tag, `ExecutiveAwarenessList` must remain read-only with no approval buttons, `isSafeConnectHttpsUrl`, `normalizeSafeConnectUrl`, and `ConnectRecoveryBanner` must reject non-HTTPS and unsafe URLs fail-closed, and `ConnectBotKeyCard` must keep secrets masked by default in SSR and client renders.
5. **Zoom safety.** Keep `styles/shell.css` `rem`-scaled for 320px and 200% zoom compliance.
6. **Operator-gated publishing.** Do not run `npm publish` or push release tags without explicit operator authorization. `.github/workflows/release.yml` publishes via tokenless GitHub Actions OIDC (`id-token: write`, intentionally omitting `registry-url` from `actions/setup-node` so npm 11 uses OIDC provenance).

## Design

[DESIGN.md](DESIGN.md) says how an app uses the frame, the sign-in and the shared rules. Every app follows it, so change it in the same pull request as a change to `AppFrame`.

## Verification

Run `pnpm verify` before pushing.
