'use client'

import { Dialog, DropdownMenu, Slot } from 'radix-ui'
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type AnchorHTMLAttributes,
  type ButtonHTMLAttributes,
  type ComponentType,
  type HTMLAttributes,
  type ReactNode,
  type Ref,
} from 'react'
import {
  findActiveEntry,
  initialsOf,
  isCurrent,
  isSafeNavigationHref,
  isWithin,
  safeShellHref,
  type ShellNavChild,
  type ShellNavGroup,
  type ShellNavItem,
} from './helpers.js'
import { SIDEBAR_STORAGE_KEY, THEME_STORAGE_KEY } from './persistence.js'
import { cn, type ArchwayMode, type ArchwayPreset, type ArchwaySurface } from './tokens.js'

export {
  findActiveEntry,
  initialsOf,
  isCurrent,
  isWithin,
  type ShellNavChild,
  type ShellNavGroup,
  type ShellNavItem,
}

export type ArchwayShellLinkProps = AnchorHTMLAttributes<HTMLAnchorElement> & { href: string }
export type ArchwayShellLink = ComponentType<ArchwayShellLinkProps>

export interface ArchwayShellNavItem {
  readonly id: string
  readonly label: string
  readonly href: string
  readonly count?: number
  readonly icon?: ReactNode
}

export interface ArchwayAppShellProps {
  readonly productName: string
  readonly productMark?: ReactNode
  readonly nav: readonly ArchwayShellNavItem[]
  readonly activeId: string
  readonly LinkComponent?: ArchwayShellLink
  readonly statusFooter?: ReactNode
  readonly topBar?: ReactNode
  readonly mainId?: string
  readonly surface?: ArchwaySurface
  readonly preset?: ArchwayPreset
  readonly mode?: ArchwayMode
  readonly className?: string
  readonly children: ReactNode
}

function DefaultAnchor({ href, ...rest }: ArchwayShellLinkProps) {
  return <a href={safeShellHref(href)} {...rest} />
}

export function ArchwayAppShell({
  productName,
  productMark,
  nav,
  activeId,
  LinkComponent = DefaultAnchor,
  statusFooter,
  topBar,
  mainId = 'main-content',
  surface = 'app',
  preset = 'ink',
  mode = 'light',
  className,
  children,
}: ArchwayAppShellProps) {
  return (
    <div
      className={cn('aui-shell', className)}
      data-ds-theme="archway"
      data-ds-surface={surface}
      data-ds-preset={preset}
      data-ds-mode={mode}
    >
      <a className="aui-shell__skip" href={safeShellHref(`#${mainId}`)}>
        Skip to main content
      </a>
      <aside className="aui-shell__rail" aria-label="Workspace navigation">
        <div className="flex items-center gap-2.5 px-1.5 py-0.5">
          {productMark}
          <span className="text-[0.875rem] font-semibold tracking-tight text-ds-foreground">
            {productName}
          </span>
        </div>
        <nav aria-label="Primary" className="flex flex-col gap-1">
          {nav.map((item) => {
            const active = item.id === activeId
            return (
              <LinkComponent
                key={item.id}
                href={safeShellHref(item.href)}
                className="aui-shell__nav-item"
                data-active={active ? 'true' : undefined}
                aria-current={active ? 'page' : undefined}
              >
                {item.icon}
                <span>{item.label}</span>
                {typeof item.count === 'number' ? (
                  <span
                    className={cn(
                      'aui-num ml-auto text-xs',
                      active ? 'font-semibold text-ds-accent' : 'text-ds-muted'
                    )}
                  >
                    {item.count}
                  </span>
                ) : null}
              </LinkComponent>
            )
          })}
        </nav>
        {statusFooter ? (
          <div className="mt-auto border-t border-ds-line px-2 pt-3 text-xs text-ds-muted">
            {statusFooter}
          </div>
        ) : null}
      </aside>
      <div className="aui-shell__main">
        {topBar ? <header className="px-10 pt-6">{topBar}</header> : null}
        <main id={mainId} tabIndex={-1} className="flex-1 px-10 py-6">
          {children}
        </main>
      </div>
    </div>
  )
}

export interface RoleOption {
  readonly id: string
  readonly label: string
  readonly count?: number
}

