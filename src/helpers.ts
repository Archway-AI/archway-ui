/**
 * Pure, React-free, Server-Component-safe navigation and display helpers for `@archwayai/ui`.
 */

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
