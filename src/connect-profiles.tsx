'use client'

import { useEffect, useId, useMemo, useRef, useState, type FormEvent } from 'react'
import {
  AlertTriangle,
  Bot,
  Check,
  Code2,
  Copy,
  Layers,
  Plus,
  Search,
  Shield,
  ShieldAlert,
  Trash2,
  User,
  Users,
} from 'lucide-react'
import {
  countProfileAssignmentsByType,
  countStaleProfilePins,
  formatConnectAccountLabel,
  formatConnectShortDate,
  isConnectProfileAssignmentExpired,
  isValidConnectAliasPrefix,
  isValidConnectPrincipalId,
  isValidConnectProfileSlug,
  slugifyConnectProfileName,
  type ConnectConnectionRecord,
  type ConnectProfileAccessMode,
  type ConnectProfileAssignInput,
  type ConnectProfileAssignmentRecord,
  type ConnectProfileBindingInput,
  type ConnectProfilePrincipalType,
  type ConnectProfileRecord,
  type ConnectProfileUpsertInput,
  type ConnectProfilesConfig,
  type ConnectProfilesDiff,
  type ConnectServerRecord,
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
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from './ui.js'

export type ConnectProfilesFilter = 'all' | 'active' | 'disabled'
export type ConnectProfileDrawerTab = 'bindings' | 'assignments'

export interface ConnectProfileSelectableConnection {
  readonly connection: ConnectConnectionRecord
  readonly server: ConnectServerRecord
}

export interface ConnectProfilesListProps {
  readonly profiles: readonly ConnectProfileRecord[]
  readonly searchQuery: string
  readonly onSearchQueryChange: (query: string) => void
  readonly filter: ConnectProfilesFilter
  readonly onFilterChange: (filter: ConnectProfilesFilter) => void
  readonly busyProfileId?: string | null
  readonly now?: Date | string | number
  readonly onCreateProfile?: () => void
  readonly onOpenConfigAsCode?: () => void
  readonly onSelectProfile?: (profile: ConnectProfileRecord, tab: ConnectProfileDrawerTab) => void
  readonly className?: string
}

const PRINCIPAL_TYPE_LABELS: ReadonlyMap<ConnectProfilePrincipalType, string> = new Map([
  ['bot_instance', 'Bot'],
  ['org_user', 'User'],
  ['org_role', 'Role'],
])

function formatPrincipalTypeLabel(type: ConnectProfilePrincipalType): string {
  return PRINCIPAL_TYPE_LABELS.get(type) ?? type
}

function PrincipalIcon({
  type,
  className,
}: {
  type: ConnectProfilePrincipalType
  className?: string
}) {
  if (type === 'bot_instance') return <Bot className={className} aria-hidden="true" />
  if (type === 'org_user') return <User className={className} aria-hidden="true" />
  return <Users className={className} aria-hidden="true" />
}

/**
 * Displays reusable Connector Profiles with search, status filtering, bound account summary chips,
 * stale write-pin alerts, and principal assignment counts. Performs zero network requests.
 */
export function ConnectProfilesList({
  profiles,
  searchQuery,
  onSearchQueryChange,
  filter,
  onFilterChange,
  busyProfileId,
  now,
  onCreateProfile,
  onOpenConfigAsCode,
  onSelectProfile,
  className,
}: ConnectProfilesListProps) {
  const [mountedNowMs] = useState(() => Date.now())
  const referenceNow = now ?? mountedNowMs
  const nonRevoked = useMemo(() => profiles.filter((p) => p.status !== 'revoked'), [profiles])

  const counts = useMemo(() => {
    let active = 0
    let disabled = 0
    for (const p of nonRevoked) {
      if (p.status === 'active') active += 1
      else if (p.status === 'disabled') disabled += 1
    }
    return { all: nonRevoked.length, active, disabled }
  }, [nonRevoked])

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    return nonRevoked.filter((p) => {
      if (filter === 'active' && p.status !== 'active') return false
      if (filter === 'disabled' && p.status !== 'disabled') return false
      if (!q) return true
      return (
        p.displayName.toLowerCase().includes(q) ||
        p.slug.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q) ||
        p.bindings.some(
          (b) =>
            b.serverSlug.toLowerCase().includes(q) ||
            b.accountLabel.toLowerCase().includes(q) ||
            b.accountSlug.toLowerCase().includes(q) ||
            (b.toolAliasPrefix?.toLowerCase().includes(q) ?? false)
        ) ||
        p.assignments.some((a) => !a.revoked && a.principalId.toLowerCase().includes(q))
      )
    })
  }, [nonRevoked, filter, searchQuery])

  const filterTabs: ReadonlyArray<{
    readonly id: ConnectProfilesFilter
    readonly label: string
    readonly count: number
  }> = [
    { id: 'all', label: 'All', count: counts.all },
    { id: 'active', label: 'Active', count: counts.active },
    { id: 'disabled', label: 'Disabled', count: counts.disabled },
  ]

  return (
    <div data-slot="connect-profiles-list" className={cn('flex flex-col gap-5', className)}>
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
            placeholder="Search profiles, accounts, or principals…"
            aria-label="Search connector profiles"
            className="pl-9"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div
            role="group"
            aria-label="Filter connector profiles"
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
                    'aui-num inline-flex h-7 items-center gap-1.5 rounded-[5px] px-3 text-[0.8125rem] leading-[1.125rem] font-normal aria-pressed:font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ds-foreground',
                    active
                      ? 'bg-ds-selected text-ds-foreground'
                      : 'text-ds-muted hover:text-ds-foreground'
                  )}
                >
                  <span>{tab.label}</span>
                  <span className="font-normal text-ds-dim">{tab.count}</span>
                </button>
              )
            })}
          </div>

          {onOpenConfigAsCode ? (
            <Button variant="secondary" size="sm" type="button" onClick={onOpenConfigAsCode}>
              <Code2 className="size-3.5" aria-hidden="true" />
              Config-as-code
            </Button>
          ) : null}

          {onCreateProfile ? (
            <Button variant="primary" size="sm" type="button" onClick={onCreateProfile}>
              <Plus className="size-3.5" aria-hidden="true" />
              New profile
            </Button>
          ) : null}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div
          data-slot="connect-profiles-empty"
          className="flex flex-col items-center justify-center gap-2 rounded-ds-md border border-ds-line bg-ds-card px-6 py-12 text-center"
        >
          <Layers className="size-5 text-ds-dim" aria-hidden="true" />
          <p className="text-sm font-medium text-ds-foreground">
            {nonRevoked.length === 0 ? 'No connector profiles yet' : 'No matching profiles'}
          </p>
          <p className="max-w-md text-xs text-ds-muted">
            {nonRevoked.length === 0
              ? 'Bundle connector accounts and tool permissions into reusable profiles you can assign to bots, org users, or roles.'
              : 'Try a different search query or filter.'}
          </p>
          {nonRevoked.length === 0 && onCreateProfile ? (
            <Button
              variant="primary"
              size="sm"
              type="button"
              className="mt-1"
              onClick={onCreateProfile}
            >
              <Plus className="size-3.5" aria-hidden="true" />
              Create first profile
            </Button>
          ) : null}
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {filtered.map((profile) => {
            const isBusy = busyProfileId === profile.connectorProfileId
            const staleCount = countStaleProfilePins(profile)
            const assignCounts = countProfileAssignmentsByType(profile, referenceNow)

            return (
              <article
                key={profile.connectorProfileId}
                data-slot="connect-profile-card"
                data-profile-slug={profile.slug}
                data-profile-status={profile.status}
                className="flex flex-col gap-3 rounded-ds-md border border-ds-line bg-ds-card px-4 py-3 transition-colors hover:border-ds-line-strong"
              >
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div className="flex min-w-0 flex-1 flex-col gap-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-sm leading-5 font-medium text-ds-foreground">
                        {profile.displayName}
                      </h3>
                      <code className="aui-mono rounded bg-ds-subtle px-1.5 py-0.5 text-xs text-ds-muted">
                        {profile.slug}
                      </code>
                      <Badge tone={profile.status === 'active' ? 'ok' : 'idle'}>
                        {profile.status === 'active' ? 'Active' : 'Disabled'}
                      </Badge>
                      {staleCount > 0 ? (
                        <Badge tone="warn">
                          {staleCount} stale {staleCount === 1 ? 'pin' : 'pins'}
                        </Badge>
                      ) : null}
                    </div>

                    {profile.description ? (
                      <p className="text-xs leading-relaxed text-ds-muted">{profile.description}</p>
                    ) : null}
                  </div>

                  <div className="flex shrink-0 flex-wrap items-center gap-2">
                    <Button
                      variant="secondary"
                      size="sm"
                      type="button"
                      disabled={isBusy || !onSelectProfile}
                      aria-label={`Manage assignments for ${profile.displayName}`}
                      onClick={() => onSelectProfile?.(profile, 'assignments')}
                    >
                      Assign ({assignCounts.total})
                    </Button>
                    <Button
                      variant="secondary"
                      size="sm"
                      type="button"
                      disabled={isBusy || !onSelectProfile}
                      aria-label={`Manage ${profile.displayName}`}
                      onClick={() => onSelectProfile?.(profile, 'bindings')}
                    >
                      Manage
                    </Button>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  {profile.bindings.length === 0 ? (
                    <span className="text-xs text-ds-dim">No connector accounts bound yet.</span>
                  ) : (
                    profile.bindings.map((b) => {
                      const isStale =
                        b.pinnedConnectionRevision !== null &&
                        b.connectionRevision !== undefined &&
                        b.pinnedConnectionRevision !== b.connectionRevision
                      const isDegraded =
                        b.connectionStatus === 'reauth_required' ||
                        b.connectionStatus === 'revoked' ||
                        b.serverStatus === 'disabled' ||
                        b.serverStatus === 'revoked'
                      const degradedLabel =
                        b.connectionStatus === 'revoked'
                          ? 'Revoked'
                          : b.connectionStatus === 'reauth_required'
                            ? 'Reconnect needed'
                            : b.serverStatus === 'disabled'
                              ? 'Server disabled'
                              : b.serverStatus === 'revoked'
                                ? 'Server removed'
                                : null
                      return (
                        <span
                          key={b.bindingId}
                          className={cn(
                            'inline-flex max-w-full items-center gap-1.5 rounded-ds-sm border px-2 py-1 text-xs',
                            isStale || isDegraded
                              ? 'border-ds-warning/50 bg-ds-warning-soft/50 text-ds-foreground'
                              : 'border-ds-line bg-ds-subtle text-ds-foreground'
                          )}
                        >
                          <span className="truncate font-medium">{b.serverSlug}</span>
                          <span className="text-ds-dim">/</span>
                          <span className="truncate text-ds-muted">{b.accountLabel},</span>{' '}
                          <span className="aui-num text-xs text-ds-muted">
                            {b.accessMode === 'read_only_all'
                              ? 'Read-only'
                              : `${b.allowedTools.length} ${b.allowedTools.length === 1 ? 'tool' : 'tools'}`}
                          </span>
                          {b.toolAliasPrefix ? (
                            <code className="aui-mono rounded bg-ds-card px-1 py-0.5 text-xs text-ds-muted">
                              @{b.toolAliasPrefix}
                            </code>
                          ) : null}
                          {degradedLabel ? (
                            <span className="text-xs font-medium text-ds-warning">
                              {degradedLabel}
                            </span>
                          ) : null}
                          {isStale ? (
                            <>
                              <AlertTriangle
                                className="size-3 shrink-0 text-ds-warning"
                                aria-hidden="true"
                              />
                              <span className="sr-only">Stale revision pin</span>
                            </>
                          ) : null}
                        </span>
                      )
                    })
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-ds-line pt-2.5 text-[0.8125rem] leading-[1.125rem] text-ds-dim">
                  <span className="aui-num">
                    {assignCounts.bots} {assignCounts.bots === 1 ? 'bot' : 'bots'}
                  </span>{' '}
                  <span className="aui-num">
                    {assignCounts.users} {assignCounts.users === 1 ? 'user' : 'users'}
                  </span>{' '}
                  <span className="aui-num">
                    {assignCounts.roles} {assignCounts.roles === 1 ? 'role' : 'roles'}
                  </span>{' '}
                  <span className="aui-num">rev {profile.revision}</span>
                </div>
              </article>
            )
          })}
        </div>
      )}
    </div>
  )
}