export function RolePerspectiveSwitch({
  options,
  activeRoleId,
  onSelectRole,
  className,
}: {
  readonly options: readonly RoleOption[]
  readonly activeRoleId: string
  readonly onSelectRole?: (roleId: string) => void
  readonly className?: string
}) {
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([])
  const activeIdx = options.findIndex((o) => o.id === activeRoleId)
  const focusableIdx = activeIdx >= 0 ? activeIdx : 0

  const moveFocus = (nextIdx: number) => {
    const opt = options[nextIdx]
    if (!opt) return
    tabRefs.current[nextIdx]?.focus()
    onSelectRole?.(opt.id)
  }

  return (
    <div
      role="tablist"
      aria-label="Role perspective"
      className={cn(
        'inline-flex items-center gap-0.5 rounded-[9px] border border-ds-line bg-ds-rail p-1',
        className
      )}
    >
      {options.map((opt, idx) => {
        const active = opt.id === activeRoleId
        return (
          <button
            key={opt.id}
            ref={(el) => {
              tabRefs.current[idx] = el
            }}
            type="button"
            role="tab"
            aria-selected={active}
            tabIndex={idx === focusableIdx ? 0 : -1}
            onClick={() => onSelectRole?.(opt.id)}
            onKeyDown={(e) => {
              if (options.length === 0) return
              if (e.key === 'ArrowRight') {
                e.preventDefault()
                moveFocus((idx + 1) % options.length)
              } else if (e.key === 'ArrowLeft') {
                e.preventDefault()
                moveFocus((idx - 1 + options.length) % options.length)
              } else if (e.key === 'Home') {
                e.preventDefault()
                moveFocus(0)
              } else if (e.key === 'End') {
                e.preventDefault()
                moveFocus(options.length - 1)
              }
            }}
            className={cn(
              'aui-num inline-flex h-7 items-center gap-1.5 rounded-[6px] px-3 text-[0.8125rem] leading-[1.125rem] font-normal aria-selected:font-medium whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ds-foreground',
              active
                ? 'bg-ds-card text-ds-foreground shadow-xs'
                : 'text-ds-muted hover:text-ds-foreground'
            )}
          >
            <span>{opt.label}</span>{' '}
            {typeof opt.count === 'number' ? (
              <span className="font-normal text-ds-dim">{opt.count}</span>
            ) : null}
          </button>
        )
      })}
    </div>
  )
}

export type ViewportKind = 'mobile' | 'tablet' | 'desktop'

export type LinkProps = AnchorHTMLAttributes<HTMLAnchorElement> & {
  href: string
  ref?: Ref<HTMLAnchorElement> | undefined
}

export interface ShellProduct {
  readonly name: string
  readonly mark?: ReactNode
  readonly homeHref: string
}

export interface ShellPrincipal {
  readonly name: string | null
  readonly email?: string | null | undefined
  readonly avatarUrl?: string | null | undefined
}

export interface ShellOrg {
  readonly id: string
  readonly name: string
  readonly roleLabel?: string | undefined
  readonly href: string
  readonly active?: boolean | undefined
}

export interface ShellOrgAdd {
  readonly label: string
  readonly href: string
}

export interface ShellBreadcrumb {
  readonly label: string
  readonly href?: string | undefined
}

export interface ShellCommand {
  readonly id: string
  readonly label: string
  readonly href: string
  readonly group?: string | undefined
}

export interface ShellUtilities {
  readonly search?: boolean | undefined
  readonly theme?: boolean | undefined
}

export interface ShellProps {
  readonly product: ShellProduct
  readonly principal: ShellPrincipal
  readonly orgs: readonly ShellOrg[]
  readonly orgSwitcher?: { readonly add?: ShellOrgAdd | undefined } | undefined
  readonly nav: ShellNavGroup[]
  readonly breadcrumbs: readonly ShellBreadcrumb[]
  readonly commands?: readonly ShellCommand[] | undefined
  readonly signOutAction: string
  readonly mainId?: string | undefined
  readonly utilities?: ShellUtilities | undefined
  readonly LinkComponent?: ComponentType<LinkProps> | undefined
  readonly currentPath?: string | null | undefined
  readonly children: ReactNode
}

function measureViewport(): ViewportKind {
  if (typeof window === 'undefined') return 'desktop'
  const w = window.innerWidth
  if (w < 768) return 'mobile'
  if (w < 1024) return 'tablet'
  return 'desktop'
}

function subscribeResize(onStoreChange: () => void): () => void {
  if (typeof window === 'undefined') return () => {}
  window.addEventListener('resize', onStoreChange)
  return () => window.removeEventListener('resize', onStoreChange)
}

export function useViewport(): ViewportKind {
  return useSyncExternalStore(subscribeResize, measureViewport, () => 'desktop')
}

type ThemeChoice = 'light' | 'dark' | 'system'

const railListeners = new Set<() => void>()
const themeListeners = new Set<() => void>()

function subscribeRail(onStoreChange: () => void): () => void {
  railListeners.add(onStoreChange)
  const onStorage = (e: StorageEvent) => {
    if (e.key === SIDEBAR_STORAGE_KEY) onStoreChange()
  }
  if (typeof window !== 'undefined') window.addEventListener('storage', onStorage)
  return () => {
    railListeners.delete(onStoreChange)
    if (typeof window !== 'undefined') window.removeEventListener('storage', onStorage)
  }
}

