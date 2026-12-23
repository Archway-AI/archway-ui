'use client'

import {
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type FormEvent,
  type ReactNode,
} from 'react'
import {
  Bot,
  ChevronRight,
  Link2,
  MoreHorizontal,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Server,
  ShieldAlert,
  Trash2,
  X,
} from 'lucide-react'
import {
  CONNECT_DOMAIN_CATEGORIES,
  countConnectCatalogBuckets,
  countConnectDomainCategories,
  countUnsavedDiscoveredConnectTools,
  filterConnectCatalog,
  formatConnectAccountLabel,
  formatConnectShortDate,
  getConnectDomainCategoryMeta,
  isConnectGrantExpired,
  isValidConnectAccountSlug,
  isValidUpstreamToolName,
  matchesVerifiedConnectDiscovery,
  partitionDiscoveredConnectTools,
  slugifyConnectAccountLabel,
  validateConnectPolicyLimits,
  type ConnectAuthMode,
  type ConnectCatalogCategory,
  type ConnectCatalogFilter,
  type ConnectCatalogItem,
  type ConnectCatalogState,
  type ConnectConnectionRecord,
  type ConnectDiscoveredCatalog,
  type ConnectDomainCategory,
  type ConnectDomainCategoryFilter,
  type ConnectGrantRecord,
} from './connect-catalog.js'
import {
  CONNECT_BRAND_ICONS,
  resolveConnectBrandIcon,
  type ConnectBrandIconSpec,
} from './connect-icons.js'
import { cn } from './tokens.js'
import {
  Badge,
  Button,
  Checkbox,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  Input,
  Label,
  Separator,
  Switch,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
  type BadgeTone,
} from './ui.js'

export type ConnectDrawerTab = 'permissions' | 'bot_access' | 'settings'

export interface ConnectPolicyPatch {
  readonly status?: 'active' | 'disabled'
  readonly allowedReadTools?: readonly string[]
  readonly allowedWriteTools?: readonly string[]
  readonly timeoutMs?: number
  readonly maxResponseBytes?: number
}

export interface ConnectCreateGrantInput {
  readonly botInstanceId: string
  readonly connectionId: string
  readonly expectedConnectionRevision: number
  readonly allowedTools: readonly string[]
  readonly expiresAt: string
}

export interface ConnectAddAccountInput {
  readonly accountLabel: string
  readonly accountSlug?: string
}

export interface ConnectApiKeyInput {
  readonly apiKey: string
  readonly accountLabel?: string
  readonly accountSlug?: string
  readonly reconnect?: {
    readonly connectionId: string
    readonly expectedRevision: number
  }
}

export interface ConnectRenameConnectionInput {
  readonly accountLabel: string
  readonly upstreamAccountId?: string | null
  readonly expectedRevision?: number
}

export interface ConnectConnectorIconProps {
  readonly slug: string
  readonly category: ConnectCatalogCategory
  readonly className?: string
}

export interface ConnectCatalogCardProps {
  readonly item: ConnectCatalogItem
  readonly busy?: boolean
  readonly renderIcon?: (item: ConnectCatalogItem) => ReactNode
  readonly onConnect?: (item: ConnectCatalogItem) => void | Promise<void>
  readonly onConfigureInternal?: (item: ConnectCatalogItem) => void | Promise<void>
  readonly onOpenDrawer?: (item: ConnectCatalogItem, tab: ConnectDrawerTab) => void
  readonly className?: string
}

export interface ConnectCatalogGridProps {
  readonly items: readonly ConnectCatalogItem[]
  readonly filter: ConnectCatalogFilter
  readonly onFilterChange: (filter: ConnectCatalogFilter) => void
  readonly searchQuery: string
  readonly onSearchQueryChange: (query: string) => void
  readonly selectedCategory?: ConnectDomainCategoryFilter
  readonly onCategoryChange?: (category: ConnectDomainCategoryFilter) => void
  readonly groupByCategory?: boolean
  readonly busyKey?: string | null
  readonly renderIcon?: (item: ConnectCatalogItem) => ReactNode
  readonly onConnect?: (item: ConnectCatalogItem) => void | Promise<void>
  readonly onConfigureInternal?: (item: ConnectCatalogItem) => void | Promise<void>
  readonly onOpenDrawer?: (item: ConnectCatalogItem, tab: ConnectDrawerTab) => void
  readonly searchPlaceholder?: string
  readonly connectedHeading?: string
  readonly externalHeading?: string
  readonly internalHeading?: string
  readonly className?: string
}

export interface ConnectManagePanelProps {
  readonly profileId: string
  readonly connector: ConnectCatalogItem
  readonly activeTab: ConnectDrawerTab
  readonly onTabChange: (tab: ConnectDrawerTab) => void
  readonly botInstances: readonly string[]
  readonly busy: boolean
  readonly busyGrantId?: string
  readonly granting: boolean
  readonly error?: string | null
  readonly now?: Date | string | number
  readonly initialDiscoveredCatalog?: ConnectDiscoveredCatalog | null
  readonly renderIcon?: (item: ConnectCatalogItem) => ReactNode
  readonly onClose?: () => void
  readonly onConnect: (connector: ConnectCatalogItem) => void | Promise<void>
  readonly onConnectApiKey?: (
    connector: ConnectCatalogItem,
    input: ConnectApiKeyInput
  ) => boolean | Promise<boolean>
  readonly onAddAccount?: (
    connector: ConnectCatalogItem,
    input: ConnectAddAccountInput
  ) => boolean | void | Promise<boolean | void>
  readonly onRenameConnection?: (
    connector: ConnectCatalogItem,
    connection: ConnectConnectionRecord,
    input: ConnectRenameConnectionInput
  ) => boolean | Promise<boolean>
  readonly onReconnectConnection?: (
    connector: ConnectCatalogItem,
    connection: ConnectConnectionRecord
  ) => void | Promise<void>
  readonly onDisconnectConnection?: (
    connector: ConnectCatalogItem,
    connection: ConnectConnectionRecord
  ) => void | Promise<void>
  readonly onConfigureInternal?: (connector: ConnectCatalogItem) => void | Promise<void>
  readonly onDisconnect: (connector: ConnectCatalogItem) => void | Promise<void>
  readonly onDiscoverTools?: (
    connector: ConnectCatalogItem,
    connectionId: string
  ) => Promise<ConnectDiscoveredCatalog | null>
  readonly onSavePolicy: (
    connector: ConnectCatalogItem,
    patch: ConnectPolicyPatch
  ) => boolean | Promise<boolean>
  readonly onRemoveServer: (connector: ConnectCatalogItem) => boolean | Promise<boolean>
  readonly onGrantBot: (input: ConnectCreateGrantInput) => boolean | Promise<boolean>
  readonly onRevokeGrant: (grant: ConnectGrantRecord) => void | Promise<void>
  readonly className?: string
}

export interface ConnectManageDrawerProps extends Omit<
  ConnectManagePanelProps,
  'connector' | 'onClose'
> {
  readonly connector: ConnectCatalogItem | null
  readonly onClose: () => void
}

const AUTH_MODE_LABELS: ReadonlyMap<string, string> = new Map([
  ['oauth21_cimd', 'OAuth 2.1 · CIMD'],
  ['oauth21_dcr', 'OAuth 2.1 · DCR'],
  ['oauth21_static', 'OAuth 2.1 · Static client'],
  ['api_key_bearer', 'API key · Vaulted Bearer'],
  ['service_hmac', 'Service HMAC'],
])

function formatAuthMode(authMode: ConnectAuthMode): string {
  return AUTH_MODE_LABELS.get(authMode) ?? authMode
}

const STATE_BADGE: Readonly<
  Record<ConnectCatalogState, { readonly label: string; readonly tone: BadgeTone }>
> = {
  connected: { label: 'Connected', tone: 'ok' },
  reauth_required: { label: 'Reconnect needed', tone: 'warn' },
  needs_auth: { label: 'Not connected', tone: 'neutral' },
  disabled: { label: 'Disabled', tone: 'neutral' },
  available: { label: 'Available', tone: 'neutral' },
}

function isInternalServiceTemplate(item: ConnectCatalogItem): boolean {
  return (
    item.category === 'internal_service' && !item.server && item.endpointUrl.trim().length === 0
  )
}

function uniqueStrings(...lists: ReadonlyArray<readonly string[]>): string[] {
  const seen = new Set<string>()
  const out: string[] = []
  for (const list of lists) {
    for (const item of list) {
      if (!seen.has(item)) {
        seen.add(item)
        out.push(item)
      }
    }
  }
  return out
}

function sameToolSet(a: readonly string[], b: readonly string[]): boolean {
  const setA = new Set(a)
  const setB = new Set(b)
  if (setA.size !== setB.size) return false
  return [...setB].every((item) => setA.has(item))
}

function formatTimeoutSeconds(timeoutMs: number): string {
  const seconds = timeoutMs / 1000
  return Number.isInteger(seconds) ? String(seconds) : String(Number(seconds.toFixed(1)))
}

function isVisibleAsciiApiKey(value: string): boolean {
  if (value.length < 8 || value.length > 4096) return false
  for (let i = 0; i < value.length; i += 1) {
    const code = value.charCodeAt(i)
    if (code < 0x21 || code > 0x7e) return false
  }
  return true
}

function formatEndpointFallback(connector: ConnectCatalogItem): string {
  if (connector.endpointUrl) return connector.endpointUrl
  if (connector.endpointPlaceholder) {
    return `Configured during setup (${connector.endpointPlaceholder})`
  }
  return 'Configured during service setup'
}

function isCustomEndpointSetup(connector: ConnectCatalogItem): boolean {
  return connector.requiresCustomEndpoint && !connector.server
}

function buildBrandMarkStyle(brand: ConnectBrandIconSpec): CSSProperties | undefined {
  if (!brand.color && !brand.darkColor) return undefined
  const style: Record<string, string> = {}
  if (brand.color) style['--aui-brand-color'] = brand.color
  if (brand.darkColor) style['--aui-brand-color-dark'] = brand.darkColor
  return style as CSSProperties
}

export function ConnectConnectorIcon({ slug, category, className }: ConnectConnectorIconProps) {
  const baseClass =
    'flex size-9 shrink-0 items-center justify-center rounded-ds-sm border border-ds-line'

  if (category === 'internal_service') {
    return (
      <div
        data-slot="connect-connector-icon"
        data-icon-brand="internal_service"
        className={cn(baseClass, 'bg-ds-subtle text-ds-foreground', className)}
      >
        <Server className="size-4" aria-hidden="true" />
      </div>
    )
  }

  const brand = resolveConnectBrandIcon(slug)
  const brandStyle = brand ? buildBrandMarkStyle(brand) : undefined
  if (brand?.path) {
    return (
      <div
        data-slot="connect-connector-icon"
        data-icon-brand={slug.trim().toLowerCase()}
        className={cn(baseClass, 'bg-ds-card text-ds-foreground', className)}
      >
        <svg
          viewBox="0 0 24 24"
          className={cn(
            brandStyle ? 'aui-brand-mark' : undefined,
            brand.wide ? 'size-6 shrink-0' : 'size-4 shrink-0'
          )}
          aria-hidden="true"
          style={brandStyle}
        >
          <path fill="currentColor" d={brand.path} />
        </svg>
      </div>
    )
  }

  if (brand?.monogram) {
    return (
      <div
        data-slot="connect-connector-icon"
        data-icon-brand={slug.trim().toLowerCase()}
        className={cn(baseClass, 'bg-ds-card text-ds-foreground', className)}
      >
        <span
          aria-hidden="true"
          className={cn(
            brandStyle ? 'aui-brand-mark' : undefined,
            'text-[0.6875rem] leading-none font-bold tracking-tight'
          )}
          style={brandStyle}
        >
          {brand.monogram}
        </span>
      </div>
    )
  }

  const fallbackMcp = CONNECT_BRAND_ICONS.mcp
  return (
    <div
      data-slot="connect-connector-icon"
      data-icon-brand="mcp"
      className={cn(baseClass, 'bg-ds-subtle text-ds-muted', className)}
    >
      <svg viewBox="0 0 24 24" className="size-4 shrink-0" aria-hidden="true">
        <path fill="currentColor" d={fallbackMcp?.path ?? ''} />
      </svg>
    </div>
  )
}

