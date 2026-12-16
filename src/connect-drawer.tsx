'use client'

import { useId, useMemo, useState, type FormEvent } from 'react'
import {
  AlertTriangle,
  Bot,
  ChevronRight,
  CreditCard,
  FileText,
  Layers,
  Link2,
  MoreHorizontal,
  Plug,
  Plus,
  Search,
  Server,
  ShieldAlert,
  Trash2,
} from 'lucide-react'
import {
  countConnectCatalogBuckets,
  filterConnectCatalog,
  formatConnectShortDate,
  isConnectGrantExpired,
  isValidConnectToolName,
  validateConnectPolicyLimits,
  type ConnectAuthMode,
  type ConnectCatalogCategory,
  type ConnectCatalogFilter,
  type ConnectCatalogItem,
  type ConnectCatalogState,
  type ConnectGrantRecord,
} from './connect-catalog.js'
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

export interface ConnectConnectorIconProps {
  readonly slug: string
  readonly category: ConnectCatalogCategory
  readonly className?: string
}

export interface ConnectCatalogCardProps {
  readonly item: ConnectCatalogItem
  readonly busy?: boolean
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
  readonly busyKey?: string | null
  readonly onConnect?: (item: ConnectCatalogItem) => void | Promise<void>
  readonly onConfigureInternal?: (item: ConnectCatalogItem) => void | Promise<void>
  readonly onOpenDrawer?: (item: ConnectCatalogItem, tab: ConnectDrawerTab) => void
  readonly searchPlaceholder?: string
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
  readonly onClose?: () => void
  readonly onConnect: (connector: ConnectCatalogItem) => void | Promise<void>
  readonly onConfigureInternal?: (connector: ConnectCatalogItem) => void | Promise<void>
  readonly onDisconnect: (connector: ConnectCatalogItem) => void | Promise<void>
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

export function ConnectConnectorIcon({ slug, category, className }: ConnectConnectorIconProps) {
  const baseClass =
    'flex size-9 shrink-0 items-center justify-center rounded-ds-sm border border-ds-line'

  if (slug === 'notion') {
    return (
      <div
        data-slot="connect-connector-icon"
        className={cn(baseClass, 'bg-ds-subtle text-ds-foreground', className)}
      >
        <FileText className="size-4" aria-hidden="true" />
      </div>
    )
  }
  if (slug === 'sentry') {
    return (
      <div
        data-slot="connect-connector-icon"
        className={cn(baseClass, 'bg-ds-warning-soft text-ds-warning', className)}
      >
        <AlertTriangle className="size-4" aria-hidden="true" />
      </div>
    )
  }
  if (slug === 'figma') {
    return (
      <div
        data-slot="connect-connector-icon"
        className={cn(baseClass, 'bg-ds-accent-soft text-ds-accent', className)}
      >
        <Layers className="size-4" aria-hidden="true" />
      </div>
    )
  }
  if (slug === 'stripe') {
    return (
      <div
        data-slot="connect-connector-icon"
        className={cn(baseClass, 'bg-ds-info-soft text-ds-info', className)}
      >
        <CreditCard className="size-4" aria-hidden="true" />
      </div>
    )
  }
  if (category === 'internal_service') {
    return (
      <div
        data-slot="connect-connector-icon"
        className={cn(baseClass, 'bg-ds-subtle text-ds-foreground', className)}
      >
        <Server className="size-4" aria-hidden="true" />
      </div>
    )
  }
  return (
    <div
      data-slot="connect-connector-icon"
      className={cn(baseClass, 'bg-ds-subtle text-ds-muted', className)}
    >
      <Plug className="size-4" aria-hidden="true" />
    </div>
  )
}

export function ConnectCatalogCard({
  item,
  busy = false,
  onConnect,
  onConfigureInternal,
  onOpenDrawer,
  className,
}: ConnectCatalogCardProps) {
  const isInternalTemplate = isInternalServiceTemplate(item) && Boolean(onConfigureInternal)
  const connectedSubject = item.state === 'connected' ? item.connection?.subject : null

  return (
    <article
      data-slot="connect-catalog-card"
      data-connector-slug={item.slug}
      data-connector-state={item.state}
      className={cn(
        'flex flex-col gap-3 rounded-ds-md border border-ds-line bg-ds-card px-4 py-3.5 transition-colors hover:border-ds-line-strong sm:flex-row sm:items-center sm:justify-between',
        className
      )}
    >
      <div className="flex min-w-0 flex-1 items-start gap-3">
        <ConnectConnectorIcon slug={item.slug} category={item.category} />

        <div className="flex min-w-0 flex-1 flex-col">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="truncate text-sm font-semibold tracking-tight text-ds-foreground">
              {item.displayName}
            </h3>
            {item.state === 'connected' ? (
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-ds-success">
                <span className="size-1.5 rounded-full bg-ds-success" aria-hidden="true" />
                Connected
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
          </div>

          <p className="mt-0.5 line-clamp-2 text-xs leading-relaxed text-ds-muted">
            {item.shortDescription}
          </p>

          {item.state === 'connected' && (connectedSubject || item.activeGrantCount > 0) ? (
            <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[0.6875rem] text-ds-dim">
              {connectedSubject ? <span className="truncate">{connectedSubject}</span> : null}
              {connectedSubject && item.activeGrantCount > 0 ? (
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
              variant="ink"
              size="sm"
              disabled={busy || !onConnect}
              aria-label={`${item.state === 'reauth_required' ? 'Reconnect' : 'Connect'} ${item.displayName}`}
              onClick={() => void onConnect?.(item)}
            >
              {busy ? 'Connecting…' : item.state === 'reauth_required' ? 'Reconnect' : 'Connect'}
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
  busyKey,
  onConnect,
  onConfigureInternal,
  onOpenDrawer,
  searchPlaceholder = 'Search connectors…',
  externalHeading = 'External MCP',
  internalHeading = 'Internal services',
  className,
}: ConnectCatalogGridProps) {
  const counts = useMemo(() => countConnectCatalogBuckets(items), [items])
  const filtered = useMemo(
    () => filterConnectCatalog(items, filter, searchQuery),
    [items, filter, searchQuery]
  )
  const showGrouped = filter === 'all' && searchQuery.trim() === ''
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
            onConnect={onConnect}
            onConfigureInternal={onConfigureInternal}
            onOpenDrawer={onOpenDrawer}
          />
        ))}
      </div>
    )
  }

  return (
    <div data-slot="connect-catalog-grid" className={cn('flex flex-col gap-6', className)}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="relative min-w-56 flex-1 sm:max-w-xs">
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
            className="h-9 border-ds-line bg-ds-card pl-9 text-sm"
          />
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

      {filtered.length === 0 ? (
        <div
          data-slot="connect-catalog-empty"
          className="flex flex-col items-center justify-center gap-2 rounded-ds-md border border-ds-line bg-ds-card px-6 py-12 text-center"
        >
          <p className="text-sm font-medium text-ds-foreground">No matching connectors</p>
          <p className="text-xs text-ds-muted">
            {searchQuery.trim()
              ? 'Try another search term or switch back to all connectors.'
              : filter === 'connected'
                ? 'Connect a service from Available to see it here.'
                : 'No connectors available in this view.'}
          </p>
          {filter !== 'all' || searchQuery.trim() !== '' ? (
            <Button
              variant="secondary"
              size="sm"
              className="mt-1"
              onClick={() => {
                onFilterChange('all')
                onSearchQueryChange('')
              }}
            >
              Show all connectors
            </Button>
          ) : null}
        </div>
      ) : showGrouped ? (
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

interface PermissionsPanelProps {
  readonly connector: ConnectCatalogItem
  readonly busy: boolean
  readonly savedNotice: boolean
  readonly onClearSavedNotice: () => void
  readonly onSavedNotice: () => void
  readonly onConnect: (connector: ConnectCatalogItem) => void | Promise<void>
  readonly onConfigureInternal?: (connector: ConnectCatalogItem) => void | Promise<void>
  readonly onSavePolicy: (
    connector: ConnectCatalogItem,
    patch: ConnectPolicyPatch
  ) => boolean | Promise<boolean>
}

function PermissionsPanel({
  connector,
  busy,
  savedNotice,
  onClearSavedNotice,
  onSavedNotice,
  onConnect,
  onConfigureInternal,
  onSavePolicy,
}: PermissionsPanelProps) {
  const idPrefix = useId()
  const canEdit = connector.server !== null

  const [readCatalog, setReadCatalog] = useState<readonly string[]>(() =>
    uniqueStrings(connector.preset?.allowedReadTools ?? [], connector.allowedReadTools)
  )
  const [writeCatalog, setWriteCatalog] = useState<readonly string[]>(() =>
    uniqueStrings(connector.preset?.allowedWriteTools ?? [], connector.allowedWriteTools)
  )
  const [selectedReads, setSelectedReads] = useState<readonly string[]>(() =>
    uniqueStrings(connector.allowedReadTools)
  )
  const [selectedWrites, setSelectedWrites] = useState<readonly string[]>(() =>
    uniqueStrings(connector.allowedWriteTools)
  )
  const [newReadTool, setNewReadTool] = useState('')
  const [newWriteTool, setNewWriteTool] = useState('')
  const [readToolError, setReadToolError] = useState<string | null>(null)
  const [writeToolError, setWriteToolError] = useState<string | null>(null)

  const [timeoutSec, setTimeoutSec] = useState(() => String(connector.timeoutMs / 1000))
  const [maxKib, setMaxKib] = useState(() => String(connector.maxResponseBytes / 1024))
  const [timeoutEdited, setTimeoutEdited] = useState(false)
  const [maxKibEdited, setMaxKibEdited] = useState(false)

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

  function toggleTool(tool: string, kind: 'read' | 'write', checked: boolean) {
    onClearSavedNotice()
    const updater = (prev: readonly string[]) =>
      checked ? (prev.includes(tool) ? prev : [...prev, tool]) : prev.filter((t) => t !== tool)
    if (kind === 'read') {
      setSelectedReads(updater)
    } else {
      setSelectedWrites(updater)
    }
  }

  function handleAddCustomTool(kind: 'read' | 'write') {
    const raw = (kind === 'read' ? newReadTool : newWriteTool).trim()
    if (!raw) return
    if (!isValidConnectToolName(raw)) {
      const msg = 'Tool names may contain letters, numbers, "_", ".", ":", and "-".'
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
      setReadCatalog((prev) => (prev.includes(raw) ? prev : [...prev, raw]))
      setSelectedReads((prev) => (prev.includes(raw) ? prev : [...prev, raw]))
      setNewReadTool('')
    } else {
      setWriteToolError(null)
      setWriteCatalog((prev) => (prev.includes(raw) ? prev : [...prev, raw]))
      setSelectedWrites((prev) => (prev.includes(raw) ? prev : [...prev, raw]))
      setNewWriteTool('')
    }
  }

  async function handleSave() {
    if (!canEdit || limitsError || !isDirty) return
    const ok = await onSavePolicy(connector, {
      ...(readsChanged ? { allowedReadTools: selectedReads } : {}),
      ...(writesChanged ? { allowedWriteTools: selectedWrites } : {}),
      ...(timeoutChanged ? { timeoutMs: parsedTimeoutMs } : {}),
      ...(maxBytesChanged ? { maxResponseBytes: parsedMaxBytes } : {}),
    })
    if (ok) {
      onSavedNotice()
    }
  }

  const isInternalTemplate = isInternalServiceTemplate(connector) && Boolean(onConfigureInternal)

  return (
    <div className="flex flex-1 flex-col overflow-hidden">
      <div className="flex flex-1 flex-col gap-5 overflow-y-auto px-6 py-5">
        {!canEdit ? (
          <p className="rounded-ds-sm border border-ds-line bg-ds-subtle px-3.5 py-2.5 text-xs text-ds-muted">
            Previewing default tool permissions. Connect this connector to customize allowed tools
            and connection limits.
          </p>
        ) : null}

        <section className="flex flex-col gap-2.5">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-xs font-semibold tracking-wide text-ds-foreground uppercase">
              Read-only tools
            </h3>
            <span className="aui-num text-xs text-ds-muted">{selectedReads.length} selected</span>
          </div>

          {readCatalog.length > 0 ? (
            <div className="flex flex-col divide-y divide-ds-line rounded-ds-sm border border-ds-line bg-ds-card">
              {readCatalog.map((tool, index) => {
                const checked = selectedReads.includes(tool)
                const id = `${idPrefix}-read-${index}`
                return (
                  <label
                    key={tool}
                    htmlFor={id}
                    className={cn(
                      'flex items-center gap-3 px-3 py-2.5 text-xs',
                      canEdit ? 'cursor-pointer hover:bg-ds-subtle' : 'opacity-85'
                    )}
                  >
                    <Checkbox
                      id={id}
                      checked={checked}
                      disabled={!canEdit || busy}
                      onCheckedChange={(value) => toggleTool(tool, 'read', value === true)}
                    />
                    <code className="aui-mono min-w-0 flex-1 truncate text-ds-foreground">
                      {tool}
                    </code>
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
                disabled={busy}
                onChange={(e) => {
                  setReadToolError(null)
                  setNewReadTool(e.target.value)
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !busy) {
                    e.preventDefault()
                    handleAddCustomTool('read')
                  }
                }}
                placeholder="Add read tool name (e.g. orders__list)"
                aria-label="Add custom read tool"
                className="h-8 text-xs"
              />
              <Button
                variant="secondary"
                size="sm"
                type="button"
                disabled={busy}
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
                const checked = selectedWrites.includes(tool)
                const id = `${idPrefix}-write-${index}`
                return (
                  <label
                    key={tool}
                    htmlFor={id}
                    className={cn(
                      'flex items-center gap-3 px-3 py-2.5 text-xs',
                      canEdit ? 'cursor-pointer hover:bg-ds-subtle' : 'opacity-85'
                    )}
                  >
                    <Checkbox
                      id={id}
                      checked={checked}
                      disabled={!canEdit || busy}
                      onCheckedChange={(value) => toggleTool(tool, 'write', value === true)}
                    />
                    <code className="aui-mono min-w-0 flex-1 truncate text-ds-foreground">
                      {tool}
                    </code>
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
                disabled={busy}
                onChange={(e) => {
                  setWriteToolError(null)
                  setNewWriteTool(e.target.value)
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !busy) {
                    e.preventDefault()
                    handleAddCustomTool('write')
                  }
                }}
                placeholder="Add write tool name (e.g. orders__refund)"
                aria-label="Add custom write tool"
                className="h-8 text-xs"
              />
              <Button
                variant="secondary"
                size="sm"
                type="button"
                disabled={busy}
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
                {connector.endpointUrl || 'Configured during service setup'}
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
                  disabled={!canEdit || busy}
                  value={timeoutSec}
                  onChange={(e) => {
                    onClearSavedNotice()
                    setTimeoutEdited(true)
                    setTimeoutSec(e.target.value)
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
                  disabled={!canEdit || busy}
                  value={maxKib}
                  onChange={(e) => {
                    onClearSavedNotice()
                    setMaxKibEdited(true)
                    setMaxKib(e.target.value)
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
              variant="ink"
              size="sm"
              disabled={!isDirty || busy || Boolean(limitsError)}
              onClick={() => void handleSave()}
            >
              {busy ? 'Saving…' : 'Save permissions'}
            </Button>
          </>
        ) : isInternalTemplate ? (
          <>
            <span className="text-xs text-ds-muted">Internal signed MCP endpoint</span>
            <Button
              variant="ink"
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
              variant="ink"
              size="sm"
              disabled={busy}
              onClick={() => void onConnect(connector)}
            >
              <Link2 className="size-3.5" aria-hidden="true" />
              {busy ? 'Connecting…' : `Connect ${connector.displayName}`}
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

    const invalidTool = allowedTools.find((t) => !isValidConnectToolName(t))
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
            {connector.grants.map((grant) => {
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
                        <span className="text-xs text-ds-muted">{grantConn.subject}</span>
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
                      aria-label={`Revoke grant for ${grant.botInstanceId}`}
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
                    {conn.subject} (rev {conn.revision})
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
                  const active = selectedTools.includes(tool)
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
            <Button variant="ink" size="sm" type="submit" disabled={granting}>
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
                variant="ink"
                size="sm"
                disabled={busy}
                onClick={() => void onConfigureInternal?.(connector)}
              >
                Configure service
              </Button>
            ) : (
              <Button
                variant="ink"
                size="sm"
                disabled={busy}
                onClick={() => void onConnect(connector)}
              >
                <Link2 className="size-3.5" aria-hidden="true" />
                {busy
                  ? 'Connecting…'
                  : connector.state === 'reauth_required'
                    ? `Reconnect ${connector.displayName}`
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
  onConfigureInternal,
  onDisconnect,
  onSavePolicy,
  onRemoveServer,
  onClose,
}: SettingsPanelProps) {
  const idPrefix = useId()
  const [confirmRemove, setConfirmRemove] = useState(false)

  const badge = STATE_BADGE[connector.state]
  const isInternalTemplate = isInternalServiceTemplate(connector) && Boolean(onConfigureInternal)
  const isEnabled = connector.server?.status === 'active'
  const canDisconnect =
    Boolean(connector.connection) &&
    (connector.state === 'connected' || connector.state === 'reauth_required')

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
          <Badge tone={badge.tone}>{badge.label}</Badge>
        </div>

        <div className="flex items-center justify-between gap-2">
          <span className="text-ds-muted">Connected account</span>
          <span className="truncate font-medium text-ds-foreground">
            {connector.connection?.subject ?? 'None'}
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
            {connector.endpointUrl || 'Configured during service setup'}
          </code>
        </div>
      </section>

      <section className="flex flex-col gap-3">
        <h3 className="text-xs font-semibold tracking-wide text-ds-foreground uppercase">
          Connection
        </h3>

        {connector.state === 'disabled' && !canDisconnect && !isInternalTemplate ? (
          <p className="text-xs text-ds-muted">
            Re-enable this connector below to manage its connection.
          </p>
        ) : (
          <div className="flex flex-wrap items-center gap-2">
            {isInternalTemplate ? (
              <Button
                variant="ink"
                size="sm"
                disabled={busy}
                onClick={() => void onConfigureInternal?.(connector)}
              >
                Configure service
              </Button>
            ) : connector.state === 'disabled' ? null : (
              <Button
                variant={connector.state === 'connected' ? 'secondary' : 'ink'}
                size="sm"
                disabled={busy}
                onClick={() => void onConnect(connector)}
              >
                <Link2 className="size-3.5" aria-hidden="true" />
                {busy
                  ? 'Connecting…'
                  : connector.state === 'connected' || connector.state === 'reauth_required'
                    ? 'Reconnect'
                    : connector.category === 'internal_service'
                      ? 'Connect service'
                      : 'Connect'}
              </Button>
            )}

            {canDisconnect ? (
              <Button
                variant="secondary"
                size="sm"
                disabled={busy}
                onClick={() => void onDisconnect(connector)}
              >
                Disconnect
              </Button>
            ) : null}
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
  onClose,
  onConnect,
  onConfigureInternal,
  onDisconnect,
  onSavePolicy,
  onRemoveServer,
  onGrantBot,
  onRevokeGrant,
  inDialog,
}: ConnectManageContentProps) {
  const [savedConnectorScope, setSavedConnectorScope] = useState<string | null>(null)
  const badge = STATE_BADGE[connector.state]
  const connectorIdentity = `${profileId}:${connector.server?.serverId ?? connector.key}`
  const serverRevKey = `${connectorIdentity}:${connector.server?.revision ?? 0}:${connector.state}`
  const connectionsKey = connector.connections
    .map((c) => `${c.connectionId}@${c.revision}:${c.status}`)
    .join(',')
  const savedNotice = savedConnectorScope === connectorIdentity

  const headerContent = (
    <div className="flex items-start gap-3">
      <ConnectConnectorIcon slug={connector.slug} category={connector.category} />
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
            key={serverRevKey}
            connector={connector}
            busy={busy}
            savedNotice={savedNotice}
            onClearSavedNotice={() => setSavedConnectorScope(null)}
            onSavedNotice={() => setSavedConnectorScope(connectorIdentity)}
            onConnect={onConnect}
            onConfigureInternal={onConfigureInternal}
            onSavePolicy={onSavePolicy}
          />
        </TabsContent>

        <TabsContent
          value="bot_access"
          className="min-h-0 flex-1 flex-col focus-visible:outline-none data-[state=active]:flex data-[state=inactive]:hidden"
        >
          <BotAccessPanel
            key={`${serverRevKey}:${connectionsKey}`}
            connector={connector}
            botInstances={botInstances}
            busy={busy}
            busyGrantId={busyGrantId}
            granting={granting}
            now={now}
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
            key={serverRevKey}
            connector={connector}
            busy={busy}
            onConnect={onConnect}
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