function readRailSnapshot(): boolean {
  if (typeof window === 'undefined') return false
  try {
    const stored = window.localStorage.getItem(SIDEBAR_STORAGE_KEY)
    if (stored === 'collapsed') return true
    if (stored === 'expanded') return false
  } catch {
    return document.documentElement.getAttribute('data-sidebar') === 'collapsed'
  }
  return document.documentElement.getAttribute('data-sidebar') === 'collapsed'
}

function writeRailSnapshot(collapsed: boolean) {
  const value = collapsed ? 'collapsed' : 'expanded'
  try {
    window.localStorage.setItem(SIDEBAR_STORAGE_KEY, value)
  } catch {
    void 0
  }
  document.documentElement.setAttribute('data-sidebar', value)
  for (const listener of railListeners) listener()
}

function subscribeTheme(onStoreChange: () => void): () => void {
  themeListeners.add(onStoreChange)
  const onStorage = (e: StorageEvent) => {
    if (e.key === THEME_STORAGE_KEY) onStoreChange()
  }
  if (typeof window !== 'undefined') window.addEventListener('storage', onStorage)
  return () => {
    themeListeners.delete(onStoreChange)
    if (typeof window !== 'undefined') window.removeEventListener('storage', onStorage)
  }
}

function readStoredTheme(): ThemeChoice {
  if (typeof window === 'undefined') return 'system'
  try {
    const v = window.localStorage.getItem(THEME_STORAGE_KEY)
    if (v === 'light' || v === 'dark' || v === 'system') return v
  } catch {
    return 'system'
  }
  return 'system'
}

function emptySubscribe(): () => void {
  return () => {}
}

function isEditableTarget(target: EventTarget | null): boolean {
  if (typeof HTMLElement === 'undefined' || !(target instanceof HTMLElement)) return false
  const tag = target.tagName
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return true
  return target.isContentEditable || target.closest('[contenteditable="true"]') !== null
}

function resolveThemeMode(choice: ThemeChoice): 'light' | 'dark' {
  if (choice === 'light' || choice === 'dark') return choice
  return typeof window !== 'undefined' && window.matchMedia('(prefers-color-scheme: dark)').matches
    ? 'dark'
    : 'light'
}

function syncDocumentTheme(choice: ThemeChoice) {
  if (typeof document === 'undefined') return
  document.documentElement.setAttribute('data-ds-mode', resolveThemeMode(choice))
}

function applyThemeChoice(choice: ThemeChoice) {
  try {
    window.localStorage.setItem(THEME_STORAGE_KEY, choice)
  } catch {
    void 0
  }
  syncDocumentTheme(choice)
  for (const listener of themeListeners) listener()
}

interface SidebarContextValue {
  readonly hydrated: boolean
  readonly viewport: ViewportKind
  readonly rail: boolean
  readonly setRail: (collapsed: boolean) => void
  readonly toggleRail: () => void
  readonly openMobile: boolean
  readonly setOpenMobile: (open: boolean) => void
  readonly overlayOpen: boolean
}

const SidebarContext = createContext<SidebarContextValue | null>(null)

export function useSidebar(): SidebarContextValue {
  const ctx = useContext(SidebarContext)
  if (!ctx) {
    throw new Error('useSidebar must be used within a SidebarProvider')
  }
  return ctx
}

export function SidebarProvider({
  currentPath,
  shortcut = true,
  children,
}: {
  readonly currentPath?: string | null | undefined
  readonly shortcut?: boolean | undefined
  readonly children: ReactNode
}) {
  const hydrated = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  )
  const viewport = useViewport()
  const rail = useSyncExternalStore(subscribeRail, readRailSnapshot, () => false)
  const pathKey = currentPath ?? ''
  const [openAtPath, setOpenAtPath] = useState<string | null>(null)
  const openMobile = openAtPath === pathKey

  const setOpenMobile = useCallback(
    (open: boolean) => {
      setOpenAtPath(open ? pathKey : null)
    },
    [pathKey]
  )

  const setRail = useCallback((collapsed: boolean) => {
    writeRailSnapshot(collapsed)
  }, [])

  const toggleRail = useCallback(() => {
    writeRailSnapshot(!readRailSnapshot())
  }, [])

  useEffect(() => {
    if (typeof window === 'undefined') return
    const onStorage = (e: StorageEvent) => {
      if (e.key === THEME_STORAGE_KEY || e.key === null) {
        syncDocumentTheme(readStoredTheme())
        for (const listener of themeListeners) listener()
      }
      if (e.key === SIDEBAR_STORAGE_KEY || e.key === null) {
        document.documentElement.setAttribute(
          'data-sidebar',
          readRailSnapshot() ? 'collapsed' : 'expanded'
        )
        for (const listener of railListeners) listener()
      }
    }
    const mq = window.matchMedia('(prefers-color-scheme: dark)')
    const onMediaChange = () => {
      if (readStoredTheme() === 'system') {
        syncDocumentTheme('system')
      }
    }
    window.addEventListener('storage', onStorage)
    mq.addEventListener('change', onMediaChange)
    return () => {
      window.removeEventListener('storage', onStorage)
      mq.removeEventListener('change', onMediaChange)
    }
  }, [])

  useEffect(() => {
    if (!shortcut) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.defaultPrevented || isEditableTarget(e.target)) return
      if ((e.metaKey || e.ctrlKey) && !e.altKey && e.key.toLowerCase() === 'b') {
        e.preventDefault()
        if (measureViewport() === 'mobile') {
          setOpenAtPath((prev) => (prev === pathKey ? null : pathKey))
        } else {
          toggleRail()
        }
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [pathKey, shortcut, toggleRail])

  return (
    <SidebarContext.Provider
      value={{
        hydrated,
        viewport,
        rail,
        setRail,
        toggleRail,
        openMobile,
        setOpenMobile,
        overlayOpen: openMobile,
      }}
    >
      {children}
    </SidebarContext.Provider>
  )
}

function MenuIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path
        d="M2.5 4h11M2.5 8h11M2.5 12h11"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    </svg>
  )
}

function PanelIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <rect x="2" y="2.5" width="12" height="11" rx="2" stroke="currentColor" strokeWidth="1.4" />
      <path d="M6 2.5v11" stroke="currentColor" strokeWidth="1.4" />
    </svg>
  )
}

export function SidebarTrigger({ className, ...rest }: ButtonHTMLAttributes<HTMLButtonElement>) {
  const { viewport, rail, toggleRail, openMobile, setOpenMobile } = useSidebar()
  const isMobile = viewport === 'mobile'
  return (
    <button
      type="button"
      aria-label={isMobile ? 'Open navigation' : 'Toggle sidebar'}
      aria-expanded={isMobile ? openMobile : !rail}
      onClick={() => (isMobile ? setOpenMobile(!openMobile) : toggleRail())}
      className={cn('archway-shell__icon-btn', className)}
      {...rest}
    >
      {isMobile ? <MenuIcon /> : <PanelIcon />}
    </button>
  )
}

export function Sidebar({
  className,
  children,
}: {
  readonly className?: string
  readonly children: ReactNode
}) {
  const { viewport, openMobile, setOpenMobile } = useSidebar()

  if (viewport === 'mobile') {
    return (
      <Dialog.Root open={openMobile} onOpenChange={setOpenMobile}>
        <Dialog.Portal>
          <Dialog.Overlay className="archway-shell__scrim" />
          <Dialog.Content
            aria-label="Navigation"
            className={cn('archway-shell__drawer', className)}
          >
            <Dialog.Title className="sr-only">Navigation</Dialog.Title>
            {children}
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    )
  }

  return (
    <aside aria-label="Navigation" className={cn('archway-shell__panel', className)}>
      {children}
    </aside>
  )
}

export function SidebarHeader({ className, ...rest }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cn('archway-shell__sidebar-header', className)} {...rest} />
}

export function SidebarContent({ className, ...rest }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cn('archway-shell__sidebar-content', className)} {...rest} />
}

export function SidebarFooter({ className, ...rest }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cn('archway-shell__sidebar-footer', className)} {...rest} />
}

export function SidebarGroup({ className, ...rest }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cn('flex flex-col gap-1', className)} {...rest} />
}

export function SidebarMenu({ className, ...rest }: HTMLAttributes<HTMLUListElement>) {
  return <ul className={cn('archway-shell__menu', className)} {...rest} />
}

export function SidebarMenuItem({ className, ...rest }: HTMLAttributes<HTMLLIElement>) {
  return <li className={cn('min-w-0', className)} {...rest} />
}

export function SidebarMenuButton({
  asChild = false,
  isActive = false,
  tooltip,
  className,
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  readonly asChild?: boolean
  readonly isActive?: boolean
  readonly tooltip?: string
}) {
  const Comp = asChild ? Slot.Root : 'button'
  return (
    <Comp
      data-active={isActive ? 'true' : undefined}
      title={tooltip || undefined}
      className={cn('archway-shell__row', className)}
      {...rest}
    />
  )
}

export function SidebarMenuSub({ className, ...rest }: HTMLAttributes<HTMLUListElement>) {
  return <ul className={cn('archway-shell__menu-sub', className)} {...rest} />
}

export function SidebarMenuSubItem({ className, ...rest }: HTMLAttributes<HTMLLIElement>) {
  return <li className={cn('min-w-0', className)} {...rest} />
}