export function ConnectCatalogCard({
  item,
  busy = false,
  renderIcon,
  onConnect,
  onConfigureInternal,
  onOpenDrawer,
  className,
}: ConnectCatalogCardProps) {
  const isInternalTemplate = isInternalServiceTemplate(item) && Boolean(onConfigureInternal)
  const verifiedConnections = item.connections.filter((c) => c.status === 'verified')
  const reauthCount = item.connections.filter((c) => c.status === 'reauth_required').length
  const connectedLabelSummary =
    verifiedConnections.length > 1
      ? verifiedConnections
          .slice(0, 2)
          .map((c) => formatConnectAccountLabel(c))
          .join(', ') +
        (verifiedConnections.length > 2 ? ` +${verifiedConnections.length - 2}` : '')
      : item.state === 'connected' && item.connection
        ? formatConnectAccountLabel(item.connection)
        : null

  return (
    <article
      data-slot="connect-catalog-card"
      data-connector-slug={item.slug}
      data-connector-state={item.state}
      data-connector-domain-category={item.domainCategory}
      className={cn(
        'flex flex-col gap-3 rounded-ds-md border border-ds-line bg-ds-card px-4 py-3.5 transition-colors hover:border-ds-line-strong sm:flex-row sm:items-center sm:justify-between',
        className
      )}
    >
      <div className="flex min-w-0 flex-1 items-start gap-3">
        {renderIcon ? (
          renderIcon(item)
        ) : (
          <ConnectConnectorIcon slug={item.slug} category={item.category} />
        )}

        <div className="flex min-w-0 flex-1 flex-col">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="truncate text-sm font-semibold tracking-tight text-ds-foreground">
              {item.displayName}
            </h3>
            {item.state === 'connected' ? (
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-ds-success">
                <span className="size-1.5 rounded-full bg-ds-success" aria-hidden="true" />
                {verifiedConnections.length > 1
                  ? `Connected · ${verifiedConnections.length} accounts`
                  : 'Connected'}
              </span>
            ) : item.state === 'reauth_required' ? (
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-ds-warning">
                <span
                  className="size-1.5 rounded-full bg-[var(--ds-warning-dot)]"
                  aria-hidden="true"
                />
                Reconnect needed
              </span>
            ) : item.state === 'needs_auth' ? (
              <Badge tone="neutral">Not connected</Badge>
            ) : item.state === 'disabled' ? (
              <Badge tone="neutral">Disabled</Badge>
            ) : null}
            {item.authMode === 'oauth21_static' &&
            item.staticOAuthConfigured === false &&
            item.state !== 'connected' ? (
              <Badge tone="neutral">App setup required</Badge>
            ) : null}
            {item.state === 'connected' && reauthCount > 0 ? (
              <Badge tone="warn">
                {reauthCount} {reauthCount === 1 ? 'needs reconnect' : 'need reconnect'}
              </Badge>
            ) : null}
          </div>

          <p className="mt-0.5 line-clamp-2 text-xs leading-relaxed text-ds-muted">
            {item.shortDescription}
          </p>

          {item.state === 'connected' && (connectedLabelSummary || item.activeGrantCount > 0) ? (
            <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[0.6875rem] text-ds-dim">
              {connectedLabelSummary ? (
                <span className="truncate">{connectedLabelSummary}</span>
              ) : null}
              {connectedLabelSummary && item.activeGrantCount > 0 ? (
                <span aria-hidden="true">·</span>
              ) : null}
              {item.activeGrantCount > 0 ? (
                <span className="aui-num">
                  {item.activeGrantCount} {item.activeGrantCount === 1 ? 'bot grant' : 'bot grants'}
                </span>
              ) : null}
            </div>
          ) : null}
        </div>
      </div>

      <div className="flex shrink-0 items-center justify-end gap-1.5 sm:justify-start">
        {item.state === 'connected' ? (
          <Button
            variant="secondary"
            size="sm"
            disabled={busy || !onOpenDrawer}
            aria-label={`Manage ${item.displayName}`}
            onClick={() => onOpenDrawer?.(item, 'permissions')}
          >
            Manage
          </Button>
        ) : item.state === 'disabled' ? (
          <Button
            variant="secondary"
            size="sm"
            disabled={busy || !onOpenDrawer}
            aria-label={`Manage ${item.displayName}`}
            onClick={() => onOpenDrawer?.(item, 'settings')}
          >
            Manage
          </Button>
        ) : isInternalTemplate ? (
          <>
            <Button
              variant="secondary"
              size="sm"
              disabled={busy}
              aria-label={`Configure ${item.displayName}`}
              onClick={() => void onConfigureInternal?.(item)}
            >
              Configure
            </Button>
            <Button
              variant="ghost"
              size="sm"
              disabled={busy || !onOpenDrawer}
              aria-label={`Inspect permissions for ${item.displayName}`}
              title="Permissions & settings"
              onClick={() => onOpenDrawer?.(item, 'permissions')}
              className="px-2"
            >
              <MoreHorizontal className="size-4" aria-hidden="true" />
            </Button>
          </>
        ) : (
          <>
            <Button
              variant="primary"
              size="sm"
              disabled={busy || !onConnect}
              aria-label={`${
                item.state === 'reauth_required'
                  ? 'Reconnect'
                  : item.requiresCustomEndpoint && !item.server
                    ? 'Configure'
                    : 'Connect'
              } ${item.displayName}`}
              onClick={() => void onConnect?.(item)}
            >
              {busy
                ? 'Connecting…'
                : item.state === 'reauth_required'
                  ? 'Reconnect'
                  : item.requiresCustomEndpoint && !item.server
                    ? 'Configure'
                    : 'Connect'}
            </Button>
            <Button
              variant="ghost"
              size="sm"
              disabled={busy || !onOpenDrawer}
              aria-label={`Inspect permissions for ${item.displayName}`}
              title="Permissions & settings"
              onClick={() => onOpenDrawer?.(item, 'permissions')}
              className="px-2"
            >
              <MoreHorizontal className="size-4" aria-hidden="true" />
            </Button>
          </>
        )}
      </div>
    </article>
  )
}

export function ConnectCatalogGrid({
  items,
  filter,
  onFilterChange,
  searchQuery,
  onSearchQueryChange,
  selectedCategory,
  onCategoryChange,
  groupByCategory = true,
  busyKey,
  renderIcon,
  onConnect,
  onConfigureInternal,
  onOpenDrawer,
  searchPlaceholder = 'Search connectors, categories, accounts, or tools…',
  connectedHeading = 'Connected',
  externalHeading = 'External MCP',
  internalHeading = 'Internal services',
  className,
}: ConnectCatalogGridProps) {
  const [internalCategory, setInternalCategory] = useState<ConnectDomainCategoryFilter>('all')
  const isControlledCategory = selectedCategory !== undefined
  const counts = useMemo(() => countConnectCatalogBuckets(items), [items])
  const statusFiltered = useMemo(() => filterConnectCatalog(items, filter, ''), [items, filter])
  const categoryCounts = useMemo(
    () => countConnectDomainCategories(statusFiltered),
    [statusFiltered]
  )
  const activeCategory: ConnectDomainCategoryFilter = isControlledCategory
    ? selectedCategory
    : internalCategory === 'all' || categoryCounts.some((c) => c.category === internalCategory)
      ? internalCategory
      : 'all'
  const handleCategoryChange = (next: ConnectDomainCategoryFilter) => {
    if (onCategoryChange) {
      onCategoryChange(next)
    } else {
      setInternalCategory(next)
    }
  }
  const filtered = useMemo(
    () => filterConnectCatalog(items, filter, searchQuery, activeCategory),
    [items, filter, searchQuery, activeCategory]
  )
  const hasSearch = searchQuery.trim() !== ''
  const showCategoryPills = categoryCounts.length > 1 || activeCategory !== 'all'
  const showLegacyGrouped =
    !groupByCategory && filter === 'all' && !hasSearch && activeCategory === 'all'
  const showDomainGrouped = groupByCategory && !hasSearch && activeCategory === 'all'

  const pinnedConnectedItems = useMemo(
    () =>
      filter === 'all'
        ? filtered.filter((item) => item.state === 'connected' || item.state === 'reauth_required')
        : [],
    [filtered, filter]
  )

  const domainGroups = useMemo(() => {
    const source =
      filter === 'all'
        ? filtered.filter((item) => item.state !== 'connected' && item.state !== 'reauth_required')
        : filtered
    const grouped = new Map<ConnectDomainCategory, ConnectCatalogItem[]>()
    for (const item of source) {
      const list = grouped.get(item.domainCategory)
      if (list) list.push(item)
      else grouped.set(item.domainCategory, [item])
    }
    return CONNECT_DOMAIN_CATEGORIES.flatMap((meta) => {
      const list = grouped.get(meta.id)
      return list && list.length > 0 ? [{ meta, items: list }] : []
    })
  }, [filtered, filter])

  const externalItems = useMemo(
    () => filtered.filter((item) => item.category === 'external_mcp'),
    [filtered]
  )
  const internalItems = useMemo(
    () => filtered.filter((item) => item.category === 'internal_service'),
    [filtered]
  )

  const filterTabs: ReadonlyArray<{
    readonly id: ConnectCatalogFilter
    readonly label: string
    readonly count: number
  }> = [
    { id: 'all', label: 'All', count: counts.all },
    { id: 'connected', label: 'Connected', count: counts.connected },
    { id: 'available', label: 'Available', count: counts.available },
  ]

  function renderCards(list: readonly ConnectCatalogItem[]) {
    return (
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        {list.map((item) => (
          <ConnectCatalogCard
            key={item.key}
            item={item}
            busy={busyKey === item.key}
            renderIcon={renderIcon}
            onConnect={onConnect}
            onConfigureInternal={onConfigureInternal}
            onOpenDrawer={onOpenDrawer}
          />
        ))}
      </div>
    )
  }

  return (
    <div data-slot="connect-catalog-grid" className={cn('flex flex-col gap-5', className)}>
      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="relative min-w-56 flex-1 sm:max-w-sm">
            <Search
              className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ds-dim"
              aria-hidden="true"
            />
            <Input
              type="search"
              value={searchQuery}
              onChange={(e) => onSearchQueryChange(e.target.value)}
              placeholder={searchPlaceholder}
              aria-label="Search connectors"
              className={cn(
                'h-9 border-ds-line bg-ds-card pl-9 text-sm [&::-webkit-search-cancel-button]:appearance-none',
                hasSearch && 'pr-8'
              )}
            />
            {hasSearch ? (
              <button
                type="button"
                aria-label="Clear search"
                onClick={() => onSearchQueryChange('')}
                className="absolute top-1/2 right-2 inline-flex size-5 -translate-y-1/2 items-center justify-center rounded text-ds-dim transition-colors hover:bg-ds-subtle hover:text-ds-foreground focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ds-foreground"
              >
                <X className="size-3.5" aria-hidden="true" />
              </button>
            ) : null}
          </div>

          <div
            role="group"
            aria-label="Filter connectors"
            className="inline-flex items-center gap-0.5 rounded-ds-sm border border-ds-line bg-ds-rail p-1"
          >
            {filterTabs.map((tab) => {
              const active = filter === tab.id
              return (
                <button
                  key={tab.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => onFilterChange(tab.id)}
                  className={cn(
                    'aui-num inline-flex h-7 items-center gap-1.5 rounded-[5px] px-3 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ds-foreground',
                    active
                      ? 'bg-ds-card text-ds-foreground shadow-xs'
                      : 'text-ds-muted hover:text-ds-foreground'
                  )}
                >
                  <span>{tab.label}</span>
                  <span className="text-ds-dim">{tab.count}</span>
                </button>
              )
            })}
          </div>
        </div>

        {showCategoryPills ? (
          <div
            data-slot="connect-category-pills"
            role="group"
            aria-label="Filter by category"
            className="flex flex-wrap items-center gap-1.5"
          >
            <button
              type="button"
              aria-pressed={activeCategory === 'all'}
              onClick={() => handleCategoryChange('all')}
              className={cn(
                'aui-num inline-flex h-7 items-center gap-1.5 rounded-full border px-2.5 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ds-foreground',
                activeCategory === 'all'
                  ? 'border-ds-foreground bg-ds-foreground text-ds-card'
                  : 'border-ds-line bg-ds-card text-ds-muted hover:border-ds-line-strong hover:text-ds-foreground'
              )}
            >
              <span>All categories</span>
              <span className={activeCategory === 'all' ? 'opacity-75' : 'text-ds-dim'}>
                {statusFiltered.length}
              </span>
            </button>
            {categoryCounts.map((entry) => {
              const active = activeCategory === entry.category
              return (
                <button
                  key={entry.category}
                  type="button"
                  data-category-pill={entry.category}
                  aria-pressed={active}
                  onClick={() => handleCategoryChange(active ? 'all' : entry.category)}
                  className={cn(
                    'aui-num inline-flex h-7 items-center gap-1.5 rounded-full border px-2.5 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ds-foreground',
                    active
                      ? 'border-ds-foreground bg-ds-foreground text-ds-card'
                      : 'border-ds-line bg-ds-card text-ds-muted hover:border-ds-line-strong hover:text-ds-foreground'
                  )}
                >
                  <span>{entry.label}</span>
                  <span className={active ? 'opacity-75' : 'text-ds-dim'}>{entry.count}</span>
                </button>
              )
            })}
          </div>
        ) : null}
      </div>

      {filtered.length === 0 ? (
        <div
          data-slot="connect-catalog-empty"
          className="flex flex-col items-center justify-center gap-2 rounded-ds-md border border-ds-line bg-ds-card px-6 py-12 text-center"
        >
          <p className="text-sm font-medium text-ds-foreground">No matching connectors</p>
          <p className="text-xs text-ds-muted">
            {hasSearch
              ? 'Try another search term, category, or switch back to all connectors.'
              : activeCategory !== 'all'
                ? `No connectors in ${getConnectDomainCategoryMeta(activeCategory).label} for this view.`
                : filter === 'connected'
                  ? 'Connect a service from Available to see it here.'
                  : 'No connectors available in this view.'}
          </p>
          {filter !== 'all' || hasSearch || activeCategory !== 'all' ? (
            <Button
              variant="secondary"
              size="sm"
              className="mt-1"
              onClick={() => {
                onFilterChange('all')
                onSearchQueryChange('')
                handleCategoryChange('all')
              }}
            >
              Show all connectors
            </Button>
          ) : null}
        </div>
      ) : showDomainGrouped ? (
        <div className="flex flex-col gap-6">
          {pinnedConnectedItems.length > 0 ? (
            <section
              data-slot="connect-catalog-section"
              data-section-id="connected"
              aria-label={connectedHeading}
              className="flex flex-col gap-2.5"
            >
              <div className="flex items-center gap-2">
                <h2 className="text-xs font-semibold tracking-wide text-ds-muted uppercase">
                  {connectedHeading}
                </h2>
                <span className="aui-num text-[0.6875rem] text-ds-dim">
                  {pinnedConnectedItems.length}
                </span>
              </div>
              {renderCards(pinnedConnectedItems)}
            </section>
          ) : null}

          {domainGroups.length > 1 || (filter === 'all' && pinnedConnectedItems.length > 0)
            ? domainGroups.map(({ meta, items: groupItems }) => (
                <section
                  key={meta.id}
                  data-slot="connect-catalog-section"
                  data-section-id={meta.id}
                  aria-label={meta.label}
                  className="flex flex-col gap-2.5"
                >
                  <div className="flex items-center gap-2">
                    <h2 className="text-xs font-semibold tracking-wide text-ds-muted uppercase">
                      {meta.label}
                    </h2>
                    <span className="aui-num text-[0.6875rem] text-ds-dim">
                      {groupItems.length}
                    </span>
                  </div>
                  {renderCards(groupItems)}
                </section>
              ))
            : renderCards(filtered)}
        </div>
      ) : showLegacyGrouped ? (
        <div className="flex flex-col gap-6">
          {externalItems.length > 0 ? (
            <section aria-label={externalHeading} className="flex flex-col gap-2.5">
              <h2 className="text-xs font-semibold tracking-wide text-ds-muted uppercase">
                {externalHeading}
              </h2>
              {renderCards(externalItems)}
            </section>
          ) : null}

          {internalItems.length > 0 ? (
            <section aria-label={internalHeading} className="flex flex-col gap-2.5">
              <h2 className="text-xs font-semibold tracking-wide text-ds-muted uppercase">
                {internalHeading}
              </h2>
              {renderCards(internalItems)}
            </section>
          ) : null}
        </div>
      ) : (
        renderCards(filtered)
      )}
    </div>
  )
}

