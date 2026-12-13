# `@archwayai/ui` — 60-Second Quickstart

A minimal, zero-auth starter demonstrating **`@archwayai/ui`**'s Server-Component-safe brand/helpers, strict CSP pre-paint persistence scripts, and agent-first human-in-the-loop Decision UI primitives (`DecisionCard`, fail-closed `EvidenceThumb`, `DeclineReasonPicker`, `AutonomyLadderBadge`, and read-only `ExecutiveAwarenessList`).

## 1. Run Locally

```bash
pnpm install
pnpm demo
```

`demo.mjs` renders the primitives with `react-dom/server`, verifies the fail-closed `EvidenceThumb` (`omit_link_only` emits zero `<img>` tags), and emits a strict `Content-Security-Policy` header pinned to the exported SHA-256 pre-paint script hashes.

## 2. Wire Strict CSP Pre-Paint Scripts in Next.js App Router

```tsx
import '@archwayai/ui/styles.css'
import '@archwayai/ui/shell.css'
import { sidebarPrePaintScript, themePrePaintScript } from '@archwayai/ui/persistence'

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themePrePaintScript }} />
        <script dangerouslySetInnerHTML={{ __html: sidebarPrePaintScript }} />
      </head>
      <body>{children}</body>
    </html>
  )
}
```

Include `'sha256-${sidebarPrePaintScriptSha256}'` and `'sha256-${themePrePaintScriptSha256}'` in your `script-src` header so no `'unsafe-inline'` directive is required.