export function SidebarMenuSubButton({
  asChild = false,
  isActive = false,
  className,
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  readonly asChild?: boolean
  readonly isActive?: boolean
}) {
  const Comp = asChild ? Slot.Root : 'button'
  return (
    <Comp
      data-active={isActive ? 'true' : undefined}
      className={cn('archway-shell__row text-xs', className)}
      {...rest}
    />
  )
}

export function Header({
  product,
  breadcrumbs,
  LinkComponent = DefaultAnchor,
  children,
}: {
  readonly product: ShellProduct
  readonly breadcrumbs: readonly ShellBreadcrumb[]
  readonly LinkComponent?: ComponentType<LinkProps>
  readonly children?: ReactNode
}) {
  const { viewport, openMobile, setOpenMobile } = useSidebar()
  return (
    <header className="archway-shell__header">
      <div className="archway-shell__header-left">
        {viewport === 'mobile' ? (
          <button
            type="button"
            aria-label="Open navigation"
            aria-expanded={openMobile}
            onClick={() => setOpenMobile(true)}
            className="archway-shell__icon-btn"
          >
            <MenuIcon />
          </button>
        ) : null}
        {breadcrumbs.length > 0 ? (
          <nav aria-label="Breadcrumb" className="min-w-0 flex-1">
            <ol className="archway-shell__breadcrumbs">
              {breadcrumbs.map((crumb, idx) => {
                const isLast = idx === breadcrumbs.length - 1
                if (isLast) {
                  return (
                    <li
                      key={`${crumb.label}-${idx}`}
                      aria-current="page"
                      className="min-w-0 truncate font-medium text-ds-foreground"
                    >
                      {crumb.label}
                    </li>
                  )
                }
                return (
                  <li key={`${crumb.label}-${idx}`} className="archway-shell__crumb-ancestor">
                    {crumb.href ? (
                      <LinkComponent
                        href={safeShellHref(crumb.href)}
                        className="text-ds-muted no-underline hover:text-ds-foreground"
                      >
                        {crumb.label}
                      </LinkComponent>
                    ) : (
                      <span className="text-ds-muted">{crumb.label}</span>
                    )}
                    <span aria-hidden="true" className="text-ds-dim">
                      ›
                    </span>
                  </li>
                )
              })}
            </ol>
          </nav>
        ) : viewport === 'mobile' ? (
          <LinkComponent
            href={safeShellHref(product.homeHref)}
            className="inline-flex min-w-0 items-center gap-2 text-sm font-semibold text-ds-foreground no-underline"
          >
            {product.mark}
            <span className="truncate">{product.name}</span>
          </LinkComponent>
        ) : null}
      </div>
      {children ? <div className="archway-shell__header-right">{children}</div> : null}
    </header>
  )
}

export function OrgSwitcher({
  orgs,
  LinkComponent = DefaultAnchor,
  add,
}: {
  readonly orgs: readonly ShellOrg[]
  readonly LinkComponent?: ComponentType<LinkProps> | undefined
  readonly add?: ShellOrgAdd | undefined
}) {
  const active = orgs.find((o) => o.active) ?? orgs[0]
  if (!active) return null

  const currentContent = (
    <div data-slot="org-current" className="flex min-w-0 flex-1 items-center gap-2 text-left">
      <span className="archway-shell__avatar" aria-hidden="true">
        {initialsOf(active.name)}
      </span>
      <span className="archway-shell__label flex min-w-0 flex-1 flex-col">
        <span className="truncate text-sm font-medium text-ds-foreground">{active.name}</span>
        {active.roleLabel ? (
          <span className="truncate text-[0.8125rem] leading-[1.125rem] text-ds-muted">
            {active.roleLabel}
          </span>
        ) : null}
      </span>
    </div>
  )

  if (orgs.length <= 1 && !add) {
    return <div className="archway-shell__org">{currentContent}</div>
  }

  return (
    <div className="archway-shell__org">
      <DropdownMenu.Root>
        <DropdownMenu.Trigger asChild>
          <button
            type="button"
            className="archway-shell__row archway-shell__touch-row"
            aria-label={`Switch organization (${active.name})`}
          >
            {currentContent}
          </button>
        </DropdownMenu.Trigger>
        <DropdownMenu.Portal>
          <DropdownMenu.Content align="start" sideOffset={6} className="archway-shell__popover">
            <DropdownMenu.Label className="archway-shell__menu-label">
              Organizations
            </DropdownMenu.Label>
            {orgs.map((org) => (
              <DropdownMenu.Item key={org.id} asChild>
                <LinkComponent href={safeShellHref(org.href)} className="archway-shell__menu-item">
                  <span className="truncate">{org.name}</span>
                  {org.active ? <span aria-hidden="true">✓</span> : null}
                </LinkComponent>
              </DropdownMenu.Item>
            ))}
            {add ? (
              <>
                <DropdownMenu.Separator className="archway-shell__menu-sep" />
                <DropdownMenu.Item asChild>
                  <LinkComponent
                    href={safeShellHref(add.href)}
                    className="archway-shell__menu-item"
                  >
                    {add.label}
                  </LinkComponent>
                </DropdownMenu.Item>
              </>
            ) : null}
          </DropdownMenu.Content>
        </DropdownMenu.Portal>
      </DropdownMenu.Root>
    </div>
  )
}