interface DraftBinding {
  readonly connectionId: string
  readonly serverSlug: string
  readonly serverDisplayName: string
  readonly accountSlug: string
  readonly accountLabel: string
  readonly connectionStatus?: 'verified' | 'reauth_required' | 'revoked'
  readonly serverStatus?: ConnectServerRecord['status']
  readonly accessMode: ConnectProfileAccessMode
  readonly allowedTools: readonly string[]
  readonly toolAliasPrefix: string
  readonly pinConnectionRevision: boolean
  readonly pinnedConnectionRevision: number | null
}

export interface ConnectProfilePanelProps {
  readonly labels?: Partial<
    Record<
      | 'name'
      | 'slug'
      | 'description'
      | 'status'
      | 'active'
      | 'disabled'
      | 'accounts'
      | 'add'
      | 'empty'
      | 'mode'
      | 'readOnly'
      | 'explicit'
      | 'alias'
      | 'tools'
      | 'noTools'
      | 'removed'
      | 'revokeProfile'
      | 'warning'
      | 'cancel'
      | 'saveFirst'
      | 'emptyAssignments'
      | 'expired'
      | 'expires'
      | 'type'
      | 'bot'
      | 'user'
      | 'role'
      | 'principal'
      | 'expiry'
      | 'never'
      | 'month'
      | 'quarter'
      | 'year'
      | 'assign'
      | 'bindings'
      | 'assignments'
      | 'newTitle'
      | 'newDescription'
      | 'pinRequired'
      | 'pin'
      | 'revoking'
      | 'confirm'
      | 'newFooter'
      | 'saving'
      | 'create'
      | 'save'
      | 'revoke'
      | 'disconnected'
      | 'reconnect'
      | 'serverDisabled'
      | 'serverRemoved'
      | 'nameHint'
      | 'slugHint'
      | 'descriptionHint'
      | 'principalHint'
      | 'choose'
      | 'remove'
      | 'editDescription'
      | 'editFooter',
      string
    >
  >
  /** Existing profile to edit, or `null` when creating a new Connector Profile. */
  readonly profile: ConnectProfileRecord | null
  readonly activeTab: ConnectProfileDrawerTab
  readonly onTabChange: (tab: ConnectProfileDrawerTab) => void
  readonly availableConnections: readonly ConnectProfileSelectableConnection[]
  readonly botInstances: readonly string[]
  readonly roleSuggestions?: readonly string[]
  readonly busy: boolean
  readonly busyAssignmentId?: string | null
  readonly error?: string | null
  readonly now?: Date | string | number
  readonly onSaveProfile: (input: ConnectProfileUpsertInput) => boolean | Promise<boolean>
  readonly onRevokeProfile?: (profile: ConnectProfileRecord) => boolean | Promise<boolean>
  readonly onAssignProfile?: (input: ConnectProfileAssignInput) => boolean | Promise<boolean>
  readonly onRevokeAssignment?: (assignment: ConnectProfileAssignmentRecord) => void | Promise<void>
  readonly onClose?: () => void
  readonly className?: string
}

export interface ConnectProfileDrawerProps extends Omit<ConnectProfilePanelProps, 'onClose'> {
  readonly open: boolean
  readonly onClose: () => void
}

const DEFAULT_ROLE_SUGGESTIONS = ['owner', 'admin', 'growth_analyst', 'engineer', 'support']