interface PermissionsDraft {
  readonly syncConnectionId: string
  readonly readCatalog: readonly string[]
  readonly writeCatalog: readonly string[]
  readonly selectedReads: readonly string[]
  readonly selectedWrites: readonly string[]
  readonly toolDescriptions: ReadonlyMap<string, string>
  readonly syncNotice: {
    readonly message: string
    readonly tone: 'success' | 'neutral'
  } | null
  readonly syncedCatalog: ConnectDiscoveredCatalog | null
  readonly timeoutSec: string
  readonly maxKib: string
  readonly timeoutEdited: boolean
  readonly maxKibEdited: boolean
}

function mergeDiscoveredToolsIntoPermissionsDraft(
  connector: ConnectCatalogItem,
  prev: PermissionsDraft,
  discovered: ConnectDiscoveredCatalog
): PermissionsDraft {
  const {
    readTools: discoveredReads,
    writeTools: discoveredWrites,
    descriptions,
  } = partitionDiscoveredConnectTools(discovered)

  const governedWriteSet = new Set<string>([
    ...connector.allowedWriteTools,
    ...(connector.preset?.allowedWriteTools ?? []),
  ])
  const effectiveWriteSet = new Set<string>([...discoveredWrites, ...governedWriteSet])
  const effectiveReads = discoveredReads.filter((name) => !effectiveWriteSet.has(name))
  const effectiveWrites = uniqueStrings(
    discoveredWrites,
    discoveredReads.filter((name) => governedWriteSet.has(name))
  )
  const effectiveReadSet = new Set<string>(effectiveReads)
  const validDiscoveredCount = effectiveReads.length + effectiveWrites.length

  const nextDescriptions = new Map(prev.toolDescriptions)
  for (const [name, desc] of descriptions) {
    nextDescriptions.set(name, desc)
  }

  const nextReadCatalog = uniqueStrings(
    prev.readCatalog.filter((name) => !effectiveWriteSet.has(name)),
    effectiveReads
  )
  const nextWriteCatalog = uniqueStrings(
    prev.writeCatalog.filter((name) => governedWriteSet.has(name) || !effectiveReadSet.has(name)),
    effectiveWrites
  )
  const nextSelectedReads =
    prev.selectedReads.length === 0 && effectiveReads.length > 0
      ? effectiveReads
      : prev.selectedReads.filter((name) => !effectiveWriteSet.has(name))
  const nextSelectedWrites = prev.selectedWrites.filter(
    (name) => governedWriteSet.has(name) || !effectiveReadSet.has(name)
  )

  if (validDiscoveredCount === 0) {
    return {
      ...prev,
      syncConnectionId: discovered.connectionId,
      toolDescriptions: nextDescriptions,
      syncedCatalog: null,
      syncNotice: {
        message: 'Upstream server returned no tools.',
        tone: 'neutral',
      },
    }
  }

  const unsavedCount = countUnsavedDiscoveredConnectTools(connector, discovered)
  const readsWillChange = !sameToolSet(nextSelectedReads, connector.allowedReadTools)
  const writesWillChange = !sameToolSet(nextSelectedWrites, connector.allowedWriteTools)
  const toolNoun = validDiscoveredCount === 1 ? 'tool' : 'tools'
  const syncNotice =
    unsavedCount === 0 && !readsWillChange && !writesWillChange
      ? {
          message: `Synced ${validDiscoveredCount} live ${toolNoun} (${effectiveReads.length} read-only, ${effectiveWrites.length} write). Already up to date.`,
          tone: 'neutral' as const,
        }
      : {
          message: `Synced ${validDiscoveredCount} live ${toolNoun} (${effectiveReads.length} read-only, ${effectiveWrites.length} write). Review and save permissions.`,
          tone: 'success' as const,
        }

  return {
    ...prev,
    syncConnectionId: discovered.connectionId,
    readCatalog: nextReadCatalog,
    writeCatalog: nextWriteCatalog,
    selectedReads: nextSelectedReads,
    selectedWrites: nextSelectedWrites,
    toolDescriptions: nextDescriptions,
    syncedCatalog: discovered,
    syncNotice,
  }
}

function buildInitialPermissionsDraft(
  connector: ConnectCatalogItem,
  initialDiscoveredCatalog?: ConnectDiscoveredCatalog | null
): PermissionsDraft {
  const verifiedConnections = connector.connections.filter(
    (connection) => connection.status === 'verified'
  )
  const initialSavedWriteSet = new Set(connector.allowedWriteTools)
  const initialSavedReads = uniqueStrings(connector.allowedReadTools).filter(
    (name) => !initialSavedWriteSet.has(name)
  )
  const initialSavedReadSet = new Set(initialSavedReads)
  const initialWriteCatalog = uniqueStrings(
    (connector.preset?.allowedWriteTools ?? []).filter((name) => !initialSavedReadSet.has(name)),
    connector.allowedWriteTools
  )
  const initialWriteCatalogSet = new Set(initialWriteCatalog)
  const initialReadCatalog = uniqueStrings(
    (connector.preset?.allowedReadTools ?? []).filter((name) => !initialWriteCatalogSet.has(name)),
    initialSavedReads
  )

  const baseDraft: PermissionsDraft = {
    syncConnectionId: verifiedConnections[0]?.connectionId ?? '',
    readCatalog: initialReadCatalog,
    writeCatalog: initialWriteCatalog,
    selectedReads: initialSavedReads,
    selectedWrites: uniqueStrings(connector.allowedWriteTools),
    toolDescriptions: new Map<string, string>(),
    syncNotice: null,
    syncedCatalog: null,
    timeoutSec: String(connector.timeoutMs / 1000),
    maxKib: String(connector.maxResponseBytes / 1024),
    timeoutEdited: false,
    maxKibEdited: false,
  }

  if (matchesVerifiedConnectDiscovery(connector, initialDiscoveredCatalog)) {
    const partitioned = partitionDiscoveredConnectTools(initialDiscoveredCatalog)
    if (partitioned.readTools.length + partitioned.writeTools.length > 0) {
      return mergeDiscoveredToolsIntoPermissionsDraft(
        connector,
        baseDraft,
        initialDiscoveredCatalog
      )
    }
  }

  return baseDraft
}

interface PermissionsPanelProps {
  readonly connector: ConnectCatalogItem
  readonly busy: boolean
  readonly savedNotice: boolean
  readonly externalDraft: PermissionsDraft | null
  readonly initialDiscoveredCatalog?: ConnectDiscoveredCatalog | null
  readonly onDraftChange: (updater: (prev: PermissionsDraft | null) => PermissionsDraft) => void
  readonly onClearSavedNotice: () => void
  readonly onSavedNotice: () => void
  readonly onConnect: (connector: ConnectCatalogItem) => void | Promise<void>
  readonly onConfigureInternal?: (connector: ConnectCatalogItem) => void | Promise<void>
  readonly onDiscoverTools?: (
    connector: ConnectCatalogItem,
    connectionId: string
  ) => Promise<ConnectDiscoveredCatalog | null>
  readonly onSavePolicy: (
    connector: ConnectCatalogItem,
    patch: ConnectPolicyPatch
  ) => boolean | Promise<boolean>
}