export function NavUser({
  principal,
  signOutAction,
  theme = true,
}: {
  readonly principal: ShellPrincipal
  readonly signOutAction: string
  readonly theme?: boolean
}) {
  const formRef = useRef<HTMLFormElement>(null)
  const choice = useSyncExternalStore(subscribeTheme, readStoredTheme, () => 'system')

  const onThemeChange = (value: string) => {
    const next: ThemeChoice = value === 'light' || value === 'dark' ? value : 'system'
    applyThemeChoice(next)
  }

  const displayName = principal.name?.trim() || principal.email?.trim() || 'Account'
  const validSignOutAction = isSafeNavigationHref(signOutAction) ? signOutAction : null

  return (
    <div className="min-w-0">
      {/* Empty form (zero named controls): native POST sends 0 body bytes with Origin header. */}
      {validSignOutAction ? (
        <form ref={formRef} method="post" action={validSignOutAction} hidden />
      ) : null}
      <DropdownMenu.Root>
        <DropdownMenu.Trigger asChild>
          <button
            type="button"
            className="archway-shell__row archway-shell__touch-row"
            aria-label={displayName}
          >
            <span className="archway-shell__avatar" aria-hidden="true">
              {initialsOf(displayName)}
            </span>
            <span className="archway-shell__label flex min-w-0 flex-1 flex-col">
              <span className="truncate text-sm font-medium text-ds-foreground">{displayName}</span>
              {principal.email ? (
                <span className="truncate text-[0.8125rem] leading-[1.125rem] text-ds-muted">
                  {principal.email}
                </span>
              ) : null}
            </span>
          </button>
        </DropdownMenu.Trigger>
        <DropdownMenu.Portal>
          <DropdownMenu.Content align="start" sideOffset={6} className="archway-shell__popover">
            <DropdownMenu.Label className="archway-shell__menu-label">
              {principal.email ?? displayName}
            </DropdownMenu.Label>
            {theme ? (
              <>
                <DropdownMenu.Separator className="archway-shell__menu-sep" />
                <DropdownMenu.Label className="archway-shell__menu-label">
                  Appearance
                </DropdownMenu.Label>
                <DropdownMenu.RadioGroup value={choice} onValueChange={onThemeChange}>
                  <DropdownMenu.RadioItem value="light" className="archway-shell__menu-item">
                    <span>Light</span>
                    <DropdownMenu.ItemIndicator>✓</DropdownMenu.ItemIndicator>
                  </DropdownMenu.RadioItem>
                  <DropdownMenu.RadioItem value="dark" className="archway-shell__menu-item">
                    <span>Dark</span>
                    <DropdownMenu.ItemIndicator>✓</DropdownMenu.ItemIndicator>
                  </DropdownMenu.RadioItem>
                  <DropdownMenu.RadioItem value="system" className="archway-shell__menu-item">
                    <span>System</span>
                    <DropdownMenu.ItemIndicator>✓</DropdownMenu.ItemIndicator>
                  </DropdownMenu.RadioItem>
                </DropdownMenu.RadioGroup>
              </>
            ) : null}
            <DropdownMenu.Separator className="archway-shell__menu-sep" />
            <DropdownMenu.Item
              className="archway-shell__menu-item"
              disabled={!validSignOutAction}
              onSelect={() => {
                if (validSignOutAction) formRef.current?.submit()
              }}
            >
              Sign out
            </DropdownMenu.Item>
          </DropdownMenu.Content>
        </DropdownMenu.Portal>
      </DropdownMenu.Root>
    </div>
  )
}

function SearchIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <circle cx="7" cy="7" r="4.5" stroke="currentColor" strokeWidth="1.5" />
      <path
        d="M10.5 10.5L13.5 13.5"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    </svg>
  )
}

