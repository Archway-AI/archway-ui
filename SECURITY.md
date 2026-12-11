# Security Policy

## Reporting a Vulnerability

Please report security issues privately rather than opening a public GitHub issue:

- **GitHub Private Vulnerability Reporting:** Use the _Security → Advisories → Report a vulnerability_ flow on `Archway-AI/archway-ui`.
- **Email:** `security@archwayai.com`

We aim to acknowledge reports within 2 business days and provide a remediation timeline once reproduced.

## Security-Sensitive Invariants

- **Strict CSP pre-paint scripts (`@archwayai/ui/persistence`):** Pre-paint script strings and their exported SHA-256 hashes (`sidebarPrePaintScriptSha256`, `themePrePaintScriptSha256`) are verified in CI so hosts can enforce strict `script-src` policies without `'unsafe-inline'`.
- **Fail-closed evidence rendering (`EvidenceThumb`):** `mode="omit_link_only"` refuses to render any `<img>` element to prevent inadvertent sensitive-media exposure.
- **Minimal browser storage:** The shell persists only two non-sensitive UI preferences (`archway-shell:sidebar` and `archway-shell:theme`) in `localStorage`.