function PermissionsPanel({
  connector,
  busy,
  savedNotice,
  externalDraft,
  initialDiscoveredCatalog,
  onDraftChange,
  onClearSavedNotice,
  onSavedNotice,
  onConnect,
  onConfigureInternal,
  onDiscoverTools,
  onSavePolicy,
}: PermissionsPanelProps) {
  const idPrefix = useId()
  const mountedRef = useRef(true)
  const syncRequestIdRef = useRef(0)
  const canEdit = connector.server !== null
  const verifiedConnections = connector.connections.filter(
    (connection) => connection.status === 'verified'
  )

  useEffect(() => {
    mountedRef.current = true
    return () => {
      mountedRef.current = false
    }
  }, [])

  const defaultDraft = useMemo(
    () => buildInitialPermissionsDraft(connector, initialDiscoveredCatalog),
    [connector, initialDiscoveredCatalog]
  )
  const draft = externalDraft ?? defaultDraft

  const {
    syncConnectionId,
    readCatalog,
    writeCatalog,
    selectedReads,
    selectedWrites,
    toolDescriptions,
    syncNotice,
    timeoutSec,
    maxKib,
    timeoutEdited,
    maxKibEdited,
  } = draft

  const selectedReadSet = useMemo(() => new Set(selectedReads), [selectedReads])
  const selectedWriteSet = useMemo(() => new Set(selectedWrites), [selectedWrites])

  function updateDraft(updater: (prev: PermissionsDraft) => PermissionsDraft) {
    onDraftChange((prev) => updater(prev ?? defaultDraft))
  }

  const verifiedConnection =
    verifiedConnections.find((connection) => connection.connectionId === syncConnectionId) ??
    verifiedConnections[0] ??
    null
  const canSync =
    canEdit &&
    connector.state === 'connected' &&
    Boolean(verifiedConnection) &&
    Boolean(onDiscoverTools)

  const [syncing, setSyncing] = useState(false)
  const [syncError, setSyncError] = useState<string | null>(null)
  const [newReadTool, setNewReadTool] = useState('')
  const [newWriteTool, setNewWriteTool] = useState('')
  const [readToolError, setReadToolError] = useState<string | null>(null)
  const [writeToolError, setWriteToolError] = useState<string | null>(null)

  const parsedTimeoutMs = Math.round(Number(timeoutSec) * 1000)
  const parsedMaxBytes = Math.round(Number(maxKib) * 1024)

  const limitsError = validateConnectPolicyLimits({
    ...(timeoutEdited ? { timeoutMs: parsedTimeoutMs } : {}),
    ...(maxKibEdited ? { maxResponseBytes: parsedMaxBytes } : {}),
  })

  const readsChanged = !sameToolSet(selectedReads, connector.allowedReadTools)
  const writesChanged = !sameToolSet(selectedWrites, connector.allowedWriteTools)
  const timeoutChanged = timeoutEdited && parsedTimeoutMs !== connector.timeoutMs
  const maxBytesChanged = maxKibEdited && parsedMaxBytes !== connector.maxResponseBytes
  const isDirty = canEdit && (readsChanged || writesChanged || timeoutChanged || maxBytesChanged)

  async function handleSyncLiveTools() {
    if (!canSync || !verifiedConnection || !onDiscoverTools || syncing || busy) return
    const targetConnectionId = verifiedConnection.connectionId
    const requestId = syncRequestIdRef.current + 1
    syncRequestIdRef.current = requestId
    onClearSavedNotice()
    setSyncError(null)
    updateDraft((prev) => ({ ...prev, syncNotice: null }))
    setSyncing(true)
    try {
      const discovered = await onDiscoverTools(connector, targetConnectionId)
      if (!mountedRef.current || syncRequestIdRef.current !== requestId) return
      if (
        !matchesVerifiedConnectDiscovery(connector, discovered) ||
        discovered.connectionId !== targetConnectionId
      ) {
        return
      }
      updateDraft((prev) => mergeDiscoveredToolsIntoPermissionsDraft(connector, prev, discovered))
    } catch {
      if (mountedRef.current && syncRequestIdRef.current === requestId) {
        setSyncError('Unable to sync tools from upstream server.')
      }
    } finally {
      if (mountedRef.current && syncRequestIdRef.current === requestId) {
        setSyncing(false)
      }
    }
  }

  function toggleTool(tool: string, kind: 'read' | 'write', checked: boolean) {
    onClearSavedNotice()
    const updater = (prev: readonly string[]) =>
      checked ? (prev.includes(tool) ? prev : [...prev, tool]) : prev.filter((t) => t !== tool)
    updateDraft((prev) => {
      if (kind === 'read') {
        return {
          ...prev,
          selectedReads: updater(prev.selectedReads),
          selectedWrites: checked
            ? prev.selectedWrites.filter((t) => t !== tool)
            : prev.selectedWrites,
        }
      }
      return {
        ...prev,
        selectedWrites: updater(prev.selectedWrites),
        selectedReads: checked ? prev.selectedReads.filter((t) => t !== tool) : prev.selectedReads,
      }
    })
  }

  function handleAddCustomTool(kind: 'read' | 'write') {
    if (busy || syncing) return
    const raw = (kind === 'read' ? newReadTool : newWriteTool).trim()
    if (!raw) return
    if (!isValidUpstreamToolName(raw)) {
      const msg =
        'Tool names may contain 1 to 95 letters, numbers, "_", ".", and "-" (no "__" delimiter).'
      if (kind === 'read') {
        setReadToolError(msg)
      } else {
        setWriteToolError(msg)
      }
      return
    }
    onClearSavedNotice()
    if (kind === 'read') {
      setReadToolError(null)
      updateDraft((prev) => ({
        ...prev,
        writeCatalog: prev.writeCatalog.filter((t) => t !== raw),
        selectedWrites: prev.selectedWrites.filter((t) => t !== raw),
        readCatalog: prev.readCatalog.includes(raw) ? prev.readCatalog : [...prev.readCatalog, raw],
        selectedReads: prev.selectedReads.includes(raw)
          ? prev.selectedReads
          : [...prev.selectedReads, raw],
      }))
      setNewReadTool('')
    } else {
      setWriteToolError(null)
      updateDraft((prev) => ({
        ...prev,
        readCatalog: prev.readCatalog.filter((t) => t !== raw),
        selectedReads: prev.selectedReads.filter((t) => t !== raw),
        writeCatalog: prev.writeCatalog.includes(raw)
          ? prev.writeCatalog
          : [...prev.writeCatalog, raw],
        selectedWrites: prev.selectedWrites.includes(raw)
          ? prev.selectedWrites
          : [...prev.selectedWrites, raw],
      }))
      setNewWriteTool('')
    }
  }

  async function handleSave() {
    if (!canEdit || busy || syncing || limitsError || !isDirty) return
    const ok = await onSavePolicy(connector, {
      ...(readsChanged ? { allowedReadTools: selectedReads } : {}),
      ...(writesChanged ? { allowedWriteTools: selectedWrites } : {}),
      ...(timeoutChanged ? { timeoutMs: parsedTimeoutMs } : {}),
      ...(maxBytesChanged ? { maxResponseBytes: parsedMaxBytes } : {}),
    })
    if (!mountedRef.current) return
    if (ok) {
      onSavedNotice()
    }
  }

  const isInternalTemplate = isInternalServiceTemplate(connector) && Boolean(onConfigureInternal)
  const hasNoConfiguredTools = readCatalog.length === 0 && writeCatalog.length === 0

  return (
    <div className="flex flex-1 flex-col overflow-hidden">
      <div className="flex flex-1 flex-col gap-5 overflow-y-auto px-6 py-5">
        {!canEdit ? (
          <p className="rounded-ds-sm border border-ds-line bg-ds-subtle px-3.5 py-2.5 text-xs text-ds-muted">
            Previewing default tool permissions. Connect this connector to customize allowed tools
            and connection limits.
          </p>
        ) : null}

        {canSync ? (
          <div
            data-slot="connect-sync-tools-bar"
            className="flex flex-wrap items-center justify-between gap-2.5 rounded-ds-sm border border-ds-line bg-ds-subtle px-3.5 py-2.5"
          >
            <div className="min-w-0 flex-1 text-xs text-ds-muted">
              {hasNoConfiguredTools
                ? 'No tools allowlisted yet. Pull the live catalog from this server to select read-only and write tools.'
                : 'Refresh the upstream tool list to discover new or renamed tools.'}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {verifiedConnections.length > 1 && verifiedConnection ? (
                <select
                  aria-label="Account for live tool sync"
                  value={verifiedConnection.connectionId}
                  onChange={(e) => {
                    const nextConnId = e.target.value
                    updateDraft((prev) => ({ ...prev, syncConnectionId: nextConnId }))
                  }}
                  disabled={busy || syncing}
                  className="h-8 rounded-ds-sm border border-ds-line-strong bg-ds-card px-2 text-xs text-ds-foreground focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ds-foreground"
                >
                  {verifiedConnections.map((conn) => (
                    <option key={conn.connectionId} value={conn.connectionId}>
                      {formatConnectAccountLabel(conn)} ({conn.accountSlug ?? 'default'})
                    </option>
                  ))}
                </select>
              ) : null}
              <Button
                variant={hasNoConfiguredTools ? 'primary' : 'secondary'}
                size="sm"
                type="button"
                disabled={busy || syncing}
                onClick={() => void handleSyncLiveTools()}
              >
                <RefreshCw
                  className={cn('size-3.5', syncing && 'motion-safe:animate-spin')}
                  aria-hidden="true"
                />
                {syncing ? 'Syncing…' : 'Sync live tools'}
              </Button>
            </div>
          </div>
        ) : null}

        {syncNotice ? (
          <p
            role="status"
            className={cn(
              'rounded-ds-sm border border-ds-line px-3.5 py-2 text-xs font-medium',
              syncNotice.tone === 'success'
                ? 'bg-ds-success-soft text-ds-success'
                : 'bg-ds-subtle text-ds-muted'
            )}
          >
            {syncNotice.message}
          </p>
        ) : null}

        {syncError ? (
          <p role="alert" className="text-xs font-medium text-ds-danger">
            {syncError}
          </p>
        ) : null}

        <section className="flex flex-col gap-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-xs font-semibold tracking-wide text-ds-foreground uppercase">
              Read-only tools
            </h3>
            <div className="flex items-center gap-2.5">
              {canEdit && readCatalog.length > 1 ? (
                <div className="flex items-center gap-2 text-xs">
                  <button
                    type="button"
                    disabled={busy || syncing}
                    onClick={() => {
                      onClearSavedNotice()
                      updateDraft((prev) => {
                        const readSet = new Set(prev.readCatalog)
                        return {
                          ...prev,
                          selectedReads: [...prev.readCatalog],
                          selectedWrites: prev.selectedWrites.filter((t) => !readSet.has(t)),
                        }
                      })
                    }}
                    className="font-medium text-ds-muted underline-offset-2 hover:text-ds-foreground hover:underline disabled:opacity-50"
                  >
                    Select all
                  </button>
                  <button
                    type="button"
                    disabled={busy || syncing}
                    onClick={() => {
                      onClearSavedNotice()
                      updateDraft((prev) => ({ ...prev, selectedReads: [] }))
                    }}
                    className="font-medium text-ds-muted underline-offset-2 hover:text-ds-foreground hover:underline disabled:opacity-50"
                  >
                    Clear
                  </button>
                </div>
              ) : null}
              <span className="aui-num text-xs text-ds-muted">{selectedReads.length} selected</span>
            </div>
          </div>

          {readCatalog.length > 0 ? (
            <div className="flex flex-col divide-y divide-ds-line rounded-ds-sm border border-ds-line bg-ds-card">
              {readCatalog.map((tool, index) => {
                const checked = selectedReadSet.has(tool)
                const id = `${idPrefix}-read-${index}`
                const description = toolDescriptions.get(tool)
                return (
                  <label
                    key={tool}
                    htmlFor={id}
                    className={cn(
                      'flex items-start gap-3 px-3 py-2.5 text-xs',
                      canEdit ? 'cursor-pointer hover:bg-ds-subtle' : 'opacity-85'
                    )}
                  >
                    <Checkbox
                      id={id}
                      checked={checked}
                      disabled={!canEdit || busy || syncing}
                      className="mt-0.5"
                      onCheckedChange={(value) => toggleTool(tool, 'read', value === true)}
                    />
                    <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                      <code className="aui-mono min-w-0 truncate text-ds-foreground">{tool}</code>
                      {description ? (
                        <span className="line-clamp-2 text-[0.6875rem] leading-snug text-ds-muted">
                          {description}
                        </span>
                      ) : null}
                    </div>
                  </label>
                )
              })}
            </div>
          ) : (
            <p className="rounded-ds-sm border border-ds-line bg-ds-subtle px-3 py-2.5 text-xs text-ds-muted">
              No read tools configured yet.
            </p>
          )}

          {canEdit ? (
            <div className="flex items-center gap-2">
              <Input
                value={newReadTool}
                disabled={busy || syncing}
                onChange={(e) => {
                  setReadToolError(null)
                  setNewReadTool(e.target.value)
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !busy && !syncing) {
                    e.preventDefault()
                    handleAddCustomTool('read')
                  }
                }}
                placeholder="Add read tool name (for example, orders_list)"
                aria-label="Add custom read tool"
                className="h-8 text-xs"
              />
              <Button
                variant="secondary"
                size="sm"
                type="button"
                disabled={busy || syncing}
                onClick={() => handleAddCustomTool('read')}
              >
                <Plus className="size-3.5" aria-hidden="true" />
                Add
              </Button>
            </div>
          ) : null}

          {readToolError ? (
            <p role="alert" className="text-xs font-medium text-ds-danger">
              {readToolError}
            </p>
          ) : null}
        </section>

        <section className="flex flex-col gap-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <h3 className="text-xs font-semibold tracking-wide text-ds-foreground uppercase">
                Governed writes
              </h3>
              <Badge tone="warn">Requires Action Ledger</Badge>
            </div>
            <span className="aui-num text-xs text-ds-muted">{selectedWrites.length} selected</span>
          </div>

          {writeCatalog.length > 0 ? (
            <div className="flex flex-col divide-y divide-ds-line rounded-ds-sm border border-ds-line bg-ds-card">
              {writeCatalog.map((tool, index) => {
                const checked = selectedWriteSet.has(tool)
                const id = `${idPrefix}-write-${index}`
                const description = toolDescriptions.get(tool)
                return (
                  <label
                    key={tool}
                    htmlFor={id}
                    className={cn(
                      'flex items-start gap-3 px-3 py-2.5 text-xs',
                      canEdit ? 'cursor-pointer hover:bg-ds-subtle' : 'opacity-85'
                    )}
                  >
                    <Checkbox
                      id={id}
                      checked={checked}
                      disabled={!canEdit || busy || syncing}
                      className="mt-0.5"
                      onCheckedChange={(value) => toggleTool(tool, 'write', value === true)}
                    />
                    <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                      <code className="aui-mono min-w-0 truncate text-ds-foreground">{tool}</code>
                      {description ? (
                        <span className="line-clamp-2 text-[0.6875rem] leading-snug text-ds-muted">
                          {description}
                        </span>
                      ) : null}
                    </div>
                  </label>
                )
              })}
            </div>
          ) : (
            <p className="rounded-ds-sm border border-ds-line bg-ds-subtle px-3 py-2.5 text-xs text-ds-muted">
              Read-only. No write tools are enabled for this connector.
            </p>
          )}

          {canEdit ? (
            <div className="flex items-center gap-2">
              <Input
                value={newWriteTool}
                disabled={busy || syncing}
                onChange={(e) => {
                  setWriteToolError(null)
                  setNewWriteTool(e.target.value)
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !busy && !syncing) {
                    e.preventDefault()
                    handleAddCustomTool('write')
                  }
                }}
                placeholder="Add write tool name (for example, orders_refund)"
                aria-label="Add custom write tool"
                className="h-8 text-xs"
              />
              <Button
                variant="secondary"
                size="sm"
                type="button"
                disabled={busy || syncing}
                onClick={() => handleAddCustomTool('write')}
              >
                <Plus className="size-3.5" aria-hidden="true" />
                Add
              </Button>
            </div>
          ) : null}

          {writeToolError ? (
            <p role="alert" className="text-xs font-medium text-ds-danger">
              {writeToolError}
            </p>
          ) : null}
        </section>

        <Separator />

        <details className="group rounded-ds-sm border border-ds-line bg-ds-subtle">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-2 px-3.5 py-2.5 text-xs font-medium text-ds-foreground">
            <span className="flex items-center gap-1.5">
              <ChevronRight
                className="size-3.5 text-ds-muted transition-transform group-open:rotate-90"
                aria-hidden="true"
              />
              Connection limits &amp; details
            </span>
            <span className="aui-num text-ds-muted">
              {formatTimeoutSeconds(connector.timeoutMs)}s ·{' '}
              {Math.round(connector.maxResponseBytes / 1024)} KiB
            </span>
          </summary>

          <div className="flex flex-col gap-3.5 border-t border-ds-line px-3.5 py-3.5 text-xs">
            <div className="flex flex-col gap-1">
              <span className="font-medium text-ds-muted">Endpoint</span>
              <code className="aui-mono break-all text-ds-foreground">
                {formatEndpointFallback(connector)}
              </code>
            </div>

            <div className="flex items-center justify-between gap-2">
              <span className="font-medium text-ds-muted">Auth protocol</span>
              <span className="text-ds-foreground">{formatAuthMode(connector.authMode)}</span>
            </div>

            <div className="grid grid-cols-2 gap-3 pt-1">
              <div className="flex flex-col gap-1">
                <Label htmlFor={`${idPrefix}-timeout-sec`} className="text-xs">
                  Timeout (seconds)
                </Label>
                <Input
                  id={`${idPrefix}-timeout-sec`}
                  type="number"
                  min={0.5}
                  max={120}
                  step={0.5}
                  disabled={!canEdit || busy || syncing}
                  value={timeoutSec}
                  onChange={(e) => {
                    onClearSavedNotice()
                    const nextVal = e.target.value
                    updateDraft((prev) => ({
                      ...prev,
                      timeoutEdited: true,
                      timeoutSec: nextVal,
                    }))
                  }}
                  className="h-8 text-xs"
                />
              </div>

              <div className="flex flex-col gap-1">
                <Label htmlFor={`${idPrefix}-response-kib`} className="text-xs">
                  Response cap (KiB)
                </Label>
                <Input
                  id={`${idPrefix}-response-kib`}
                  type="number"
                  min={4}
                  max={2048}
                  step={4}
                  disabled={!canEdit || busy || syncing}
                  value={maxKib}
                  onChange={(e) => {
                    onClearSavedNotice()
                    const nextVal = e.target.value
                    updateDraft((prev) => ({
                      ...prev,
                      maxKibEdited: true,
                      maxKib: nextVal,
                    }))
                  }}
                  className="h-8 text-xs"
                />
              </div>
            </div>

            {limitsError ? (
              <p role="alert" className="text-xs font-medium text-ds-danger">
                {limitsError}
              </p>
            ) : null}
          </div>
        </details>
      </div>

      <div className="flex items-center justify-between gap-3 border-t border-ds-line bg-ds-card px-6 py-4">
        {canEdit ? (
          <>
            <span className="text-xs text-ds-muted">
              {isDirty ? 'Unsaved changes' : savedNotice ? 'Permissions saved' : 'Up to date'}
            </span>
            <Button
              variant="primary"
              size="sm"
              disabled={!isDirty || busy || syncing || Boolean(limitsError)}
              onClick={() => void handleSave()}
            >
              {busy ? 'Saving…' : 'Save permissions'}
            </Button>
          </>
        ) : isInternalTemplate ? (
          <>
            <span className="text-xs text-ds-muted">Internal signed MCP endpoint</span>
            <Button
              variant="primary"
              size="sm"
              disabled={busy}
              onClick={() => void onConfigureInternal?.(connector)}
            >
              Configure service
            </Button>
          </>
        ) : (
          <>
            <span className="text-xs text-ds-muted">Ready to connect</span>
            <Button
              variant="primary"
              size="sm"
              disabled={busy}
              onClick={() => void onConnect(connector)}
            >
              <Link2 className="size-3.5" aria-hidden="true" />
              {busy
                ? 'Connecting…'
                : isCustomEndpointSetup(connector)
                  ? `Configure ${connector.displayName}`
                  : `Connect ${connector.displayName}`}
            </Button>
          </>
        )}
      </div>
    </div>
  )
}