function NavGlyph({ icon, label }: { readonly icon?: string | undefined; readonly label: string }) {
  const key = icon?.toLowerCase()
  let glyph: ReactNode = null
  if (key === 'home') {
    glyph = (
      <svg width="15" height="15" viewBox="0 0 16 16" fill="none" aria-hidden="true">
        <path
          d="M2.5 7.5L8 3l5.5 4.5V13a.5.5 0 0 1-.5.5h-3.5V9.5h-3v4H3a.5.5 0 0 1-.5-.5V7.5Z"
          stroke="currentColor"
          strokeWidth="1.4"
          strokeLinejoin="round"
        />
      </svg>
    )
  } else if (key === 'inbox' || key === 'requests') {
    glyph = (
      <svg width="15" height="15" viewBox="0 0 16 16" fill="none" aria-hidden="true">
        <path
          d="M2.5 9.5V4a1 1 0 0 1 1-1h9a1 1 0 0 1 1 1v5.5m-11 0v2.5a1 1 0 0 0 1 1h9a1 1 0 0 0 1-1V9.5m-11 0h3.2l1 1.5h2.6l1-1.5h3.2"
          stroke="currentColor"
          strokeWidth="1.4"
          strokeLinejoin="round"
        />
      </svg>
    )
  } else if (key === 'settings') {
    glyph = (
      <svg width="15" height="15" viewBox="0 0 16 16" fill="none" aria-hidden="true">
        <circle cx="8" cy="8" r="2.25" stroke="currentColor" strokeWidth="1.4" />
        <path
          d="M8 2.25v1.5M8 12.25v1.5M2.25 8h1.5M12.25 8h1.5M3.9 3.9l1.1 1.1M11 11l1.1 1.1M12.1 3.9L11 5M5 11l-1.1 1.1"
          stroke="currentColor"
          strokeWidth="1.4"
          strokeLinecap="round"
        />
      </svg>
    )
  } else if (key === 'list' || key === 'file-text' || key === 'ledger') {
    glyph = (
      <svg width="15" height="15" viewBox="0 0 16 16" fill="none" aria-hidden="true">
        <path
          d="M4 4.5h8M4 8h8M4 11.5h5.5"
          stroke="currentColor"
          strokeWidth="1.4"
          strokeLinecap="round"
        />
      </svg>
    )
  }

  return (
    <span
      className="archway-shell__nav-glyph"
      data-nav-glyph={icon ?? 'initial'}
      aria-hidden="true"
    >
      {glyph ?? initialsOf(label).slice(0, 1)}
    </span>
  )
}