function ConnectProfileContent({
  profile,
  labels = {},
  activeTab,
  onTabChange,
  availableConnections,
  botInstances,
  roleSuggestions = DEFAULT_ROLE_SUGGESTIONS,
  busy,
  busyAssignmentId,
  error,
  now,
  onSaveProfile,
  onRevokeProfile,
  onAssignProfile,
  onRevokeAssignment,
  onClose,
  inDialog,
}: ConnectProfilePanelProps & { readonly inDialog: boolean }) {
  const idPrefix = useId()
  const [mountedNowMs] = useState(() => Date.now())
  const referenceNow = now ?? mountedNowMs
  const isCreate = profile === null

  const [displayName, setDisplayName] = useState(() => profile?.displayName ?? '')
  const [slug, setSlug] = useState(() => profile?.slug ?? '')
  const [slugTouched, setSlugTouched] = useState(() => !isCreate)
  const [description, setDescription] = useState(() => profile?.description ?? '')
  const [status, setStatus] = useState<'active' | 'disabled'>(() =>
    profile?.status === 'disabled' ? 'disabled' : 'active'
  )
  const [bindings, setBindings] = useState<readonly DraftBinding[]>(() =>
    (profile?.bindings ?? []).map((b) => ({
      connectionId: b.connectionId,
      serverSlug: b.serverSlug,
      serverDisplayName: b.serverSlug,
      accountSlug: b.accountSlug,
      accountLabel: b.accountLabel,
      connectionStatus: b.connectionStatus,
      serverStatus: b.serverStatus,
      accessMode: b.accessMode,
      allowedTools: [...b.allowedTools],
      toolAliasPrefix: b.toolAliasPrefix ?? '',
      pinConnectionRevision: b.pinnedConnectionRevision !== null,
      pinnedConnectionRevision: b.pinnedConnectionRevision,
    }))
  )
  const [addConnectionId, setAddConnectionId] = useState('')
  const [formError, setFormError] = useState<string | null>(null)
  const [confirmRevoke, setConfirmRevoke] = useState(false)

  const [principalType, setPrincipalType] = useState<ConnectProfilePrincipalType>('bot_instance')
  const [principalId, setPrincipalId] = useState('')
  const [expiryDays, setExpiryDays] = useState('none')
  const [assignError, setAssignError] = useState<string | null>(null)
  const [visibleAssignmentCount, setVisibleAssignmentCount] = useState(200)

  const connMap = useMemo(
    () => new Map(availableConnections.map((entry) => [entry.connection.connectionId, entry])),
    [availableConnections]
  )

  const boundConnectionIds = useMemo(() => new Set(bindings.map((b) => b.connectionId)), [bindings])
  const unboundConnections = useMemo(
    () =>
      availableConnections.filter(
        (entry) =>
          entry.connection.status !== 'revoked' &&
          entry.server.status !== 'revoked' &&
          !boundConnectionIds.has(entry.connection.connectionId)
      ),
    [availableConnections, boundConnectionIds]
  )

  function handleAddBinding() {
    if (busy) return
    const selectedUnbound = unboundConnections.find(
      (entry) => entry.connection.connectionId === addConnectionId
    )
    const entry = selectedUnbound ?? unboundConnections[0]
    if (!entry) return
    const targetId = entry.connection.connectionId
    setFormError(null)
    const sameServerAlreadyBound = bindings.some((b) => {
      const existing = connMap.get(b.connectionId)
      return (existing?.server.slug ?? b.serverSlug) === entry.server.slug
    })
    const suggestedAlias =
      sameServerAlreadyBound && entry.connection.accountSlug
        ? `${entry.server.slug.slice(0, 14)}-${entry.connection.accountSlug.slice(0, 14)}`.replace(
            /-+$/g,
            ''
          )
        : ''
    setBindings((prev) => [
      ...prev,
      {
        connectionId: targetId,
        serverSlug: entry.server.slug,
        serverDisplayName: entry.server.displayName,
        accountSlug: entry.connection.accountSlug ?? 'default',
        accountLabel: formatConnectAccountLabel(entry.connection),
        connectionStatus: entry.connection.status,
        serverStatus: entry.server.status,
        accessMode: 'read_only_all',
        allowedTools: [],
        toolAliasPrefix: isValidConnectAliasPrefix(suggestedAlias) ? suggestedAlias : '',
        pinConnectionRevision: false,
        pinnedConnectionRevision: null,
      },
    ])
    setAddConnectionId('')
  }

  function updateBinding(connectionId: string, updater: (prev: DraftBinding) => DraftBinding) {
    setFormError(null)
    setBindings((prev) => prev.map((b) => (b.connectionId === connectionId ? updater(b) : b)))
  }

  function removeBinding(connectionId: string) {
    setFormError(null)
    setBindings((prev) => prev.filter((b) => b.connectionId !== connectionId))
  }

  async function handleSave(event: FormEvent) {
    event.preventDefault()
    if (busy) return
    const trimmedName = displayName.trim()
    if (!trimmedName) {
      setFormError('Enter a profile name.')
      return
    }
    if (trimmedName.length > 128) {
      setFormError('Profile name must be 128 characters or fewer.')
      return
    }
    const trimmedDesc = description.trim()
    if (trimmedDesc.length > 512) {
      setFormError('Description must be 512 characters or fewer.')
      return
    }
    const cleanSlug = (
      slugTouched ? slug.trim() : slugifyConnectProfileName(trimmedName)
    ).toLowerCase()
    if (!isValidConnectProfileSlug(cleanSlug)) {
      setFormError(
        'Profile slug must start with a lowercase letter and use only lowercase letters, numbers, and hyphens (2 to 64 characters).'
      )
      return
    }

    const seenNamespaces = new Set<string>()
    const payloadBindings: ConnectProfileBindingInput[] = []
    for (const b of bindings) {
      const entry = connMap.get(b.connectionId)
      const alias = b.toolAliasPrefix.trim().toLowerCase()
      if (alias && !isValidConnectAliasPrefix(alias)) {
        setFormError(
          `Tool alias prefix "${alias}" is invalid or conflicts with a reserved Connect prefix.`
        )
        return
      }
      const effectiveNs = alias || entry?.server.slug || b.serverSlug || b.connectionId
      if (seenNamespaces.has(effectiveNs)) {
        setFormError(
          `Multiple accounts resolve to tool namespace "${effectiveNs}". Assign distinct tool alias prefixes.`
        )
        return
      }
      seenNamespaces.add(effectiveNs)
      const bindingLabel = entry ? formatConnectAccountLabel(entry.connection) : b.accountLabel
      if (b.accessMode === 'explicit' && b.allowedTools.length === 0) {
        setFormError(`Select at least one tool for ${bindingLabel || 'explicit binding'}.`)
        return
      }
      const writeSet = new Set(entry?.server.allowedWriteTools ?? [])
      const includesWrite =
        b.accessMode === 'explicit' && b.allowedTools.some((t) => writeSet.has(t))
      const shouldPin = includesWrite || b.pinConnectionRevision
      payloadBindings.push({
        connectionId: b.connectionId,
        accessMode: b.accessMode,
        ...(b.accessMode === 'explicit' ? { allowedTools: [...b.allowedTools] } : {}),
        toolAliasPrefix: alias || null,
        pinConnectionRevision: shouldPin,
        ...(shouldPin && entry ? { expectedConnectionRevision: entry.connection.revision } : {}),
      })
    }

    setFormError(null)
    const ok = await onSaveProfile({
      ...(profile
        ? { connectorProfileId: profile.connectorProfileId, expectedRevision: profile.revision }
        : {}),
      slug: cleanSlug,
      displayName: trimmedName,
      description: trimmedDesc,
      status,
      bindings: payloadBindings,
    })
    if (ok && isCreate) {
      onClose?.()
    }
  }

  async function handleAssign(event: FormEvent) {
    event.preventDefault()
    if (!profile || !onAssignProfile || busy) return
    const trimmedPrincipal = principalId.trim()
    if (!isValidConnectPrincipalId(trimmedPrincipal)) {
      setAssignError(
        'Enter a valid principal identifier (letters, numbers, ".", "_", ":", "@", "|", "-").'
      )
      return
    }
    let expiresAt: string | null = null
    if (expiryDays !== 'none') {
      const days = Number.parseInt(expiryDays, 10)
      if (Number.isFinite(days) && days >= 1) {
        expiresAt = new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString()
      }
    }
    setAssignError(null)
    const ok = await onAssignProfile({
      connectorProfileId: profile.connectorProfileId,
      principalType,
      principalId: trimmedPrincipal,
      expiresAt,
    })
    if (ok) {
      setPrincipalId('')
    }
  }

  const nonRevokedAssignments = useMemo(
    () => (profile?.assignments ?? []).filter((a) => !a.revoked),
    [profile]
  )
  const activeNonExpiredCount = useMemo(
    () =>
      nonRevokedAssignments.filter((a) => !isConnectProfileAssignmentExpired(a, referenceNow))
        .length,
    [nonRevokedAssignments, referenceNow]
  )

  const headerTitle = isCreate ? (labels.newTitle ?? 'New connector profile') : profile.displayName
  const headerSubtitle = isCreate
    ? (labels.newDescription ??
      'Bundle connector accounts and tool permissions to assign to bots, org users, or roles.')
    : (labels.editDescription ??
      `Reusable permission bundle (${profile.slug}), rev ${profile.revision}`)

  const header = (
    <div className="flex items-start gap-3">
      <div className="flex size-9 shrink-0 items-center justify-center rounded-ds-sm border border-ds-line bg-ds-subtle text-ds-foreground">
        <Shield className="size-4" aria-hidden="true" />
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        {inDialog ? (
          <DialogTitle>{headerTitle}</DialogTitle>
        ) : (
          <h2 className="text-sm leading-5 font-semibold text-ds-foreground">{headerTitle}</h2>
        )}
        {inDialog ? (
          <DialogDescription className="text-xs leading-relaxed text-ds-muted">
            {headerSubtitle}
          </DialogDescription>
        ) : (
          <p className="text-xs leading-relaxed text-ds-muted">{headerSubtitle}</p>
        )}
      </div>
    </div>
  )

  const bindingsForm = (
    <form onSubmit={(e) => void handleSave(e)} className="flex flex-1 flex-col overflow-hidden">
      <div className="flex flex-1 flex-col gap-5 overflow-y-auto px-6 py-5">
        <section className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor={`${idPrefix}-prof-name`}>{labels.name ?? 'Profile name'}</Label>
            <Input
              id={`${idPrefix}-prof-name`}
              required
              maxLength={128}
              disabled={busy}
              value={displayName}
              onChange={(e) => {
                const next = e.target.value
                setDisplayName(next)
                setFormError(null)
                if (!slugTouched) {
                  setSlug(slugifyConnectProfileName(next))
                }
              }}
              placeholder={labels.nameHint ?? 'Growth Analyst'}
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor={`${idPrefix}-prof-slug`}>{labels.slug ?? 'Slug'}</Label>
            <Input
              id={`${idPrefix}-prof-slug`}
              required
              maxLength={64}
              disabled={busy}
              value={slug}
              onChange={(e) => {
                setSlugTouched(true)
                setSlug(e.target.value.toLowerCase())
                setFormError(null)
              }}
              placeholder={labels.slugHint ?? 'growth-analyst'}
              className="aui-mono"
            />
          </div>

          <div className="flex flex-col gap-1 sm:col-span-2">
            <Label htmlFor={`${idPrefix}-prof-desc`}>{labels.description ?? 'Description'}</Label>
            <Input
              id={`${idPrefix}-prof-desc`}
              maxLength={512}
              disabled={busy}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Read-only Klaviyo + Stripe access for campaign analysts"
              {...(labels.descriptionHint !== undefined && { placeholder: labels.descriptionHint })}
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor={`${idPrefix}-prof-status`}>{labels.status ?? 'Status'}</Label>
            <select
              id={`${idPrefix}-prof-status`}
              disabled={busy}
              value={status}
              onChange={(e) => setStatus(e.target.value === 'disabled' ? 'disabled' : 'active')}
              className="h-9 rounded-ds-sm border border-ds-line-strong bg-ds-card px-2.5 text-sm font-normal text-ds-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ds-foreground disabled:opacity-50"
            >
              <option value="active">{labels.active ?? 'Active'}</option>
              <option value="disabled">{labels.disabled ?? 'Disabled'}</option>
            </select>
          </div>
        </section>

        <Separator />

        <section className="flex flex-col gap-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-xs font-medium text-ds-muted">
              {labels.accounts ?? 'Bound accounts'} ({bindings.length})
            </h3>
            {unboundConnections.length > 0 ? (
              <div className="flex flex-wrap items-center gap-2">
                <select
                  aria-label={labels.choose ?? 'Add connected account to profile'}
                  disabled={busy}
                  value={
                    unboundConnections.some((e) => e.connection.connectionId === addConnectionId)
                      ? addConnectionId
                      : (unboundConnections[0]?.connection.connectionId ?? '')
                  }
                  onChange={(e) => setAddConnectionId(e.target.value)}
                  className="h-9 max-w-56 rounded-ds-sm border border-ds-line-strong bg-ds-card px-2 text-sm font-normal text-ds-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ds-foreground disabled:opacity-50"
                >
                  {unboundConnections.map((entry) => (
                    <option
                      key={entry.connection.connectionId}
                      value={entry.connection.connectionId}
                    >
                      {entry.server.displayName}, {formatConnectAccountLabel(entry.connection)}
                    </option>
                  ))}
                </select>
                <Button
                  variant="secondary"
                  size="sm"
                  type="button"
                  disabled={busy}
                  onClick={handleAddBinding}
                >
                  <Plus className="size-3.5" aria-hidden="true" />
                  {labels.add ?? 'Bind account'}
                </Button>
              </div>
            ) : null}
          </div>

          {bindings.length === 0 ? (
            <p className="rounded-ds-sm border border-ds-line bg-ds-rail px-4 py-3 text-[0.8125rem] leading-[1.125rem] text-ds-muted">
              {labels.empty ??
                'No accounts bound yet. Choose a connected account above to grant access through this profile.'}
            </p>
          ) : (
            <div className="flex flex-col gap-3">
              {bindings.map((binding) => {
                const entry = connMap.get(binding.connectionId)
                const readTools = entry?.server.allowedReadTools ?? []
                const writeTools = entry?.server.allowedWriteTools ?? []
                const writeSet = new Set(writeTools)
                const serverTools = [...new Set([...readTools, ...writeTools])]
                const serverToolSet = new Set(serverTools)
                const selectedToolSet = new Set(binding.allowedTools)
                const orphanedTools = binding.allowedTools.filter((t) => !serverToolSet.has(t))
                const displayServerName =
                  entry?.server.displayName ?? (binding.serverDisplayName || binding.serverSlug)
                const displayAccountLabel = entry
                  ? formatConnectAccountLabel(entry.connection)
                  : binding.accountLabel
                const displayAccountSlug =
                  entry?.connection.accountSlug ?? (binding.accountSlug || 'default')
                const effectiveConnStatus = entry?.connection.status ?? binding.connectionStatus
                const effectiveServerStatus = entry?.server.status ?? binding.serverStatus
                const degradedNotice =
                  effectiveConnStatus === 'revoked'
                    ? (labels.disconnected ??
                      'Account disconnected. Remove this binding before saving.')
                    : effectiveConnStatus === 'reauth_required'
                      ? (labels.reconnect ??
                        'Account needs reconnect before bots or users can invoke tools.')
                      : effectiveServerStatus === 'disabled'
                        ? (labels.serverDisabled ?? 'Connector server is currently disabled.')
                        : effectiveServerStatus === 'revoked'
                          ? (labels.serverRemoved ?? 'Connector server was removed.')
                          : null
                const isStalePin =
                  binding.pinnedConnectionRevision !== null &&
                  entry !== undefined &&
                  binding.pinnedConnectionRevision !== entry.connection.revision
                const includesWrite =
                  binding.accessMode === 'explicit' &&
                  binding.allowedTools.some((t) => writeSet.has(t))
                const toolsLabelId = `${idPrefix}-tools-label-${binding.connectionId}`
                const pinCheckboxId = `${idPrefix}-pin-${binding.connectionId}`

                return (
                  <div
                    key={binding.connectionId}
                    data-slot="connect-profile-binding-editor"
                    className="flex flex-col gap-3 rounded-ds-sm border border-ds-line bg-ds-card p-3.5"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="flex min-w-0 flex-col gap-0.5">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-xs font-semibold text-ds-foreground">
                            {displayServerName}
                          </span>
                          <span className="text-ds-dim">/</span>
                          <span className="text-[0.8125rem] leading-[1.125rem] text-ds-muted">
                            {displayAccountLabel}
                          </span>
                          <code className="aui-mono rounded bg-ds-subtle px-1.5 py-0.5 text-xs text-ds-muted">
                            {displayAccountSlug}
                          </code>
                        </div>
                        {degradedNotice ? (
                          <p className="text-[0.8125rem] leading-[1.125rem] font-medium text-ds-warning">
                            {degradedNotice}
                          </p>
                        ) : null}
                        {isStalePin ? (
                          <p className="text-[0.8125rem] leading-[1.125rem] font-medium text-ds-warning">
                            Pinned to rev {binding.pinnedConnectionRevision}, live account is rev{' '}
                            {entry?.connection.revision}. Saving this profile re-pins to rev{' '}
                            {entry?.connection.revision}.
                          </p>
                        ) : null}
                      </div>

                      <Button
                        variant="ghost"
                        size="sm"
                        type="button"
                        disabled={busy}
                        aria-label={`${labels.remove ?? 'Remove binding'} ${displayAccountLabel}`}
                        onClick={() => removeBinding(binding.connectionId)}
                      >
                        <Trash2 className="size-3.5 text-ds-muted" aria-hidden="true" />
                      </Button>
                    </div>

                    <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                      <div className="flex flex-col gap-1.5">
                        <Label htmlFor={`${idPrefix}-mode-${binding.connectionId}`}>
                          {labels.mode ?? 'Access mode'}
                        </Label>
                        <select
                          id={`${idPrefix}-mode-${binding.connectionId}`}
                          disabled={busy}
                          value={binding.accessMode}
                          onChange={(e) => {
                            const nextMode: ConnectProfileAccessMode =
                              e.target.value === 'explicit' ? 'explicit' : 'read_only_all'
                            updateBinding(binding.connectionId, (prev) => ({
                              ...prev,
                              accessMode: nextMode,
                              allowedTools:
                                nextMode === 'explicit' && prev.allowedTools.length === 0
                                  ? [...readTools]
                                  : prev.allowedTools,
                            }))
                          }}
                          className="h-9 rounded-ds-sm border border-ds-line-strong bg-ds-card px-2 text-sm font-normal text-ds-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ds-foreground disabled:opacity-50"
                        >
                          <option value="read_only_all">
                            {labels.readOnly ?? 'Read-only (all safe reads)'}
                          </option>
                          <option value="explicit">
                            {labels.explicit ?? 'Explicit tool allowlist'}
                          </option>
                        </select>
                      </div>

                      <div className="flex flex-col gap-1.5">
                        <Label htmlFor={`${idPrefix}-alias-${binding.connectionId}`}>
                          {labels.alias ?? 'Tool alias prefix (optional)'}
                        </Label>
                        <Input
                          id={`${idPrefix}-alias-${binding.connectionId}`}
                          maxLength={32}
                          disabled={busy}
                          value={binding.toolAliasPrefix}
                          onChange={(e) =>
                            updateBinding(binding.connectionId, (prev) => ({
                              ...prev,
                              toolAliasPrefix: e.target.value.toLowerCase(),
                            }))
                          }
                          placeholder={entry?.server.slug ?? binding.serverSlug}
                          className="aui-mono"
                        />
                      </div>
                    </div>

                    {binding.accessMode === 'explicit' ? (
                      <div className="flex flex-col gap-1.5">
                        <span
                          id={toolsLabelId}
                          className="text-[0.8125rem] leading-[1.125rem] font-medium text-ds-muted"
                        >
                          {labels.tools ??
                            'Allowed tools (write tools automatically pin connection revision)'}
                        </span>
                        {serverTools.length === 0 && orphanedTools.length === 0 ? (
                          <p className="text-xs text-ds-dim">
                            {labels.noTools ??
                              'No tools allowlisted on this server yet. Sync tools on the connector first.'}
                          </p>
                        ) : (
                          <div
                            role="group"
                            aria-labelledby={toolsLabelId}
                            className="flex flex-wrap gap-1.5"
                          >
                            {serverTools.map((tool) => {
                              const selected = selectedToolSet.has(tool)
                              const isWrite = writeSet.has(tool)
                              return (
                                <button
                                  key={tool}
                                  type="button"
                                  disabled={busy}
                                  aria-pressed={selected}
                                  onClick={() =>
                                    updateBinding(binding.connectionId, (prev) => ({
                                      ...prev,
                                      allowedTools: selected
                                        ? prev.allowedTools.filter((t) => t !== tool)
                                        : [...prev.allowedTools, tool],
                                    }))
                                  }
                                  className={cn(
                                    'aui-mono inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ds-foreground disabled:opacity-50',
                                    selected
                                      ? 'border-ds-foreground bg-ds-selected text-ds-foreground'
                                      : 'border-ds-line bg-ds-subtle text-ds-muted hover:border-ds-line-strong hover:text-ds-foreground'
                                  )}
                                >
                                  <span>{tool}</span>
                                  {isWrite ? (
                                    <span className="font-sans text-xs">(write)</span>
                                  ) : null}
                                </button>
                              )
                            })}
                            {orphanedTools.map((tool) => (
                              <button
                                key={`orphan-${tool}`}
                                type="button"
                                disabled={busy}
                                aria-pressed={true}
                                onClick={() =>
                                  updateBinding(binding.connectionId, (prev) => ({
                                    ...prev,
                                    allowedTools: prev.allowedTools.filter((t) => t !== tool),
                                  }))
                                }
                                className="aui-mono inline-flex items-center gap-1 rounded-full border border-ds-warning/60 bg-ds-warning-soft px-2.5 py-0.5 text-xs text-ds-foreground transition-colors hover:border-ds-danger focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ds-foreground disabled:opacity-50"
                              >
                                <span>{tool}</span>
                                <span className="font-sans text-xs text-ds-warning">
                                  {labels.removed ?? '(removed from server, click to drop)'}
                                </span>
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    ) : null}

                    <label
                      htmlFor={pinCheckboxId}
                      className="inline-flex items-center gap-2 text-[0.8125rem] leading-[1.125rem] font-medium text-ds-foreground"
                    >
                      <Checkbox
                        id={pinCheckboxId}
                        checked={includesWrite || binding.pinConnectionRevision}
                        disabled={busy || includesWrite}
                        onCheckedChange={(checked) =>
                          updateBinding(binding.connectionId, (prev) => ({
                            ...prev,
                            pinConnectionRevision: checked === true,
                          }))
                        }
                      />
                      <span>
                        {includesWrite
                          ? (labels.pinRequired ??
                            'Pinned to connection revision (required for governed writes)')
                          : (labels.pin ??
                            'Pin to current connection revision (blocks after reconnect)')}
                      </span>
                    </label>
                  </div>
                )
              })}
            </div>
          )}
        </section>

        {profile && onRevokeProfile ? (
          <>
            <Separator />
            <section className="flex flex-col gap-2.5 rounded-ds-sm border border-ds-line bg-ds-card p-4">
              <div className="flex items-start gap-2.5">
                <ShieldAlert className="mt-0.5 size-4 shrink-0 text-ds-danger" aria-hidden="true" />
                <div className="flex flex-col gap-0.5">
                  <h3 className="text-xs font-medium text-ds-muted">
                    {labels.revokeProfile ?? 'Revoke profile'}
                  </h3>
                  <p className="text-[0.8125rem] leading-[1.125rem] text-ds-muted">
                    {labels.warning ??
                      'Permanently revoking this profile removes access for all assigned bots, users, and roles immediately.'}
                  </p>
                </div>
              </div>
              {confirmRevoke ? (
                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    variant="danger"
                    size="sm"
                    type="button"
                    disabled={busy}
                    onClick={async () => {
                      const ok = await onRevokeProfile(profile)
                      if (ok) {
                        setConfirmRevoke(false)
                        onClose?.()
                      }
                    }}
                  >
                    {busy ? (labels.revoking ?? 'Revoking…') : (labels.confirm ?? 'Confirm revoke')}
                  </Button>
                  <Button
                    variant="secondary"
                    size="sm"
                    type="button"
                    disabled={busy}
                    onClick={() => setConfirmRevoke(false)}
                  >
                    {labels.cancel ?? 'Cancel'}
                  </Button>
                </div>
              ) : (
                <div>
                  <Button
                    variant="secondary"
                    size="sm"
                    type="button"
                    disabled={busy}
                    onClick={() => setConfirmRevoke(true)}
                  >
                    <Trash2 className="size-3.5 text-ds-danger" aria-hidden="true" />
                    {labels.revokeProfile ?? 'Revoke profile'}
                  </Button>
                </div>
              )}
            </section>
          </>
        ) : null}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-ds-line bg-ds-background px-6 py-3.5">
        {formError ? (
          <p role="alert" className="min-w-0 flex-1 text-xs font-medium text-ds-danger">
            {formError}
          </p>
        ) : (
          <span className="text-xs text-ds-dim">
            {isCreate
              ? (labels.newFooter ?? 'Create reusable profile')
              : (labels.editFooter ?? `Editing rev ${profile.revision}`)}
          </span>
        )}
        <div className="flex items-center gap-2">
          {onClose ? (
            <Button variant="ghost" size="sm" type="button" disabled={busy} onClick={onClose}>
              {labels.cancel ?? 'Cancel'}
            </Button>
          ) : null}
          <Button variant="primary" size="sm" type="submit" disabled={busy}>
            {busy
              ? (labels.saving ?? 'Saving…')
              : isCreate
                ? (labels.create ?? 'Create profile')
                : (labels.save ?? 'Save changes')}
          </Button>
        </div>
      </div>
    </form>
  )

  const assignmentsPanel = (
    <div className="flex flex-1 flex-col gap-5 overflow-y-auto px-6 py-5">
      {!profile ? (
        <p className="rounded-ds-sm border border-ds-line bg-ds-rail px-4 py-3 text-[0.8125rem] leading-[1.125rem] text-ds-muted">
          {labels.saveFirst ??
            'Save this profile first to assign it to bots, org users, or org roles.'}
        </p>
      ) : (
        <>
          <section className="flex flex-col gap-2.5">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-xs font-medium text-ds-muted">
                {labels.assignments ?? 'Assignments'}
              </h3>
              <span className="aui-num text-xs text-ds-muted">{activeNonExpiredCount}</span>
            </div>

            {nonRevokedAssignments.length === 0 ? (
              <p className="rounded-ds-sm border border-ds-line bg-ds-rail px-4 py-3 text-[0.8125rem] leading-[1.125rem] text-ds-muted">
                {labels.emptyAssignments ?? 'No principals assigned yet.'}
              </p>
            ) : (
              <div className="flex flex-col gap-2">
                {(nonRevokedAssignments.length > visibleAssignmentCount
                  ? nonRevokedAssignments.slice(0, visibleAssignmentCount)
                  : nonRevokedAssignments
                ).map((assignment) => {
                  const expired = isConnectProfileAssignmentExpired(assignment, referenceNow)
                  return (
                    <div
                      key={assignment.assignmentId}
                      data-slot="connect-profile-assignment-row"
                      className="flex flex-wrap items-center justify-between gap-2 rounded-ds-sm border border-ds-line bg-ds-card px-3.5 py-2.5"
                    >
                      <div className="flex min-w-0 items-center gap-2">
                        <PrincipalIcon
                          type={assignment.principalType}
                          className="size-3.5 shrink-0 text-ds-muted"
                        />
                        <Badge tone="neutral">
                          {{
                            bot_instance: labels.bot,
                            org_user: labels.user,
                            org_role: labels.role,
                          }[assignment.principalType] ??
                            formatPrincipalTypeLabel(assignment.principalType)}
                        </Badge>
                        <code className="aui-mono truncate text-xs text-ds-foreground">
                          {assignment.principalId}
                        </code>
                        {expired ? (
                          <Badge tone="warn">{labels.expired ?? 'Expired'}</Badge>
                        ) : assignment.expiresAt ? (
                          <span className="text-[0.8125rem] leading-[1.125rem] text-ds-dim">
                            {labels.expires ?? 'Expires'}{' '}
                            {formatConnectShortDate(assignment.expiresAt)}
                          </span>
                        ) : (
                          <span className="text-[0.8125rem] leading-[1.125rem] text-ds-dim">
                            {labels.never ?? 'No expiry'}
                          </span>
                        )}
                      </div>

                      {onRevokeAssignment ? (
                        <Button
                          variant="secondary"
                          size="sm"
                          type="button"
                          disabled={busy || busyAssignmentId === assignment.assignmentId}
                          aria-label={`${labels.revoke ?? 'Revoke'} ${assignment.principalId}`}
                          onClick={() => void onRevokeAssignment(assignment)}
                        >
                          {busyAssignmentId === assignment.assignmentId
                            ? (labels.revoking ?? 'Revoking…')
                            : (labels.revoke ?? 'Revoke')}
                        </Button>
                      ) : null}
                    </div>
                  )
                })}
                {nonRevokedAssignments.length > visibleAssignmentCount ? (
                  <div
                    data-slot="connect-assignments-pagination"
                    className="flex flex-wrap items-center justify-between gap-2 rounded-ds-sm border border-ds-line bg-ds-subtle px-3 py-2 text-xs text-ds-muted"
                  >
                    <span className="aui-num">
                      Showing {visibleAssignmentCount} of {nonRevokedAssignments.length} assignments
                    </span>
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      onClick={() => setVisibleAssignmentCount((prev) => prev + 200)}
                    >
                      Show {Math.min(200, nonRevokedAssignments.length - visibleAssignmentCount)}{' '}
                      more
                    </Button>
                  </div>
                ) : null}
              </div>
            )}
          </section>

          {onAssignProfile ? (
            <>
              <Separator />
              <form
                data-slot="connect-profile-assign-form"
                onSubmit={(e) => void handleAssign(e)}
                className="flex flex-col gap-3 rounded-ds-sm border border-ds-line bg-ds-subtle p-4"
              >
                <h3 className="text-xs font-medium text-ds-muted">Assign principal</h3>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <div className="flex flex-col gap-1.5">
                    <Label htmlFor={`${idPrefix}-assign-type`}>
                      {labels.type ?? 'Principal type'}
                    </Label>
                    <select
                      id={`${idPrefix}-assign-type`}
                      disabled={busy}
                      value={principalType}
                      onChange={(e) => {
                        const v = e.target.value
                        if (v === 'bot_instance' || v === 'org_user' || v === 'org_role') {
                          setPrincipalType(v)
                          setPrincipalId('')
                          setAssignError(null)
                        }
                      }}
                      className="h-9 rounded-ds-sm border border-ds-line-strong bg-ds-card px-2 text-sm font-normal text-ds-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ds-foreground disabled:opacity-50"
                    >
                      <option value="bot_instance">{labels.bot ?? 'Bot instance'}</option>
                      <option value="org_user">{labels.user ?? 'Org user'}</option>
                      <option value="org_role">{labels.role ?? 'Org role'}</option>
                    </select>
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <Label htmlFor={`${idPrefix}-assign-id`}>
                      {labels.principal ?? 'Principal ID'}
                    </Label>
                    <Input
                      id={`${idPrefix}-assign-id`}
                      required
                      maxLength={128}
                      disabled={busy}
                      list={
                        principalType === 'bot_instance'
                          ? `${idPrefix}-assign-bots`
                          : principalType === 'org_role'
                            ? `${idPrefix}-assign-roles`
                            : undefined
                      }
                      value={principalId}
                      onChange={(e) => {
                        setPrincipalId(e.target.value)
                        setAssignError(null)
                      }}
                      placeholder={
                        labels.principalHint ??
                        (principalType === 'bot_instance'
                          ? 'hermes'
                          : principalType === 'org_role'
                            ? 'growth_analyst'
                            : 'usr_...')
                      }
                      className="aui-mono"
                    />
                    <datalist id={`${idPrefix}-assign-bots`}>
                      {botInstances.map((b) => (
                        <option key={b} value={b} />
                      ))}
                    </datalist>
                    <datalist id={`${idPrefix}-assign-roles`}>
                      {roleSuggestions.map((r) => (
                        <option key={r} value={r} />
                      ))}
                    </datalist>
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <Label htmlFor={`${idPrefix}-assign-exp`}>{labels.expiry ?? 'Expiry'}</Label>
                    <select
                      id={`${idPrefix}-assign-exp`}
                      disabled={busy}
                      value={expiryDays}
                      onChange={(e) => setExpiryDays(e.target.value)}
                      className="h-9 rounded-ds-sm border border-ds-line-strong bg-ds-card px-2 text-sm font-normal text-ds-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ds-foreground disabled:opacity-50"
                    >
                      <option value="none">{labels.never ?? 'No expiry'}</option>
                      <option value="30">{labels.month ?? '30 days'}</option>
                      <option value="90">{labels.quarter ?? '90 days'}</option>
                      <option value="365">{labels.year ?? '365 days'}</option>
                    </select>
                  </div>
                </div>

                {assignError ? (
                  <p role="alert" className="text-xs font-medium text-ds-danger">
                    {assignError}
                  </p>
                ) : null}

                <div>
                  <Button variant="primary" size="sm" type="submit" disabled={busy}>
                    {labels.assign ?? 'Assign profile'}
                  </Button>
                </div>
              </form>
            </>
          ) : null}
        </>
      )}
    </div>
  )

  return (
    <>
      {inDialog ? (
        <DialogHeader className="border-b border-ds-line px-6 pt-5 pr-12 pb-4">
          {header}
        </DialogHeader>
      ) : (
        <div className="flex flex-col gap-1 border-b border-ds-line px-6 pt-5 pb-4">{header}</div>
      )}

      {error ? (
        <div
          role="alert"
          className="border-b border-ds-line bg-ds-danger-soft px-6 py-2.5 text-xs font-medium text-ds-danger"
        >
          {error}
        </div>
      ) : null}

      {isCreate ? (
        bindingsForm
      ) : (
        <Tabs
          value={activeTab}
          onValueChange={(v) => {
            if (v === 'bindings' || v === 'assignments') onTabChange(v)
          }}
          className="flex min-h-0 flex-1 flex-col"
        >
          <div className="border-b border-ds-line bg-ds-background px-6 py-2.5">
            <TabsList>
              <TabsTrigger value="bindings">
                {labels.bindings ?? 'Bindings'} ({bindings.length})
              </TabsTrigger>
              <TabsTrigger value="assignments">
                {labels.assignments ?? 'Assignments'} ({activeNonExpiredCount})
              </TabsTrigger>
            </TabsList>
          </div>

          <TabsContent
            value="bindings"
            className="min-h-0 flex-1 flex-col focus-visible:outline-2 focus-visible:outline-offset-[-4px] focus-visible:outline-ds-foreground data-[state=active]:flex data-[state=inactive]:hidden"
          >
            {bindingsForm}
          </TabsContent>

          <TabsContent
            value="assignments"
            className="min-h-0 flex-1 flex-col focus-visible:outline-2 focus-visible:outline-offset-[-4px] focus-visible:outline-ds-foreground data-[state=active]:flex data-[state=inactive]:hidden"
          >
            {assignmentsPanel}
          </TabsContent>
        </Tabs>
      )}
    </>
  )
}

/** Standalone portal-free Connector Profile editor & assignment surface (SSR-safe). */
export function ConnectProfilePanel({ className, ...props }: ConnectProfilePanelProps) {
  return (
    <div
      data-slot="connect-profile-panel"
      className={cn(
        'flex flex-col rounded-ds-md border border-ds-line bg-ds-card text-ds-foreground',
        className
      )}
    >
      <ConnectProfileContent
        key={`${props.profile?.connectorProfileId ?? 'new'}:${props.profile?.revision ?? 0}`}
        {...props}
        inDialog={false}
      />
    </div>
  )
}

/** Right-edge Connector Profile editor & assignment drawer. */
export function ConnectProfileDrawer({
  open,
  onClose,
  className,
  ...props
}: ConnectProfileDrawerProps) {
  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) onClose()
      }}
    >
      <DialogContent
        data-slot="connect-profile-drawer"
        className={cn(
          'aui-drawer-sheet top-0 right-0 bottom-0 left-auto flex h-dvh max-h-dvh w-full max-w-xl translate-x-0 translate-y-0 flex-col gap-0 rounded-none border-0 border-l border-ds-line bg-ds-card p-0 shadow-xl',
          className
        )}
      >
        {open ? (
          <ConnectProfileContent
            key={`${props.profile?.connectorProfileId ?? 'new'}:${props.profile?.revision ?? 0}`}
            {...props}
            onClose={onClose}
            inDialog={true}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  )
}

export interface ConnectProfilesConfigApplyOptions {
  readonly prune: boolean
  readonly repinConnections: boolean
}

export interface ConnectProfilesConfigPanelProps {
  readonly initialConfig: ConnectProfilesConfig | null
  readonly busy: boolean
  readonly error?: string | null
  readonly onExport?: () => Promise<ConnectProfilesConfig | null>
  readonly onDiff: (
    config: ConnectProfilesConfig,
    options: ConnectProfilesConfigApplyOptions
  ) => Promise<ConnectProfilesDiff | null>
  readonly onApply: (
    config: ConnectProfilesConfig,
    options: ConnectProfilesConfigApplyOptions
  ) => Promise<{ readonly applied: boolean; readonly diff: ConnectProfilesDiff } | null>
  readonly onClose?: () => void
  readonly className?: string
}

export interface ConnectProfilesConfigDialogProps extends Omit<
  ConnectProfilesConfigPanelProps,
  'onClose'
> {
  readonly open: boolean
  readonly onClose: () => void
}

const EMPTY_PROFILES_MANIFEST_JSON =
  '{\n  "schemaVersion": "archway.connect.profiles/v1",\n  "profiles": []\n}'

function ConnectProfilesConfigContent({
  initialConfig,
  busy,
  error,
  onExport,
  onDiff,
  onApply,
  onClose,
  inDialog,
}: ConnectProfilesConfigPanelProps & { readonly inDialog: boolean }) {
  const idPrefix = useId()
  const serializedInitial = useMemo(
    () => (initialConfig ? JSON.stringify(initialConfig, null, 2) : null),
    [initialConfig]
  )
  const [editedJson, setEditedJson] = useState<string | null>(null)
  const jsonText = editedJson ?? serializedInitial ?? EMPTY_PROFILES_MANIFEST_JSON
  const mountedRef = useRef(true)
  const copyTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const [prune, setPrune] = useState(false)
  const [repinConnections, setRepinConnections] = useState(false)
  const [diffResult, setDiffResult] = useState<ConnectProfilesDiff | null>(null)
  const [parseError, setParseError] = useState<string | null>(null)
  const [statusMessage, setStatusMessage] = useState<string | null>(null)
  const [confirmDangerousApply, setConfirmDangerousApply] = useState(false)
  const [copyState, setCopyState] = useState<'idle' | 'copied' | 'failed'>('idle')

  useEffect(() => {
    mountedRef.current = true
    return () => {
      mountedRef.current = false
      if (copyTimeoutRef.current !== null) {
        clearTimeout(copyTimeoutRef.current)
        copyTimeoutRef.current = null
      }
    }
  }, [])

  const isDangerousApply = prune || repinConnections
  const hasFreshDiff = diffResult !== null

  function invalidatePreview() {
    setDiffResult(null)
    setStatusMessage(null)
    setConfirmDangerousApply(false)
  }

  function parseManifest(): ConnectProfilesConfig | null {
    try {
      const parsed = JSON.parse(jsonText) as ConnectProfilesConfig
      if (
        !parsed ||
        typeof parsed !== 'object' ||
        parsed.schemaVersion !== 'archway.connect.profiles/v1' ||
        !Array.isArray(parsed.profiles)
      ) {
        setParseError(
          'Manifest must have schemaVersion "archway.connect.profiles/v1" and a profiles array.'
        )
        return null
      }
      setParseError(null)
      return parsed
    } catch {
      setParseError('Enter valid JSON before previewing or applying.')
      return null
    }
  }

  async function handleExport() {
    if (!onExport || busy) return
    invalidatePreview()
    const cfg = await onExport()
    if (cfg && mountedRef.current) {
      setEditedJson(JSON.stringify(cfg, null, 2))
      setParseError(null)
    }
  }

  async function handleCopy() {
    if (copyTimeoutRef.current !== null) {
      clearTimeout(copyTimeoutRef.current)
      copyTimeoutRef.current = null
    }
    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(jsonText)
        if (!mountedRef.current) return
        setCopyState('copied')
      } else {
        setCopyState('failed')
      }
    } catch {
      if (!mountedRef.current) return
      setCopyState('failed')
    }
    copyTimeoutRef.current = setTimeout(() => {
      if (mountedRef.current) setCopyState('idle')
      copyTimeoutRef.current = null
    }, 2000)
  }

  async function handlePreviewDiff() {
    if (busy) return
    const cfg = parseManifest()
    if (!cfg) return
    setStatusMessage(null)
    setConfirmDangerousApply(false)
    const diff = await onDiff(cfg, { prune, repinConnections })
    if (diff) {
      setDiffResult(diff)
    }
  }

  async function executeApply() {
    if (busy) return
    const cfg = parseManifest()
    if (!cfg) return
    setStatusMessage(null)
    const res = await onApply(cfg, { prune, repinConnections })
    if (res) {
      setDiffResult(res.diff)
      setConfirmDangerousApply(false)
      setStatusMessage(
        res.applied
          ? 'Applied the connector profiles manifest.'
          : 'No changes needed. Live state already matches this manifest.'
      )
    }
  }

  const pruneId = `${idPrefix}-cfg-prune`
  const repinId = `${idPrefix}-cfg-repin`

  const heading = (
    <div className="flex items-start gap-3">
      <div className="flex size-9 shrink-0 items-center justify-center rounded-ds-sm border border-ds-line bg-ds-subtle text-ds-foreground">
        <Code2 className="size-4" aria-hidden="true" />
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        {inDialog ? (
          <DialogTitle>Connector profiles config-as-code</DialogTitle>
        ) : (
          <h2 className="text-sm leading-5 font-semibold text-ds-foreground">
            Connector profiles config-as-code
          </h2>
        )}
        {inDialog ? (
          <DialogDescription className="text-xs leading-relaxed text-ds-muted">
            Export, diff, and transactionally apply secret-free archway.connect.profiles/v1 JSON.
          </DialogDescription>
        ) : (
          <p className="text-xs leading-relaxed text-ds-muted">
            Export, diff, and transactionally apply secret-free archway.connect.profiles/v1 JSON.
          </p>
        )}
      </div>
    </div>
  )

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      {inDialog ? (
        <DialogHeader className="border-b border-ds-line px-6 pt-5 pr-12 pb-4">
          {heading}
        </DialogHeader>
      ) : (
        <div className="border-b border-ds-line px-6 pt-5 pb-4">{heading}</div>
      )}

      {error ? (
        <div
          role="alert"
          className="border-b border-ds-line bg-ds-danger-soft px-6 py-2.5 text-xs font-medium text-ds-danger"
        >
          {error}
        </div>
      ) : null}

      <div className="flex flex-1 flex-col gap-4 overflow-y-auto px-6 py-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="aui-mono text-xs text-ds-muted">archway.connect.profiles/v1</span>
          <div className="flex items-center gap-2">
            {onExport ? (
              <Button
                variant="secondary"
                size="sm"
                type="button"
                disabled={busy}
                onClick={() => void handleExport()}
              >
                Refresh export
              </Button>
            ) : null}
            <Button variant="secondary" size="sm" type="button" onClick={() => void handleCopy()}>
              {copyState === 'copied' ? (
                <>
                  <Check className="size-3.5" aria-hidden="true" />
                  Copied
                </>
              ) : (
                <>
                  <Copy className="size-3.5" aria-hidden="true" />
                  Copy JSON
                </>
              )}
            </Button>
            <span className="sr-only" aria-live="polite">
              {copyState === 'copied'
                ? 'Manifest JSON copied to clipboard.'
                : copyState === 'failed'
                  ? 'Clipboard unavailable. Copy the manifest JSON from the editor.'
                  : ''}
            </span>
          </div>
        </div>

        <textarea
          aria-label="Connector Profiles JSON manifest"
          disabled={busy}
          value={jsonText}
          onChange={(e) => {
            setEditedJson(e.target.value)
            setParseError(null)
            invalidatePreview()
          }}
          rows={14}
          spellCheck={false}
          className="aui-mono w-full rounded-ds-sm border border-ds-line-strong bg-ds-subtle p-3 text-xs leading-relaxed text-ds-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ds-foreground disabled:opacity-60"
        />

        <div className="flex flex-wrap items-center gap-4">
          <label
            htmlFor={pruneId}
            className="inline-flex items-center gap-2 text-[0.8125rem] leading-[1.125rem] font-medium text-ds-foreground"
          >
            <Checkbox
              id={pruneId}
              disabled={busy}
              checked={prune}
              onCheckedChange={(c) => {
                setPrune(c === true)
                invalidatePreview()
              }}
            />
            <span>Prune profiles omitted from this manifest</span>
          </label>
          <label
            htmlFor={repinId}
            className="inline-flex items-center gap-2 text-[0.8125rem] leading-[1.125rem] font-medium text-ds-foreground"
          >
            <Checkbox
              id={repinId}
              disabled={busy}
              checked={repinConnections}
              onCheckedChange={(c) => {
                setRepinConnections(c === true)
                invalidatePreview()
              }}
            />
            <span>Re-pin stale write connections to live revision</span>
          </label>
        </div>

        {isDangerousApply ? (
          <div
            data-slot="connect-profiles-config-danger-notice"
            className="flex items-start gap-2.5 rounded-ds-sm border border-ds-warning/50 bg-ds-warning-soft/50 px-3.5 py-2.5 text-xs text-ds-foreground"
          >
            <ShieldAlert className="mt-0.5 size-4 shrink-0 text-ds-danger" aria-hidden="true" />
            <div className="flex flex-col gap-0.5">
              <span className="font-semibold">Destructive or pin-override option enabled</span>
              <span className="text-ds-muted">
                {prune && repinConnections
                  ? 'Applying this manifest permanently revokes omitted profiles and updates stale write-tool pins to live OAuth revisions.'
                  : prune
                    ? 'Applying this manifest permanently revokes active profiles omitted from it across this tenant.'
                    : 'Applying this manifest updates stale write-tool connection pins to live OAuth revisions.'}{' '}
                Preview the diff first before confirming apply.
              </span>
            </div>
          </div>
        ) : null}

        {parseError ? (
          <p role="alert" className="text-xs font-medium text-ds-danger">
            {parseError}
          </p>
        ) : null}

        {copyState === 'failed' ? (
          <p role="status" className="text-xs text-ds-warning">
            Clipboard access was blocked. Select and copy the JSON directly from the editor.
          </p>
        ) : null}

        {statusMessage ? (
          <Badge role="status" tone="ok">
            {statusMessage}
          </Badge>
        ) : null}

        {diffResult ? (
          <div
            data-slot="connect-profiles-config-diff"
            className="flex flex-col gap-2 rounded-ds-sm border border-ds-line bg-ds-subtle p-3.5 text-xs"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="font-semibold text-ds-foreground">Diff preview</span>
              <Badge tone={diffResult.hasChanges ? 'warn' : 'ok'}>
                {diffResult.hasChanges ? 'Changes pending' : 'In sync'}
              </Badge>
            </div>
            {diffResult.toCreate.length > 0 ? (
              <div className="text-ds-success">
                + Create: <code className="aui-mono">{diffResult.toCreate.join(', ')}</code>
              </div>
            ) : null}
            {diffResult.toUpdate.length > 0 ? (
              <div className="text-ds-foreground">
                ~ Update:{' '}
                {diffResult.toUpdate.map((u) => (
                  <code key={u.slug} className="aui-mono mr-2">
                    {u.slug} ({u.changes.join(', ')})
                  </code>
                ))}
              </div>
            ) : null}
            {diffResult.toRevoke.length > 0 ? (
              <div className="text-ds-danger">
                - Revoke: <code className="aui-mono">{diffResult.toRevoke.join(', ')}</code>
              </div>
            ) : null}
            {diffResult.unmanaged.length > 0 ? (
              <div className="text-ds-muted">
                Unmanaged (preserved):{' '}
                <code className="aui-mono">{diffResult.unmanaged.join(', ')}</code>
              </div>
            ) : null}
          </div>
        ) : null}
      </div>

      <div className="flex flex-wrap items-center justify-end gap-2 border-t border-ds-line bg-ds-background px-6 py-3.5">
        {onClose ? (
          <Button variant="ghost" size="sm" type="button" disabled={busy} onClick={onClose}>
            Close
          </Button>
        ) : null}
        <Button
          variant="secondary"
          size="sm"
          type="button"
          disabled={busy}
          onClick={() => void handlePreviewDiff()}
        >
          Preview diff
        </Button>
        {isDangerousApply ? (
          confirmDangerousApply && hasFreshDiff ? (
            <>
              <Button
                variant="danger"
                size="sm"
                type="button"
                disabled={busy}
                onClick={() => void executeApply()}
              >
                {busy ? 'Applying…' : 'Confirm apply'}
              </Button>
              <Button
                variant="secondary"
                size="sm"
                type="button"
                disabled={busy}
                onClick={() => setConfirmDangerousApply(false)}
              >
                Cancel
              </Button>
            </>
          ) : (
            <Button
              variant="danger"
              size="sm"
              type="button"
              disabled={busy || !hasFreshDiff}
              title={
                !hasFreshDiff ? 'Preview diff before applying with prune or re-pin' : undefined
              }
              onClick={() => setConfirmDangerousApply(true)}
            >
              {busy ? 'Applying…' : 'Apply with overrides'}
            </Button>
          )
        ) : (
          <Button
            variant="primary"
            size="sm"
            type="button"
            disabled={busy}
            onClick={() => void executeApply()}
          >
            {busy ? 'Applying…' : 'Apply manifest'}
          </Button>
        )}
      </div>
    </div>
  )
}