interface BotAccessPanelProps {
  readonly connector: ConnectCatalogItem
  readonly botInstances: readonly string[]
  readonly busy: boolean
  readonly busyGrantId?: string
  readonly granting: boolean
  readonly now?: Date | string | number
  readonly canSyncTools?: boolean
  readonly unsavedSyncedToolCount?: number
  readonly onOpenPermissions?: () => void
  readonly onConnect: (connector: ConnectCatalogItem) => void | Promise<void>
  readonly onConfigureInternal?: (connector: ConnectCatalogItem) => void | Promise<void>
  readonly onGrantBot: (input: ConnectCreateGrantInput) => boolean | Promise<boolean>
  readonly onRevokeGrant: (grant: ConnectGrantRecord) => void | Promise<void>
}

function BotAccessPanel({
  connector,
  botInstances,
  busy,
  busyGrantId,
  granting,
  now,
  canSyncTools = false,
  unsavedSyncedToolCount = 0,
  onOpenPermissions,
  onConnect,
  onConfigureInternal,
  onGrantBot,
  onRevokeGrant,
}: BotAccessPanelProps) {
  const idPrefix = useId()
  const [defaultNowMs] = useState(() => Date.now())
  const referenceNow = now ?? defaultNowMs
  const verifiedConnections = connector.connections.filter((c) => c.status === 'verified')
  const connById = new Map(connector.connections.map((c) => [c.connectionId, c]))
  const availableTools = uniqueStrings(connector.allowedReadTools, connector.allowedWriteTools)
  const botSuggestions = uniqueStrings(botInstances)
  const [selectedConnectionId, setSelectedConnectionId] = useState(
    () => verifiedConnections[0]?.connectionId ?? ''
  )
  const [botId, setBotId] = useState(() => botSuggestions[0] ?? '')
  const [selectedTools, setSelectedTools] = useState<readonly string[]>(() =>
    connector.allowedReadTools.length > 0 ? [...connector.allowedReadTools] : availableTools
  )
  const [customToolsCsv, setCustomToolsCsv] = useState('')
  const [expiryDays, setExpiryDays] = useState('90')
  const [grantError, setGrantError] = useState<string | null>(null)
  const [visibleGrantCount, setVisibleGrantCount] = useState(200)
  const selectedToolSet = useMemo(() => new Set(selectedTools), [selectedTools])
  const visibleGrants =
    connector.grants.length > visibleGrantCount
      ? connector.grants.slice(0, visibleGrantCount)
      : connector.grants
  const remainingGrants = connector.grants.length - visibleGrants.length

  const targetConnection =
    verifiedConnections.find((c) => c.connectionId === selectedConnectionId) ??
    verifiedConnections[0] ??
    null

  function toggleGrantTool(tool: string) {
    setGrantError(null)
    setSelectedTools((prev) =>
      prev.includes(tool) ? prev.filter((item) => item !== tool) : [...prev, tool]
    )
  }

  async function handleGrantSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (granting || !targetConnection) return
    setGrantError(null)

    const trimmedBot = botId.trim()
    if (!trimmedBot) {
      setGrantError('Enter a bot instance identifier.')
      return
    }

    const customTools = customToolsCsv
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
    const allowedTools = uniqueStrings(selectedTools, customTools)
    if (allowedTools.length === 0) {
      setGrantError('Select at least one tool to grant.')
      return
    }

    const invalidTool = allowedTools.find((t) => !isValidUpstreamToolName(t))
    if (invalidTool) {
      setGrantError(`Invalid tool name "${invalidTool}".`)
      return
    }

    const days = Number.parseInt(expiryDays, 10)
    const validDays = Number.isFinite(days) && days >= 1 && days <= 3650 ? days : 90
    const expiresAt = new Date(Date.now() + validDays * 24 * 60 * 60 * 1000).toISOString()

    const ok = await onGrantBot({
      botInstanceId: trimmedBot,
      connectionId: targetConnection.connectionId,
      expectedConnectionRevision: targetConnection.revision,
      allowedTools,
      expiresAt,
    })
    if (ok) {
      setCustomToolsCsv('')
    }
  }

  const isInternalTemplate = isInternalServiceTemplate(connector) && Boolean(onConfigureInternal)

  return (
    <div className="flex flex-1 flex-col gap-5 overflow-y-auto px-6 py-5">
      <section className="flex flex-col gap-2.5">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-xs font-semibold tracking-wide text-ds-foreground uppercase">
            Bot grants
          </h3>
          <span className="aui-num text-xs text-ds-muted">{connector.grants.length}</span>
        </div>

        {connector.grants.length > 0 ? (
          <div className="flex flex-col gap-2.5">
            {visibleGrants.map((grant) => {
              const grantConn = connById.get(grant.connectionId)
              const isExpired = isConnectGrantExpired(grant, referenceNow)
              const isStale = Boolean(grantConn && grant.connectionRevision !== grantConn.revision)
              const previewTools = grant.allowedTools.slice(0, 4)
              const extraCount = Math.max(0, grant.allowedTools.length - previewTools.length)
              return (
                <div
                  key={grant.grantId}
                  className="flex flex-col gap-2.5 rounded-ds-sm border border-ds-line bg-ds-card p-3.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center gap-1.5 text-sm font-medium text-ds-foreground">
                        <Bot className="size-3.5 text-ds-muted" aria-hidden="true" />
                        {grant.botInstanceId}
                      </span>
                      {connector.connections.length > 1 && grantConn ? (
                        <span className="text-xs text-ds-muted">
                          {formatConnectAccountLabel(grantConn)}{' '}
                          <code className="aui-mono text-[0.6875rem] text-ds-dim">
                            ({grantConn.accountSlug ?? 'default'})
                          </code>
                        </span>
                      ) : null}
                      {isExpired ? (
                        <Badge tone="neutral">Expired</Badge>
                      ) : isStale ? (
                        <Badge tone="warn">Superseded</Badge>
                      ) : (
                        <Badge tone="ok">Active</Badge>
                      )}
                    </div>
                    <Button
                      variant="secondary"
                      size="sm"
                      disabled={busyGrantId === grant.grantId}
                      aria-label={
                        connector.connections.length > 1 && grantConn
                          ? `Revoke grant for ${grant.botInstanceId} on ${formatConnectAccountLabel(grantConn)}`
                          : `Revoke grant for ${grant.botInstanceId}`
                      }
                      onClick={() => void onRevokeGrant(grant)}
                    >
                      {busyGrantId === grant.grantId ? 'Revoking…' : 'Revoke'}
                    </Button>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    {previewTools.map((tool) => (
                      <code
                        key={tool}
                        className="aui-mono max-w-full break-all rounded bg-ds-subtle px-1.5 py-0.5 text-[0.6875rem] text-ds-muted"
                      >
                        {tool}
                      </code>
                    ))}
                    {extraCount > 0 ? (
                      <span className="aui-num text-[0.6875rem] text-ds-dim">
                        +{extraCount} more
                      </span>
                    ) : null}
                  </div>

                  <div className="aui-num text-[0.6875rem] text-ds-dim">
                    {grant.allowedTools.length} {grant.allowedTools.length === 1 ? 'tool' : 'tools'}{' '}
                    · {isExpired ? 'Expired' : 'Expires'} {formatConnectShortDate(grant.expiresAt)}
                  </div>
                </div>
              )
            })}
            {remainingGrants > 0 ? (
              <div
                data-slot="connect-grants-pagination"
                className="flex flex-wrap items-center justify-between gap-2 rounded-ds-sm border border-ds-line bg-ds-subtle px-3 py-2 text-xs text-ds-muted"
              >
                <span className="aui-num">
                  Showing {visibleGrants.length} of {connector.grants.length} grants
                </span>
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={() => setVisibleGrantCount((prev) => prev + 200)}
                >
                  Show {Math.min(200, remainingGrants)} more
                </Button>
              </div>
            ) : null}
          </div>
        ) : (
          <p className="rounded-ds-sm border border-ds-line bg-ds-subtle px-3.5 py-3 text-xs text-ds-muted">
            No bots have access to {connector.displayName} yet.
          </p>
        )}
      </section>

      <Separator />

      {connector.state === 'connected' && targetConnection ? (
        <form onSubmit={(e) => void handleGrantSubmit(e)} className="flex flex-col gap-4">
          <div className="flex flex-col gap-1">
            <h3 className="text-xs font-semibold tracking-wide text-ds-foreground uppercase">
              Grant bot access
            </h3>
            <p className="text-xs text-ds-muted">
              Allow a headless bot instance to invoke specific tools through this connection.
            </p>
          </div>

          {verifiedConnections.length > 1 ? (
            <div className="flex flex-col gap-1.5">
              <Label htmlFor={`${idPrefix}-grant-account`}>Connected account</Label>
              <select
                id={`${idPrefix}-grant-account`}
                value={targetConnection.connectionId}
                onChange={(e) => setSelectedConnectionId(e.target.value)}
                className="h-9 rounded-ds-sm border border-ds-line-strong bg-ds-card px-2.5 text-sm text-ds-foreground focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ds-foreground"
              >
                {verifiedConnections.map((conn) => (
                  <option key={conn.connectionId} value={conn.connectionId}>
                    {formatConnectAccountLabel(conn)} (
                    {conn.accountSlug ? `${conn.accountSlug} · ` : ''}rev {conn.revision})
                  </option>
                ))}
              </select>
            </div>
          ) : null}

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor={`${idPrefix}-grant-bot`}>Bot instance</Label>
              <Input
                id={`${idPrefix}-grant-bot`}
                list={botSuggestions.length > 0 ? `${idPrefix}-bot-list` : undefined}
                required
                value={botId}
                onChange={(e) => {
                  setGrantError(null)
                  setBotId(e.target.value)
                }}
                placeholder="bot-instance-id"
              />
              {botSuggestions.length > 0 ? (
                <datalist id={`${idPrefix}-bot-list`}>
                  {botSuggestions.map((b) => (
                    <option key={b} value={b} />
                  ))}
                </datalist>
              ) : null}
            </div>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor={`${idPrefix}-grant-expiry`}>Grant expiry</Label>
              <select
                id={`${idPrefix}-grant-expiry`}
                value={expiryDays}
                onChange={(e) => setExpiryDays(e.target.value)}
                className="h-9 rounded-ds-sm border border-ds-line-strong bg-ds-card px-2.5 text-sm text-ds-foreground focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ds-foreground"
              >
                <option value="30">30 days</option>
                <option value="90">90 days</option>
                <option value="365">365 days</option>
              </select>
            </div>
          </div>

          {availableTools.length > 0 ? (
            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between gap-2">
                <span
                  id={`${idPrefix}-grant-tools-label`}
                  className="text-xs font-medium text-ds-foreground"
                >
                  Allowed tools
                </span>
                <div className="flex items-center gap-2 text-xs">
                  <button
                    type="button"
                    onClick={() => {
                      setGrantError(null)
                      setSelectedTools(uniqueStrings(connector.allowedReadTools))
                    }}
                    className="text-ds-muted underline-offset-2 hover:text-ds-foreground hover:underline"
                  >
                    Read-only
                  </button>
                  <span className="text-ds-dim">·</span>
                  <button
                    type="button"
                    onClick={() => {
                      setGrantError(null)
                      setSelectedTools(availableTools)
                    }}
                    className="text-ds-muted underline-offset-2 hover:text-ds-foreground hover:underline"
                  >
                    All
                  </button>
                </div>
              </div>

              <div
                role="group"
                aria-labelledby={`${idPrefix}-grant-tools-label`}
                className="flex flex-wrap gap-1.5"
              >
                {availableTools.map((tool) => {
                  const active = selectedToolSet.has(tool)
                  return (
                    <button
                      key={tool}
                      type="button"
                      aria-pressed={active}
                      onClick={() => toggleGrantTool(tool)}
                      className={cn(
                        'aui-mono max-w-full break-all rounded-full border px-2.5 py-1 text-left text-xs transition-colors',
                        active
                          ? 'border-ds-foreground bg-ds-foreground text-ds-card'
                          : 'border-ds-line bg-ds-subtle text-ds-muted hover:border-ds-line-strong hover:text-ds-foreground'
                      )}
                    >
                      {tool}
                    </button>
                  )
                })}
              </div>
            </div>
          ) : null}

          {unsavedSyncedToolCount > 0 ? (
            <div
              data-slot="connect-bot-unsaved-sync-hint"
              className="flex flex-wrap items-center justify-between gap-2.5 rounded-ds-sm border border-ds-line bg-ds-subtle px-3.5 py-2.5"
            >
              <p role="status" className="min-w-0 flex-1 text-xs text-ds-muted">
                <span className="aui-num font-medium text-ds-foreground">
                  {unsavedSyncedToolCount}
                </span>{' '}
                {availableTools.length === 0
                  ? `synced ${unsavedSyncedToolCount === 1 ? 'tool' : 'tools'} in Permissions ${unsavedSyncedToolCount === 1 ? 'is' : 'are'} not saved yet. Save permissions first to select tools here.`
                  : `newly synced ${unsavedSyncedToolCount === 1 ? 'tool' : 'tools'} in Permissions ${unsavedSyncedToolCount === 1 ? 'is' : 'are'} not enabled yet. Review and save permissions to add ${unsavedSyncedToolCount === 1 ? 'it' : 'them'} here.`}
              </p>
              {onOpenPermissions ? (
                <Button type="button" variant="secondary" size="sm" onClick={onOpenPermissions}>
                  Review &amp; save permissions
                </Button>
              ) : null}
            </div>
          ) : availableTools.length === 0 ? (
            <div
              data-slot="connect-bot-empty-tools-hint"
              className="flex flex-wrap items-center justify-between gap-2.5 rounded-ds-sm border border-ds-line bg-ds-subtle px-3.5 py-2.5"
            >
              <p className="min-w-0 flex-1 text-xs text-ds-muted">
                {canSyncTools
                  ? 'No tools are saved on this connector yet. Sync and save tools in Permissions to select them here, or enter tool names manually below.'
                  : 'No tools are saved on this connector yet. Configure and save tools in Permissions to select them here, or enter tool names manually below.'}
              </p>
              {onOpenPermissions ? (
                <Button type="button" variant="secondary" size="sm" onClick={onOpenPermissions}>
                  Go to Permissions
                </Button>
              ) : null}
            </div>
          ) : null}

          <div className="flex flex-col gap-1.5">
            <Label htmlFor={`${idPrefix}-grant-custom`}>
              {availableTools.length > 0
                ? 'Additional tools (optional, comma-separated)'
                : 'Allowed tools (comma-separated)'}
            </Label>
            <Input
              id={`${idPrefix}-grant-custom`}
              value={customToolsCsv}
              onChange={(e) => {
                setGrantError(null)
                setCustomToolsCsv(e.target.value)
              }}
              placeholder="tool_one, tool_two"
              className="text-xs"
            />
          </div>

          {grantError ? (
            <p role="alert" className="text-xs font-medium text-ds-danger">
              {grantError}
            </p>
          ) : null}

          <div>
            <Button variant="primary" size="sm" type="submit" disabled={granting}>
              {granting ? 'Granting…' : 'Grant access'}
            </Button>
          </div>
        </form>
      ) : (
        <div className="flex flex-col items-start gap-3 rounded-ds-sm border border-ds-line bg-ds-subtle p-4">
          <p className="text-xs text-ds-muted">
            {connector.state === 'disabled'
              ? 'Re-enable this connector in Settings and verify its connection before granting bot access.'
              : `Connect ${connector.displayName} first to grant headless bots scoped tool access.`}
          </p>
          {connector.state !== 'disabled' ? (
            isInternalTemplate ? (
              <Button
                variant="primary"
                size="sm"
                disabled={busy}
                onClick={() => void onConfigureInternal?.(connector)}
              >
                Configure service
              </Button>
            ) : (
              <Button
                variant="primary"
                size="sm"
                disabled={busy}
                onClick={() => void onConnect(connector)}
              >
                <Link2 className="size-3.5" aria-hidden="true" />
                {busy
                  ? 'Connecting…'
                  : connector.state === 'reauth_required'
                    ? `Reconnect ${connector.displayName}`
                    : isCustomEndpointSetup(connector)
                      ? `Configure ${connector.displayName}`
                      : `Connect ${connector.displayName}`}
              </Button>
            )
          ) : null}
        </div>
      )}
    </div>
  )
}

