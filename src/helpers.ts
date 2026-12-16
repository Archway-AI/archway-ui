/**
 * Pure, React-free, Server-Component-safe navigation and display helpers for `@archwayai/ui`.
 */

export * from './connect-catalog.js'
export * from './connect-icons.js'

export interface ShellNavChild {
  readonly id: string
  readonly label: string
  readonly href: string
}

export interface ShellNavItem {
  readonly id: string
  readonly label: string
  readonly href: string
  readonly icon?: string | undefined
  readonly badge?: string | number | undefined
  children?: ShellNavChild[] | undefined
}

export interface ShellNavGroup {
  readonly group: string
  items: ShellNavItem[]
}

function normalizePath(path: string): string {
  const clean = path.split(/[?#]/)[0] ?? '/'
  if (clean.length > 1 && clean.endsWith('/')) return clean.slice(0, -1)
  return clean || '/'
}

export function initialsOf(name: string): string {
  const parts = name
    .trim()
    .split(/\s+/)
    .filter((p) => p.length > 0)
  if (parts.length === 0) return '?'
  if (parts.length === 1) return parts[0]!.slice(0, 2).toUpperCase()
  return `${parts[0]![0] ?? ''}${parts[parts.length - 1]![0] ?? ''}`.toUpperCase()
}

export function isCurrent(href: string, currentPath: string): boolean {
  return normalizePath(href) === normalizePath(currentPath)
}

export function isWithin(href: string, currentPath: string): boolean {
  const base = normalizePath(href)
  const curr = normalizePath(currentPath)
  if (base === '/') return curr === '/'
  return curr === base || curr.startsWith(`${base}/`)
}

export function findActiveEntry(
  nav: readonly ShellNavGroup[],
  currentPath: string,
  options?: { readonly homeHref?: string }
): ShellNavItem | undefined {
  const curr = normalizePath(currentPath)
  let best: { item: ShellNavItem; len: number } | undefined

  for (const group of nav) {
    for (const item of group.items) {
      for (const child of item.children ?? []) {
        const base = normalizePath(child.href)
        if (isWithin(base, curr) && (!best || base.length > best.len)) {
          best = { item: { id: child.id, label: child.label, href: child.href }, len: base.length }
        }
      }
      const base = normalizePath(item.href)
      const isHome = options?.homeHref && normalizePath(options.homeHref) === base
      const matches = isHome ? curr === base : isWithin(base, curr)
      if (matches && (!best || base.length > best.len)) {
        best = { item, len: base.length }
      }
    }
  }
  return best?.item
}

const CONNECT_URL_MAX_LENGTH = 2048
const CANONICAL_HTTPS_START_RE = /^https:\/\/[^/?#@]/i
const RAW_USERINFO_RE = /^https:\/\/[^/?#]*@/i
const DNS_LABEL_RE = /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/
const ALPHA_TLD_RE = /^[a-z]{2,63}$/

function hasForbiddenConnectUrlChar(rawUrl: string): boolean {
  for (let i = 0; i < rawUrl.length; i += 1) {
    const code = rawUrl.charCodeAt(i)
    // Require printable ASCII only (0x21-0x7e) and reject backslash (0x5c).
    // Eliminates ASCII/Unicode whitespace, C0/C1 controls, bidi/zero-width chars, and raw IDN homographs.
    if (code <= 0x20 || code >= 0x7f || code === 0x5c) return true
  }
  return false
}

function isBlockedConnectHost(hostname: string): boolean {
  if (!hostname || hostname.length > 253) return true
  if (hostname.startsWith('.') || hostname.endsWith('.')) return true
  if (hostname.startsWith('[') || hostname.includes(':')) return true

  const host = hostname.toLowerCase()
  if (
    host === 'localhost' ||
    host.endsWith('.localhost') ||
    host.endsWith('.local') ||
    host.endsWith('.internal') ||
    host.endsWith('.localdomain') ||
    host.endsWith('.arpa')
  ) {
    return true
  }

  const labels = host.split('.')
  if (labels.length < 2) return true
  for (const label of labels) {
    if (!DNS_LABEL_RE.test(label)) return true
    // Reject punycode labels to prevent IDN homograph phishing on OAuth recovery links.
    if (label.startsWith('xn--')) return true
  }

  // Alphabetic TLD excludes all dotted-quad / shorthand IPv4 literals as well as invalid TLDs.
  const tld = labels[labels.length - 1] ?? ''
  return !ALPHA_TLD_RE.test(tld)
}

/**
 * Fail-closed validator for Archway Connect control-plane and OAuth recovery URLs.
 *
 * Accepts only canonical printable-ASCII `https://` URLs targeting valid public DNS hostnames
 * with zero userinfo, fragments, port `0`, backslashes, or non-ASCII / homograph characters.
 * Blocks `javascript:`, `data:`, `http:`, localhost/internal domains, trailing-dot hosts,
 * punycode labels, and raw IPv4/IPv6 literals before any `<a href>` is rendered.
 */
export function isSafeConnectHttpsUrl(rawUrl: string): boolean {
  return normalizeSafeConnectUrl(rawUrl) !== undefined
}

/**
 * Returns the canonical serialized HTTPS URL if `rawUrl` passes fail-closed Connect URL
 * validation, or `undefined` when absent or unsafe.
 */
export function normalizeSafeConnectUrl(rawUrl: string | undefined): string | undefined {
  if (typeof rawUrl !== 'string') return undefined
  if (rawUrl.length === 0 || rawUrl.length > CONNECT_URL_MAX_LENGTH) return undefined
  if (hasForbiddenConnectUrlChar(rawUrl) || rawUrl.includes('#')) return undefined
  if (!CANONICAL_HTTPS_START_RE.test(rawUrl) || RAW_USERINFO_RE.test(rawUrl)) return undefined

  let parsed: URL
  try {
    parsed = new URL(rawUrl)
  } catch {
    return undefined
  }
  if (parsed.protocol !== 'https:') return undefined
  if (parsed.username || parsed.password) return undefined
  if (parsed.port === '0' || parsed.hash) return undefined
  if (isBlockedConnectHost(parsed.hostname)) return undefined
  return parsed.href
}

export function clampQuantity(value: number, min = 1, max = 99): number {
  const safeMin = Number.isFinite(min) ? Math.trunc(min) : 1
  const safeMax = Number.isFinite(max) ? Math.max(safeMin, Math.trunc(max)) : Math.max(safeMin, 99)
  if (!Number.isFinite(value)) return safeMin
  const truncated = Math.trunc(value)
  if (truncated < safeMin) return safeMin
  if (truncated > safeMax) return safeMax
  return truncated
}

export function isSafeNavigationHref(rawHref: string | undefined): boolean {
  if (typeof rawHref !== 'string') return false
  const trimmed = rawHref.trim()
  if (trimmed.length === 0 || trimmed !== rawHref) return false
  for (let i = 0; i < trimmed.length; i += 1) {
    const code = trimmed.charCodeAt(i)
    if (code <= 0x20 || code === 0x7f || code === 0x5c) return false
  }
  if (trimmed.startsWith('/')) {
    return !trimmed.startsWith('//')
  }
  try {
    const parsed = new URL(trimmed)
    return parsed.protocol === 'https:' || parsed.protocol === 'http:'
  } catch {
    return false
  }
}

export function formatRatingAriaLabel(rating: number, max = 5, count?: number): string {
  const safeMax = Number.isFinite(max) && max > 0 ? Math.trunc(max) : 5
  const clamped = Number.isFinite(rating) ? Math.min(safeMax, Math.max(0, rating)) : 0
  const displayRating = Number.isInteger(clamped)
    ? String(clamped)
    : Number(clamped.toFixed(1)).toString()
  const base = `${displayRating} out of ${safeMax} stars`
  if (typeof count === 'number' && Number.isFinite(count) && count >= 0) {
    const rounded = Math.trunc(count)
    return `${base} based on ${rounded} ${rounded === 1 ? 'review' : 'reviews'}`
  }
  return base
}