function AppShellInner({
  product,
  principal,
  orgs,
  orgSwitcher,
  nav,
  breadcrumbs,
  commands,
  signOutAction,
  mainId = 'main',
  utilities,
  LinkComponent = DefaultAnchor,
  currentPath = '/',
  children,
}: ShellProps) {
  const { hydrated, viewport, rail, overlayOpen, setOpenMobile } = useSidebar()
  const path = currentPath ?? '/'
  const active = findActiveEntry(nav, path, { homeHref: product.homeHref })
  const showSearch = Boolean(utilities?.search || (commands && commands.length > 0))
  const [searchOpen, setSearchOpen] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')

  useEffect(() => {
    if (!showSearch) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.defaultPrevented || isEditableTarget(e.target)) return
      if ((e.metaKey || e.ctrlKey) && !e.altKey && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setSearchOpen((prev) => !prev)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [showSearch])

  const searchEntries: ShellCommand[] = []
  if (showSearch) {
    for (const group of nav) {
      for (const item of group.items) {
        searchEntries.push({
          id: `nav:${item.id}`,
          label: item.label,
          href: item.href,
          group: group.group,
        })
        for (const child of item.children ?? []) {
          searchEntries.push({
            id: `nav:${item.id}:${child.id}`,
            label: `${item.label} / ${child.label}`,
            href: child.href,
            group: group.group,
          })
        }
      }
    }
    for (const cmd of commands ?? []) {
      searchEntries.push(cmd)
    }
  }
  const normalizedQuery = searchQuery.trim().toLowerCase()
  const filteredEntries = normalizedQuery
    ? searchEntries.filter(
        (entry) =>
          entry.label.toLowerCase().includes(normalizedQuery) ||
          (typeof entry.href === 'string' && entry.href.toLowerCase().includes(normalizedQuery))
      )
    : searchEntries

  return (
    <div
      data-archway-shell=""
      data-viewport={viewport}
      data-rail={hydrated ? String(rail) : undefined}
      data-overlay-open={String(overlayOpen)}
      className="archway-shell"
    >
      <a href={safeShellHref(`#${mainId}`)} className="archway-shell__skip">
        Skip to main content
      </a>

      <Header product={product} breadcrumbs={breadcrumbs} LinkComponent={LinkComponent}>
        {showSearch ? (
          <button
            type="button"
            aria-label="Search"
            onClick={() => setSearchOpen(true)}
            className="archway-shell__search-btn"
          >
            <SearchIcon />
            <span>Search</span>
          </button>
        ) : null}
      </Header>

      <Sidebar>
        <SidebarHeader>
          <LinkComponent
            href={safeShellHref(product.homeHref)}
            onClick={() => {
              if (viewport === 'mobile') setOpenMobile(false)
            }}
            className="archway-shell__row archway-shell__touch-row flex-1"
          >
            {product.mark ? (
              <span className="archway-shell__brand-mark flex size-6 shrink-0 items-center justify-center">
                {product.mark}
              </span>
            ) : null}
            <span className="archway-shell__label truncate font-semibold text-ds-foreground">
              {product.name}
            </span>
          </LinkComponent>
          {viewport === 'mobile' ? null : <SidebarTrigger />}
        </SidebarHeader>

        <OrgSwitcher orgs={orgs} LinkComponent={LinkComponent} add={orgSwitcher?.add} />

        <nav aria-label="Primary" className="flex min-h-0 flex-1 flex-col">
          <SidebarContent>
            {nav.map((group) => (
              <SidebarGroup key={group.group}>
                <div className="archway-shell__group-label archway-shell__rail-hidden">
                  {group.group}
                </div>
                <SidebarMenu>
                  {group.items.map((item) => {
                    const current = isCurrent(item.href, path)
                    const children = item.children ?? []
                    const childActive = children.some(
                      (c) =>
                        active?.id === c.id || isCurrent(c.href, path) || isWithin(c.href, path)
                    )
                    const itemActive = active?.id === item.id || current || (rail && childActive)
                    return (
                      <SidebarMenuItem key={item.id}>
                        <SidebarMenuButton asChild isActive={itemActive} tooltip={item.label}>
                          <LinkComponent
                            href={safeShellHref(item.href)}
                            aria-current={current ? 'page' : undefined}
                            onClick={() => {
                              if (viewport === 'mobile') setOpenMobile(false)
                            }}
                          >
                            <NavGlyph icon={item.icon} label={item.label} />
                            <span className="archway-shell__label truncate">{item.label}</span>
                          </LinkComponent>
                        </SidebarMenuButton>
                        {children.length > 0 ? (
                          <SidebarMenuSub className="archway-shell__rail-hidden">
                            {children.map((child) => {
                              const childCurrent = isCurrent(child.href, path)
                              const subActive =
                                active?.id === child.id ||
                                childCurrent ||
                                isWithin(child.href, path)
                              return (
                                <SidebarMenuSubItem key={child.id}>
                                  <SidebarMenuSubButton asChild isActive={subActive}>
                                    <LinkComponent
                                      href={safeShellHref(child.href)}
                                      aria-current={childCurrent ? 'page' : undefined}
                                      onClick={() => {
                                        if (viewport === 'mobile') setOpenMobile(false)
                                      }}
                                    >
                                      <span>{child.label}</span>
                                    </LinkComponent>
                                  </SidebarMenuSubButton>
                                </SidebarMenuSubItem>
                              )
                            })}
                          </SidebarMenuSub>
                        ) : null}
                      </SidebarMenuItem>
                    )
                  })}
                </SidebarMenu>
              </SidebarGroup>
            ))}
          </SidebarContent>
        </nav>

        <SidebarFooter>
          <NavUser
            principal={principal}
            signOutAction={signOutAction}
            theme={utilities?.theme ?? true}
          />
        </SidebarFooter>
      </Sidebar>

      <div className="archway-shell__content">{children}</div>

      {showSearch ? (
        <Dialog.Root
          open={searchOpen}
          onOpenChange={(next) => {
            setSearchOpen(next)
            if (!next) setSearchQuery('')
          }}
        >
          <Dialog.Portal>
            <Dialog.Overlay className="archway-shell__scrim" />
            <Dialog.Content aria-label="Search commands" className="archway-shell__dialog">
              <Dialog.Title className="sr-only">Search</Dialog.Title>
              <div className="archway-shell__dialog-head">
                <SearchIcon />
                <input
                  type="search"
                  autoFocus
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Jump to page or action…"
                  aria-label="Search commands"
                  className="archway-shell__dialog-input"
                />
              </div>
              <ul className="archway-shell__dialog-list">
                {filteredEntries.length === 0 ? (
                  <li className="archway-shell__menu-label">No matching commands.</li>
                ) : (
                  filteredEntries.slice(0, 16).map((entry) => (
                    <li key={entry.id}>
                      <LinkComponent
                        href={safeShellHref(entry.href)}
                        onClick={() => {
                          setSearchOpen(false)
                          setSearchQuery('')
                        }}
                        className="archway-shell__menu-item"
                      >
                        <span className="truncate">{entry.label}</span>
                        {entry.group ? (
                          <span className="text-xs font-medium text-ds-muted">{entry.group}</span>
                        ) : null}
                      </LinkComponent>
                    </li>
                  ))
                )}
              </ul>
            </Dialog.Content>
          </Dialog.Portal>
        </Dialog.Root>
      ) : null}
    </div>
  )
}

export function AppShell(props: ShellProps) {
  return (
    <SidebarProvider currentPath={props.currentPath}>
      <AppShellInner {...props} />
    </SidebarProvider>
  )
}