interface SettingsPanelProps {
  readonly connector: ConnectCatalogItem
  readonly busy: boolean
  readonly onConnect: (connector: ConnectCatalogItem) => void | Promise<void>
  readonly onConnectApiKey?: (
    connector: ConnectCatalogItem,
    input: ConnectApiKeyInput
  ) => boolean | Promise<boolean>
  readonly onAddAccount?: (
    connector: ConnectCatalogItem,
    input: ConnectAddAccountInput
  ) => boolean | void | Promise<boolean | void>
  readonly onRenameConnection?: (
    connector: ConnectCatalogItem,
    connection: ConnectConnectionRecord,
    input: ConnectRenameConnectionInput
  ) => boolean | Promise<boolean>
  readonly onReconnectConnection?: (
    connector: ConnectCatalogItem,
    connection: ConnectConnectionRecord
  ) => void | Promise<void>
  readonly onDisconnectConnection?: (
    connector: ConnectCatalogItem,
    connection: ConnectConnectionRecord
  ) => void | Promise<void>
  readonly onConfigureInternal?: (connector: ConnectCatalogItem) => void | Promise<void>
  readonly onDisconnect: (connector: ConnectCatalogItem) => void | Promise<void>
  readonly onSavePolicy: (
    connector: ConnectCatalogItem,
    patch: ConnectPolicyPatch
  ) => boolean | Promise<boolean>
  readonly onRemoveServer: (connector: ConnectCatalogItem) => boolean | Promise<boolean>
  readonly onClose?: () => void
}