/** Standalone portal-free Config-as-Code panel for Connector Profiles (SSR-safe). */
export function ConnectProfilesConfigPanel({
  className,
  ...props
}: ConnectProfilesConfigPanelProps) {
  return (
    <div
      data-slot="connect-profiles-config-panel"
      className={cn(
        'flex flex-col rounded-ds-md border border-ds-line bg-ds-card text-ds-foreground',
        className
      )}
    >
      <ConnectProfilesConfigContent {...props} inDialog={false} />
    </div>
  )
}

/** Modal drawer/dialog for Connector Profiles Config-as-Code export, diff, and apply. */
export function ConnectProfilesConfigDialog({
  open,
  onClose,
  className,
  ...props
}: ConnectProfilesConfigDialogProps) {
  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) onClose()
      }}
    >
      <DialogContent
        data-slot="connect-profiles-config-dialog"
        className={cn(
          'aui-drawer-sheet top-0 right-0 bottom-0 left-auto flex h-dvh max-h-dvh w-full max-w-xl translate-x-0 translate-y-0 flex-col gap-0 rounded-none border-0 border-l border-ds-line bg-ds-card p-0 shadow-xl',
          className
        )}
      >
        {open ? (
          <ConnectProfilesConfigContent {...props} onClose={onClose} inDialog={true} />
        ) : null}
      </DialogContent>
    </Dialog>
  )
}