function SettingsPanel({
  connector,
  busy,
  onConnect,
  onConnectApiKey,
  onAddAccount,
  onRenameConnection,
  onReconnectConnection,
  onDisconnectConnection,
  onConfigureInternal,
  onDisconnect,
  onSavePolicy,
  onRemoveServer,
  onClose,
}: SettingsPanelProps) {
  const idPrefix = useId()
  const [confirmRemove, setConfirmRemove] = useState(false)
  const [editingConnId, setEditingConnId] = useState<string | null>(null)
  const [renameLabel, setRenameLabel] = useState('')
  const [renameUpstreamId, setRenameUpstreamId] = useState('')
  const [renameError, setRenameError] = useState<string | null>(null)
  const [addingAccount, setAddingAccount] = useState(false)
  const [newAccountLabel, setNewAccountLabel] = useState('')
  const [newAccountSlug, setNewAccountSlug] = useState('')
  const [newAccountSlugTouched, setNewAccountSlugTouched] = useState(false)
  const [newApiKey, setNewApiKey] = useState('')
  const [addAccountError, setAddAccountError] = useState<string | null>(null)
  const [rotatingConnId, setRotatingConnId] = useState<string | null>(null)
  const [rotateApiKey, setRotateApiKey] = useState('')
  const [rotateKeyError, setRotateKeyError] = useState<string | null>(null)

  useEffect(() => {
    return () => {
      setNewApiKey('')
      setRotateApiKey('')
    }
  }, [])

  const badge = STATE_BADGE[connector.state]
  const isInternalTemplate = isInternalServiceTemplate(connector) && Boolean(onConfigureInternal)
  const isApiKeyConnector = connector.authMode === 'api_key_bearer'
  const isEnabled = connector.server?.status === 'active'
  const activeAccounts = connector.connections.filter((c) => c.status !== 'revoked')
  const canDisconnect =
    Boolean(connector.connection) &&
    (connector.state === 'connected' || connector.state === 'reauth_required')
  const canAddAdditionalAccount =
    (isApiKeyConnector ? Boolean(onConnectApiKey) : Boolean(onAddAccount)) &&
    Boolean(connector.server) &&
    connector.state !== 'disabled' &&
    !isInternalTemplate

  function beginRename(conn: ConnectConnectionRecord) {
    setRotatingConnId(null)
    setRotateApiKey('')
    setRotateKeyError(null)
    setEditingConnId(conn.connectionId)
    setRenameLabel(formatConnectAccountLabel(conn))
    setRenameUpstreamId(conn.upstreamAccountId ?? '')
    setRenameError(null)
  }

  async function submitRename(event: FormEvent, conn: ConnectConnectionRecord) {
    event.preventDefault()
    if (!onRenameConnection || busy) return
    const trimmed = renameLabel.trim()
    if (!trimmed) {
      setRenameError('Enter a non-empty account label.')
      return
    }
    if (trimmed.length > 128) {
      setRenameError('Account label must be 128 characters or fewer.')
      return
    }
    const trimmedUpstream = renameUpstreamId.trim()
    if (trimmedUpstream.length > 255) {
      setRenameError('Upstream account ID must be 255 characters or fewer.')
      return
    }
    setRenameError(null)
    const ok = await onRenameConnection(connector, conn, {
      accountLabel: trimmed,
      upstreamAccountId: trimmedUpstream ? trimmedUpstream : null,
      expectedRevision: conn.revision,
    })
    if (ok) {
      setEditingConnId(null)
    }
  }

  async function submitAddAccount(event: FormEvent) {
    event.preventDefault()
    if (busy) return
    const trimmedLabel = newAccountLabel.trim()
    if (!trimmedLabel) {
      setAddAccountError('Enter an account label (for example, "Magic Story Prod").')
      return
    }
    if (trimmedLabel.length > 128) {
      setAddAccountError('Account label must be 128 characters or fewer.')
      return
    }
    const rawSlug = newAccountSlug.trim()
    const effectiveSlug = (
      newAccountSlugTouched && rawSlug.length > 0
        ? rawSlug
        : slugifyConnectAccountLabel(trimmedLabel)
    ).toLowerCase()
    if (!isValidConnectAccountSlug(effectiveSlug)) {
      setAddAccountError('Account slug must use lowercase letters, numbers, and hyphens.')
      return
    }
    if (activeAccounts.some((c) => (c.accountSlug ?? 'default') === effectiveSlug)) {
      setAddAccountError(`An active account with slug "${effectiveSlug}" is already connected.`)
      return
    }
    if (isApiKeyConnector) {
      if (!onConnectApiKey) return
      const keyValue = newApiKey.trim()
      if (!isVisibleAsciiApiKey(keyValue)) {
        setAddAccountError(
          'Enter a valid API key (8 to 4096 visible ASCII characters without spaces).'
        )
        return
      }
      setAddAccountError(null)
      setNewApiKey('')
      const ok = await onConnectApiKey(connector, {
        apiKey: keyValue,
        accountLabel: trimmedLabel,
        accountSlug: effectiveSlug,
      })
      if (ok) {
        setAddingAccount(false)
        setNewAccountLabel('')
        setNewAccountSlug('')
        setNewAccountSlugTouched(false)
      }
      return
    }
    if (!onAddAccount) return
    setAddAccountError(null)
    const ok = await onAddAccount(connector, {
      accountLabel: trimmedLabel,
      accountSlug: effectiveSlug,
    })
    if (ok !== false) {
      setAddingAccount(false)
      setNewAccountLabel('')
      setNewAccountSlug('')
      setNewAccountSlugTouched(false)
    }
  }

  async function submitRotateApiKey(event: FormEvent, conn: ConnectConnectionRecord) {
    event.preventDefault()
    if (!onConnectApiKey || busy) return
    const keyValue = rotateApiKey.trim()
    if (!isVisibleAsciiApiKey(keyValue)) {
      setRotateKeyError(
        'Enter a valid API key (8 to 4096 visible ASCII characters without spaces).'
      )
      return
    }
    setRotateKeyError(null)
    setRotateApiKey('')
    const ok = await onConnectApiKey(connector, {
      apiKey: keyValue,
      reconnect: {
        connectionId: conn.connectionId,
        expectedRevision: conn.revision,
      },
    })
    if (ok) {
      setRotatingConnId(null)
    }
  }

  async function handleConfirmRemove() {
    const ok = await onRemoveServer(connector)
    if (ok) {
      setConfirmRemove(false)
      onClose?.()
    }
  }

  return (
    <div className="flex flex-1 flex-col gap-5 overflow-y-auto px-6 py-5">
      <section className="flex flex-col gap-2.5 rounded-ds-sm border border-ds-line bg-ds-subtle p-4 text-xs">
        <div className="flex items-center justify-between gap-2">
          <span className="text-ds-muted">Status</span>
          <div className="flex flex-wrap items-center justify-end gap-1.5">
            <Badge tone={badge.tone}>{badge.label}</Badge>
            {connector.state === 'connected' &&
            connector.connections.some((c) => c.status === 'reauth_required') ? (
              <Badge tone="warn">
                {(() => {
                  const count = connector.connections.filter(
                    (c) => c.status === 'reauth_required'
                  ).length
                  return `${count} ${count === 1 ? 'needs reconnect' : 'need reconnect'}`
                })()}
              </Badge>
            ) : null}
          </div>
        </div>

        <div className="flex items-center justify-between gap-2">
          <span className="text-ds-muted">
            {activeAccounts.length > 1 ? 'Connected accounts' : 'Connected account'}
          </span>
          <span className="truncate font-medium text-ds-foreground">
            {activeAccounts.length > 1
              ? `${activeAccounts.length} accounts`
              : connector.connection
                ? formatConnectAccountLabel(connector.connection)
                : 'None'}
          </span>
        </div>

        <div className="flex items-center justify-between gap-2">
          <span className="text-ds-muted">Protocol</span>
          <span className="text-ds-foreground">{formatAuthMode(connector.authMode)}</span>
        </div>

        {connector.server ? (
          <div className="flex items-center justify-between gap-2">
            <span className="text-ds-muted">Revision</span>
            <span className="aui-num font-medium text-ds-foreground">
              v{connector.server.revision}
            </span>
          </div>
        ) : null}

        <div className="flex flex-col gap-1 border-t border-ds-line pt-2.5">
          <span className="text-ds-muted">Endpoint</span>
          <code className="aui-mono break-all text-ds-foreground">
            {formatEndpointFallback(connector)}
          </code>
        </div>
        {connector.authMode === 'oauth21_static' && connector.staticOAuthConfigured === false ? (
          <p className="border-t border-ds-line pt-2.5 text-xs text-ds-muted">
            Configure the{' '}
            <code className="aui-mono text-ds-foreground">
              {connector.staticOAuthProvider ?? 'static'}
            </code>{' '}
            OAuth app credentials on the Connect gateway before authorizing this connector.
          </p>
        ) : null}
      </section>

      <section className="flex flex-col gap-3">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-xs font-semibold tracking-wide text-ds-foreground uppercase">
            {activeAccounts.length > 0 ? 'Connected accounts' : 'Connection'}
          </h3>
          {canAddAdditionalAccount && !addingAccount ? (
            <Button
              variant="secondary"
              size="sm"
              type="button"
              disabled={busy}
              onClick={() => {
                setAddingAccount(true)
                setAddAccountError(null)
              }}
            >
              <Plus className="size-3.5" aria-hidden="true" />
              Add account
            </Button>
          ) : null}
        </div>

        {addingAccount && canAddAdditionalAccount ? (
          <form
            data-slot="connect-add-account-form"
            onSubmit={(e) => void submitAddAccount(e)}
            className="flex flex-col gap-3 rounded-ds-sm border border-ds-line bg-ds-subtle p-3.5"
          >
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <div className="flex flex-col gap-1">
                <Label htmlFor={`${idPrefix}-add-acct-label`}>Account label</Label>
                <Input
                  id={`${idPrefix}-add-acct-label`}
                  required
                  maxLength={128}
                  disabled={busy}
                  value={newAccountLabel}
                  onChange={(e) => {
                    const next = e.target.value
                    setNewAccountLabel(next)
                    setAddAccountError(null)
                    if (!newAccountSlugTouched) {
                      setNewAccountSlug(next.trim() ? slugifyConnectAccountLabel(next) : '')
                    }
                  }}
                  placeholder="Magic Story Prod"
                  className="h-8 text-xs"
                />
              </div>
              <div className="flex flex-col gap-1">
                <Label htmlFor={`${idPrefix}-add-acct-slug`}>Account slug</Label>
                <Input
                  id={`${idPrefix}-add-acct-slug`}
                  maxLength={64}
                  disabled={busy}
                  value={newAccountSlug}
                  onChange={(e) => {
                    const next = e.target.value.toLowerCase()
                    setNewAccountSlugTouched(next.trim().length > 0)
                    setNewAccountSlug(next)
                    setAddAccountError(null)
                  }}
                  placeholder="magic-story-prod"
                  className="aui-mono h-8 text-xs"
                />
              </div>
            </div>
            {isApiKeyConnector ? (
              <div className="flex flex-col gap-1">
                <Label htmlFor={`${idPrefix}-add-acct-apikey`}>API key (vaulted once)</Label>
                <Input
                  id={`${idPrefix}-add-acct-apikey`}
                  type="password"
                  required
                  minLength={8}
                  maxLength={4096}
                  autoComplete="off"
                  spellCheck={false}
                  disabled={busy}
                  value={newApiKey}
                  onChange={(e) => {
                    setNewApiKey(e.target.value)
                    setAddAccountError(null)
                  }}
                  placeholder="Paste API key or Bearer token…"
                  className="aui-mono h-8 text-xs"
                />
              </div>
            ) : null}
            {addAccountError ? (
              <p role="alert" className="text-xs font-medium text-ds-danger">
                {addAccountError}
              </p>
            ) : null}
            <div className="flex flex-wrap items-center gap-2">
              <Button variant="primary" size="sm" type="submit" disabled={busy}>
                <Link2 className="size-3.5" aria-hidden="true" />
                {busy ? 'Saving…' : isApiKeyConnector ? 'Vault API key' : 'Connect account'}
              </Button>
              <Button
                variant="ghost"
                size="sm"
                type="button"
                disabled={busy}
                onClick={() => {
                  setAddingAccount(false)
                  setNewAccountLabel('')
                  setNewAccountSlug('')
                  setNewAccountSlugTouched(false)
                  setNewApiKey('')
                  setAddAccountError(null)
                }}
              >
                Cancel
              </Button>
            </div>
          </form>
        ) : null}

        {connector.state === 'disabled' && !isInternalTemplate ? (
          <p className="text-xs text-ds-muted">
            Re-enable this connector below to manage or reconnect its accounts.
          </p>
        ) : null}

        {activeAccounts.length > 0 ? (
          <div data-slot="connect-accounts-list" className="flex flex-col gap-2.5">
            {activeAccounts.map((conn) => {
              const label = formatConnectAccountLabel(conn)
              const slug = conn.accountSlug ?? 'default'
              const isEditing = editingConnId === conn.connectionId
              const isRotatingKey = rotatingConnId === conn.connectionId
              const isConnVerified = conn.status === 'verified'
              const isPrimaryConn =
                activeAccounts.length === 1 ||
                conn.connectionId === connector.connection?.connectionId
              const canReconnectRow =
                connector.state !== 'disabled' &&
                (isApiKeyConnector
                  ? Boolean(onConnectApiKey) || Boolean(onReconnectConnection) || isPrimaryConn
                  : Boolean(onReconnectConnection) || isPrimaryConn)
              const canDisconnectRow =
                connector.state !== 'disabled' &&
                (Boolean(onDisconnectConnection) || (canDisconnect && isPrimaryConn))
              return (
                <div
                  key={conn.connectionId}
                  data-slot="connect-account-row"
                  data-account-slug={slug}
                  className="flex flex-col gap-2.5 rounded-ds-sm border border-ds-line bg-ds-card p-3.5"
                >
                  {isEditing ? (
                    <form
                      onSubmit={(e) => void submitRename(e, conn)}
                      className="flex flex-col gap-2.5"
                    >
                      <div className="flex flex-col gap-1">
                        <Label htmlFor={`${idPrefix}-rename-${conn.connectionId}`}>
                          Account label
                        </Label>
                        <Input
                          id={`${idPrefix}-rename-${conn.connectionId}`}
                          required
                          maxLength={128}
                          disabled={busy}
                          value={renameLabel}
                          onChange={(e) => {
                            setRenameLabel(e.target.value)
                            setRenameError(null)
                          }}
                          className="h-8 text-xs"
                        />
                      </div>
                      <div className="flex flex-col gap-1">
                        <Label htmlFor={`${idPrefix}-upstream-${conn.connectionId}`}>
                          Upstream account ID (optional)
                        </Label>
                        <Input
                          id={`${idPrefix}-upstream-${conn.connectionId}`}
                          maxLength={255}
                          disabled={busy}
                          value={renameUpstreamId}
                          onChange={(e) => setRenameUpstreamId(e.target.value)}
                          placeholder="acct_123456"
                          className="aui-mono h-8 text-xs"
                        />
                      </div>
                      {renameError ? (
                        <p role="alert" className="text-xs font-medium text-ds-danger">
                          {renameError}
                        </p>
                      ) : null}
                      <div className="flex flex-wrap items-center gap-2">
                        <Button variant="primary" size="sm" type="submit" disabled={busy}>
                          Save label
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          type="button"
                          disabled={busy}
                          onClick={() => setEditingConnId(null)}
                        >
                          Cancel
                        </Button>
                      </div>
                    </form>
                  ) : isRotatingKey && isApiKeyConnector && onConnectApiKey ? (
                    <form
                      data-slot="connect-rotate-api-key-form"
                      onSubmit={(e) => void submitRotateApiKey(e, conn)}
                      className="flex flex-col gap-2.5"
                    >
                      <div className="flex flex-col gap-1">
                        <Label htmlFor={`${idPrefix}-rotate-${conn.connectionId}`}>
                          New API key for {label}
                        </Label>
                        <Input
                          id={`${idPrefix}-rotate-${conn.connectionId}`}
                          type="password"
                          required
                          minLength={8}
                          maxLength={4096}
                          autoComplete="off"
                          spellCheck={false}
                          disabled={busy}
                          value={rotateApiKey}
                          onChange={(e) => {
                            setRotateApiKey(e.target.value)
                            setRotateKeyError(null)
                          }}
                          placeholder="Paste replacement API key…"
                          className="aui-mono h-8 text-xs"
                        />
                      </div>
                      {rotateKeyError ? (
                        <p role="alert" className="text-xs font-medium text-ds-danger">
                          {rotateKeyError}
                        </p>
                      ) : null}
                      <div className="flex flex-wrap items-center gap-2">
                        <Button variant="primary" size="sm" type="submit" disabled={busy}>
                          {busy ? 'Rotating…' : 'Save rotated key'}
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          type="button"
                          disabled={busy}
                          onClick={() => {
                            setRotatingConnId(null)
                            setRotateApiKey('')
                            setRotateKeyError(null)
                          }}
                        >
                          Cancel
                        </Button>
                      </div>
                    </form>
                  ) : (
                    <>
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="flex min-w-0 flex-1 flex-col gap-1">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="truncate text-xs font-semibold text-ds-foreground">
                              {label}
                            </span>
                            <code className="aui-mono rounded bg-ds-subtle px-1.5 py-0.5 text-[0.6875rem] text-ds-muted">
                              {slug}
                            </code>
                            {connector.state === 'disabled' ? (
                              <Badge tone="neutral">
                                {isConnVerified ? 'Paused' : 'Reconnect needed'}
                              </Badge>
                            ) : (
                              <Badge tone={isConnVerified ? 'ok' : 'warn'}>
                                {isConnVerified ? 'Connected' : 'Reconnect needed'}
                              </Badge>
                            )}
                          </div>
                          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[0.6875rem] text-ds-dim">
                            <span className="aui-num">rev {conn.revision}</span>
                            {conn.upstreamAccountId ? (
                              <>
                                <span aria-hidden="true">·</span>
                                <code className="aui-mono">{conn.upstreamAccountId}</code>
                              </>
                            ) : null}
                            {conn.connectedBy && conn.connectedBy !== label ? (
                              <>
                                <span aria-hidden="true">·</span>
                                <span className="truncate">by {conn.connectedBy}</span>
                              </>
                            ) : null}
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-1.5">
                          {onRenameConnection ? (
                            <Button
                              variant="ghost"
                              size="sm"
                              type="button"
                              disabled={busy}
                              aria-label={`Rename ${label}`}
                              onClick={() => beginRename(conn)}
                            >
                              <Pencil className="size-3.5" aria-hidden="true" />
                              Rename
                            </Button>
                          ) : null}
                          {canReconnectRow ? (
                            <Button
                              variant={isConnVerified ? 'secondary' : 'primary'}
                              size="sm"
                              type="button"
                              disabled={busy}
                              aria-label={`${isApiKeyConnector ? 'Rotate key for' : 'Reconnect'} ${label}`}
                              onClick={() => {
                                if (isApiKeyConnector && onConnectApiKey) {
                                  setEditingConnId(null)
                                  setRotatingConnId(conn.connectionId)
                                  setRotateApiKey('')
                                  setRotateKeyError(null)
                                  return
                                }
                                void (onReconnectConnection
                                  ? onReconnectConnection(connector, conn)
                                  : onConnect(connector))
                              }}
                            >
                              {isApiKeyConnector ? 'Rotate key' : 'Reconnect'}
                            </Button>
                          ) : null}
                          {canDisconnectRow ? (
                            <Button
                              variant="secondary"
                              size="sm"
                              type="button"
                              disabled={busy}
                              aria-label={`Disconnect ${label}`}
                              onClick={() =>
                                void (onDisconnectConnection
                                  ? onDisconnectConnection(connector, conn)
                                  : onDisconnect(connector))
                              }
                            >
                              Disconnect
                            </Button>
                          ) : null}
                        </div>
                      </div>
                    </>
                  )}
                </div>
              )
            })}
          </div>
        ) : connector.state === 'disabled' && !isInternalTemplate ? null : (
          <div className="flex flex-wrap items-center gap-2">
            {isInternalTemplate ? (
              <Button
                variant="primary"
                size="sm"
                disabled={busy}
                onClick={() => void onConfigureInternal?.(connector)}
              >
                Configure service
              </Button>
            ) : connector.state === 'disabled' ? null : (
              <Button
                variant="primary"
                size="sm"
                disabled={busy}
                onClick={() => void onConnect(connector)}
              >
                <Link2 className="size-3.5" aria-hidden="true" />
                {busy
                  ? 'Connecting…'
                  : connector.category === 'internal_service'
                    ? 'Connect service'
                    : isCustomEndpointSetup(connector)
                      ? 'Configure'
                      : 'Connect'}
              </Button>
            )}
          </div>
        )}
      </section>

      {connector.server ? (
        <>
          <Separator />

          <section className="flex items-center justify-between gap-4">
            <div className="flex flex-col gap-0.5">
              <Label htmlFor={`${idPrefix}-enable-switch`}>Enabled</Label>
              <p className="text-xs text-ds-muted">
                Pause tool execution through this connector without removing its settings.
              </p>
            </div>
            <Switch
              id={`${idPrefix}-enable-switch`}
              checked={isEnabled}
              disabled={busy}
              onCheckedChange={(checked) =>
                void onSavePolicy(connector, { status: checked ? 'active' : 'disabled' })
              }
            />
          </section>

          <Separator />

          <section className="flex flex-col gap-3 rounded-ds-sm border border-ds-line bg-ds-card p-4">
            <div className="flex items-start gap-2.5">
              <ShieldAlert className="mt-0.5 size-4 shrink-0 text-ds-danger" aria-hidden="true" />
              <div className="flex flex-col gap-1">
                <h3 className="text-xs font-semibold text-ds-foreground">Danger zone</h3>
                <p className="text-xs text-ds-muted">
                  Removing this connector deletes its saved policy and revokes active bot grants.
                </p>
              </div>
            </div>

            {confirmRemove ? (
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <Button
                  variant="danger"
                  size="sm"
                  disabled={busy}
                  onClick={() => void handleConfirmRemove()}
                >
                  {busy ? 'Removing…' : 'Confirm remove'}
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={busy}
                  onClick={() => setConfirmRemove(false)}
                >
                  Cancel
                </Button>
              </div>
            ) : (
              <div>
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={busy}
                  onClick={() => setConfirmRemove(true)}
                  className="text-ds-danger hover:text-ds-danger"
                >
                  <Trash2 className="size-3.5" aria-hidden="true" />
                  Remove connector
                </Button>
              </div>
            )}
          </section>
        </>
      ) : null}
    </div>
  )
}

interface ConnectManageContentProps extends Omit<ConnectManagePanelProps, 'className'> {
  readonly inDialog: boolean
}

function ConnectManageContent({
  profileId,
  connector,
  activeTab,
  onTabChange,
  botInstances,
  busy,
  busyGrantId,
  granting,
  error,
  now,
  initialDiscoveredCatalog,
  renderIcon,
  onClose,
  onConnect,
  onConnectApiKey,
  onAddAccount,
  onRenameConnection,
  onReconnectConnection,
  onDisconnectConnection,
  onConfigureInternal,
  onDisconnect,
  onDiscoverTools,
  onSavePolicy,
  onRemoveServer,
  onGrantBot,
  onRevokeGrant,
  inDialog,
}: ConnectManageContentProps) {
  const [savedConnectorScope, setSavedConnectorScope] = useState<string | null>(null)
  const [permissionsDraftState, setPermissionsDraftState] = useState<{
    readonly scopeKey: string
    readonly draft: PermissionsDraft
  } | null>(null)
  const badge = STATE_BADGE[connector.state]
  const connectorIdentity = JSON.stringify([profileId, connector.server?.serverId ?? connector.key])
  const connectionsKey = JSON.stringify(
    connector.connections.map((c) => [c.connectionId, c.revision, c.status])
  )
  const panelScopeKey = JSON.stringify([
    profileId,
    connector.server?.serverId ?? connector.key,
    connector.server?.revision ?? 0,
    connector.state,
    connectionsKey,
  ])
  const savedNotice = savedConnectorScope === connectorIdentity
  const activeDraft =
    permissionsDraftState?.scopeKey === panelScopeKey ? permissionsDraftState.draft : null
  const activeSyncedCatalog = activeDraft
    ? activeDraft.syncedCatalog
    : matchesVerifiedConnectDiscovery(connector, initialDiscoveredCatalog)
      ? initialDiscoveredCatalog
      : null
  const unsavedSyncedToolCount = countUnsavedDiscoveredConnectTools(connector, activeSyncedCatalog)

  const headerContent = (
    <div className="flex items-start gap-3">
      {renderIcon ? (
        renderIcon(connector)
      ) : (
        <ConnectConnectorIcon slug={connector.slug} category={connector.category} />
      )}
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <div className="flex flex-wrap items-center gap-2">
          {inDialog ? (
            <DialogTitle className="text-base font-semibold tracking-tight text-ds-foreground">
              {connector.displayName}
            </DialogTitle>
          ) : (
            <h2 className="text-base font-semibold tracking-tight text-ds-foreground">
              {connector.displayName}
            </h2>
          )}
          <Badge tone={badge.tone}>{badge.label}</Badge>
          {connector.state === 'connected' &&
          connector.connections.some((c) => c.status === 'reauth_required') ? (
            <Badge tone="warn">
              {(() => {
                const count = connector.connections.filter(
                  (c) => c.status === 'reauth_required'
                ).length
                return `${count} ${count === 1 ? 'needs reconnect' : 'need reconnect'}`
              })()}
            </Badge>
          ) : null}
        </div>
        {inDialog ? (
          <DialogDescription className="text-xs leading-relaxed text-ds-muted">
            {connector.shortDescription}
          </DialogDescription>
        ) : (
          <p className="text-xs leading-relaxed text-ds-muted">{connector.shortDescription}</p>
        )}
      </div>
    </div>
  )

  return (
    <>
      {inDialog ? (
        <DialogHeader className="border-b border-ds-line px-6 pt-5 pr-12 pb-4">
          {headerContent}
        </DialogHeader>
      ) : (
        <div className="flex flex-col gap-1 border-b border-ds-line px-6 pt-5 pb-4">
          {headerContent}
        </div>
      )}

      {error ? (
        <div
          role="alert"
          className="border-b border-ds-line bg-ds-danger-soft px-6 py-2.5 text-xs font-medium text-ds-danger"
        >
          {error}
        </div>
      ) : null}

      <Tabs
        value={activeTab}
        onValueChange={(value) => {
          if (value === 'permissions' || value === 'bot_access' || value === 'settings') {
            setSavedConnectorScope(null)
            onTabChange(value)
          }
        }}
        className="flex min-h-0 flex-1 flex-col"
      >
        <div className="border-b border-ds-line bg-ds-background px-6 py-2.5">
          <TabsList>
            <TabsTrigger value="permissions">Permissions</TabsTrigger>
            <TabsTrigger value="bot_access">
              Bot access
              {connector.activeGrantCount > 0 ? (
                <span className="aui-num ml-1.5 text-[0.6875rem] text-ds-dim">
                  {connector.activeGrantCount}
                </span>
              ) : null}
            </TabsTrigger>
            <TabsTrigger value="settings">Settings</TabsTrigger>
          </TabsList>
        </div>

        <TabsContent
          value="permissions"
          className="min-h-0 flex-1 flex-col focus-visible:outline-none data-[state=active]:flex data-[state=inactive]:hidden"
        >
          <PermissionsPanel
            key={panelScopeKey}
            connector={connector}
            busy={busy}
            savedNotice={savedNotice}
            externalDraft={activeDraft}
            initialDiscoveredCatalog={initialDiscoveredCatalog}
            onDraftChange={(updater) =>
              setPermissionsDraftState((prev) => ({
                scopeKey: panelScopeKey,
                draft: updater(prev?.scopeKey === panelScopeKey ? prev.draft : null),
              }))
            }
            onClearSavedNotice={() => setSavedConnectorScope(null)}
            onSavedNotice={() => {
              setPermissionsDraftState((prev) => (prev?.scopeKey === panelScopeKey ? null : prev))
              setSavedConnectorScope(connectorIdentity)
            }}
            onConnect={onConnect}
            onConfigureInternal={onConfigureInternal}
            onDiscoverTools={onDiscoverTools}
            onSavePolicy={onSavePolicy}
          />
        </TabsContent>

        <TabsContent
          value="bot_access"
          className="min-h-0 flex-1 flex-col focus-visible:outline-none data-[state=active]:flex data-[state=inactive]:hidden"
        >
          <BotAccessPanel
            key={panelScopeKey}
            connector={connector}
            botInstances={botInstances}
            busy={busy}
            busyGrantId={busyGrantId}
            granting={granting}
            now={now}
            canSyncTools={Boolean(onDiscoverTools)}
            unsavedSyncedToolCount={unsavedSyncedToolCount}
            onOpenPermissions={() => {
              setSavedConnectorScope(null)
              onTabChange('permissions')
            }}
            onConnect={onConnect}
            onConfigureInternal={onConfigureInternal}
            onGrantBot={onGrantBot}
            onRevokeGrant={onRevokeGrant}
          />
        </TabsContent>

        <TabsContent
          value="settings"
          className="min-h-0 flex-1 flex-col focus-visible:outline-none data-[state=active]:flex data-[state=inactive]:hidden"
        >
          <SettingsPanel
            key={panelScopeKey}
            connector={connector}
            busy={busy}
            onConnect={onConnect}
            onConnectApiKey={onConnectApiKey}
            onAddAccount={onAddAccount}
            onRenameConnection={onRenameConnection}
            onReconnectConnection={onReconnectConnection}
            onDisconnectConnection={onDisconnectConnection}
            onConfigureInternal={onConfigureInternal}
            onDisconnect={onDisconnect}
            onSavePolicy={onSavePolicy}
            onRemoveServer={onRemoveServer}
            onClose={onClose}
          />
        </TabsContent>
      </Tabs>
    </>
  )
}

/**
 * Standalone three-tab management surface (`Permissions`, `Bot access`, `Settings`) for a Connect
 * catalog connector without a dialog portal. Performs zero network requests.
 */
export function ConnectManagePanel({ className, ...props }: ConnectManagePanelProps) {
  return (
    <div
      data-slot="connect-manage-panel"
      data-connector-slug={props.connector.slug}
      data-connector-state={props.connector.state}
      className={cn(
        'flex flex-col rounded-ds-md border border-ds-line bg-ds-card text-ds-foreground',
        className
      )}
    >
      <ConnectManageContent {...props} inDialog={false} />
    </div>
  )
}

/**
 * Right-edge three-tab management drawer (`Permissions`, `Bot access`, `Settings`) for a Connect
 * catalog connector. Performs zero network requests; all mutations flow through host callbacks.
 */
export function ConnectManageDrawer({
  connector,
  onClose,
  className,
  ...props
}: ConnectManageDrawerProps) {
  return (
    <Dialog
      open={Boolean(connector)}
      onOpenChange={(open) => {
        if (!open) {
          onClose()
        }
      }}
    >
      <DialogContent
        data-slot="connect-manage-drawer"
        className={cn(
          'aui-drawer-sheet top-0 right-0 bottom-0 left-auto flex h-dvh max-h-dvh w-full max-w-lg translate-x-0 translate-y-0 flex-col gap-0 rounded-none border-0 border-l border-ds-line bg-ds-card p-0 shadow-xl',
          className
        )}
      >
        {connector ? (
          <ConnectManageContent
            {...props}
            connector={connector}
            onClose={onClose}
            inDialog={true}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  )
}
