export type ConnectTrustClass = 'external_oauth' | 'internal_service'
export type ConnectAuthMode = 'oauth21_cimd' | 'oauth21_dcr' | 'oauth21_static' | 'service_hmac'
export type ConnectServerStatus = 'active' | 'disabled' | 'revoked'
export type ConnectConnectionStatus = 'verified' | 'reauth_required' | 'revoked' | 'not_connected'

export interface ConnectCanaryPreset {
  readonly id: string
  readonly slug: string
  readonly displayName: string
  readonly description: string
  readonly endpointUrl: string
  readonly trustClass: ConnectTrustClass
  readonly authMode: ConnectAuthMode
  readonly scopes?: readonly string[]
  readonly allowedReadTools: readonly string[]
  readonly allowedWriteTools: readonly string[]
  readonly timeoutMs: number
  readonly maxResponseBytes: number
}

export interface ConnectServerRecord {
  readonly serverId: string
  readonly slug: string
  readonly displayName: string
  readonly endpointUrl: string
  readonly trustClass: ConnectTrustClass
  readonly authMode: ConnectAuthMode
  readonly status: ConnectServerStatus
  readonly allowedReadTools: readonly string[]
  readonly allowedWriteTools: readonly string[]
  readonly revision: number
  readonly timeoutMs?: number
  readonly maxResponseBytes?: number
  readonly scopes?: readonly string[]
  readonly oauthIssuerUrl?: string | null
  readonly oauthClientId?: string | null
}

export interface ConnectConnectionRecord {
  readonly connectionId: string
  readonly serverId: string
  readonly subject: string
  readonly revision: number
  readonly status: 'verified' | 'reauth_required' | 'revoked'
}

export interface ConnectGrantRecord {
  readonly grantId: string
  readonly botInstanceId: string
  readonly connectionId: string
  readonly connectionRevision: number
  readonly allowedTools: readonly string[]
  readonly revision: number
  readonly revoked: boolean
  readonly expiresAt: string
}

export interface ConnectCatalogInput {
  readonly servers: readonly ConnectServerRecord[]
  readonly connections: readonly ConnectConnectionRecord[]
  readonly grants: readonly ConnectGrantRecord[]
  readonly presets: readonly ConnectCanaryPreset[]
}

export interface ConnectFederationOverview extends ConnectCatalogInput {
  readonly available: boolean
  readonly profileId: string
  readonly authorizedProfiles: readonly string[]
  readonly botInstances: readonly string[]
}

export type ConnectCatalogState =
  'available' | 'needs_auth' | 'connected' | 'reauth_required' | 'disabled'

export type ConnectCatalogCategory = 'external_mcp' | 'internal_service'

export type ConnectCatalogFilter = 'all' | 'connected' | 'available'

export interface ConnectCatalogCounts {
  readonly all: number
  readonly connected: number
  readonly available: number
}

export interface ConnectCatalogItem {
  readonly key: string
  readonly slug: string
  readonly displayName: string
  readonly shortDescription: string
  readonly category: ConnectCatalogCategory
  readonly state: ConnectCatalogState
  readonly preset: ConnectCanaryPreset | null
  readonly server: ConnectServerRecord | null
  readonly connection: ConnectConnectionRecord | null
  readonly connections: readonly ConnectConnectionRecord[]
  readonly grants: readonly ConnectGrantRecord[]
  readonly activeGrantCount: number
  readonly allowedReadTools: readonly string[]
  readonly allowedWriteTools: readonly string[]
  readonly endpointUrl: string
  readonly authMode: ConnectAuthMode
  readonly trustClass: ConnectTrustClass
  readonly timeoutMs: number
  readonly maxResponseBytes: number
}

export interface ConnectDiscoveredTool {
  readonly name: string
  readonly description: string
  readonly readOnlyHint: boolean
  readonly destructiveHint: boolean
  readonly idempotentHint: boolean
  readonly suggestedAccess: 'read' | 'write'
}

export interface ConnectDiscoveredCatalog {
  readonly connectionId: string
  readonly connectionRevision: number
  readonly serverId: string
  readonly serverSlug: string
  readonly tools: readonly ConnectDiscoveredTool[]
  readonly suggestedReadTools: readonly string[]
  readonly suggestedWriteTools: readonly string[]
}

const DEFAULT_TIMEOUT_MS = 15_000
const DEFAULT_MAX_RESPONSE_BYTES = 1_048_576
const CONNECT_TOOL_NAME_RE = /^[A-Za-z0-9_.:-]{1,128}$/

const KNOWN_SHORT_DESCRIPTIONS: ReadonlyMap<string, string> = new Map([
  ['notion', 'Search pages, databases, and workspace documentation'],
  ['sentry', 'Inspect issues, stack traces, and release health'],
  ['figma', 'Read design files, frames, and component specs'],
  ['stripe', 'Inspect customers, invoices, and payment activity'],
  ['archway-rust-service', 'Signed internal Rust MCP service endpoint'],
])

const CONNECTION_PRIORITY: Readonly<Record<ConnectConnectionRecord['status'], number>> = {
  verified: 3,
  reauth_required: 2,
  revoked: 1,
}

const SERVER_STATUS_PRIORITY: Readonly<Record<Exclude<ConnectServerStatus, 'revoked'>, number>> = {
  active: 2,
  disabled: 1,
}

const STATE_SORT_RANK: Readonly<Record<ConnectCatalogState, number>> = {
  connected: 0,
  reauth_required: 1,
  needs_auth: 2,
  available: 3,
  disabled: 4,
}

type NonRevokedServer = ConnectServerRecord & { readonly status: 'active' | 'disabled' }

function parseHostname(raw: string): string | null {
  try {
    return new URL(raw).hostname || null
  } catch {
    return null
  }
}

function resolveShortDescription(
  slug: string,
  preset: ConnectCanaryPreset | null,
  server: ConnectServerRecord | null
): string {
  const known = KNOWN_SHORT_DESCRIPTIONS.get(slug)
  if (known) return known

  const rawPresetDesc = preset?.description?.trim()
  if (rawPresetDesc) {
    const firstSentence = (rawPresetDesc.split(/\.\s+/)[0] ?? rawPresetDesc)
      .replace(/\.+$/, '')
      .trim()
    if (firstSentence) {
      return firstSentence.length > 96 ? `${firstSentence.slice(0, 93).trimEnd()}…` : firstSentence
    }
  }

  const trustClass = server?.trustClass ?? preset?.trustClass
  const endpoint = server?.endpointUrl ?? preset?.endpointUrl
  const host = endpoint ? parseHostname(endpoint) : null
  if (host) {
    return trustClass === 'internal_service'
      ? `Internal service at ${host}`
      : `MCP server at ${host}`
  }

  return trustClass === 'internal_service' ? 'Internal MCP service' : 'External MCP connector'
}

function resolveLifecycleState(
  server: ConnectServerRecord | null,
  connection: ConnectConnectionRecord | null
): ConnectCatalogState {
  if (!server) return 'available'
  if (server.status === 'disabled') return 'disabled'
  if (connection?.status === 'verified') return 'connected'
  if (connection?.status === 'reauth_required') return 'reauth_required'
  return 'needs_auth'
}

function indexActiveConnectionsByServer(
  connections: readonly ConnectConnectionRecord[]
): ReadonlyMap<string, readonly ConnectConnectionRecord[]> {
  const map = new Map<string, ConnectConnectionRecord[]>()
  for (const conn of connections) {
    if (conn.status === 'revoked') continue
    const list = map.get(conn.serverId)
    if (list) {
      list.push(conn)
    } else {
      map.set(conn.serverId, [conn])
    }
  }
  for (const list of map.values()) {
    list.sort((a, b) => {
      const priorityDiff = CONNECTION_PRIORITY[b.status] - CONNECTION_PRIORITY[a.status]
      return priorityDiff !== 0 ? priorityDiff : b.revision - a.revision
    })
  }
  return map
}

function indexActiveServersBySlug(
  servers: readonly ConnectServerRecord[]
): ReadonlyMap<string, NonRevokedServer> {
  const map = new Map<string, NonRevokedServer>()
  for (const server of servers) {
    if (server.status === 'revoked') continue
    const activeServer: NonRevokedServer = { ...server, status: server.status }
    const existing = map.get(activeServer.slug)
    if (
      !existing ||
      SERVER_STATUS_PRIORITY[activeServer.status] > SERVER_STATUS_PRIORITY[existing.status] ||
      (existing.status === activeServer.status && activeServer.revision > existing.revision)
    ) {
      map.set(activeServer.slug, activeServer)
    }
  }
  return map
}

export interface ConnectCatalogOptions {
  readonly now?: Date | string | number
}

function resolveReferenceTimestampMs(now?: Date | string | number): number {
  if (now === undefined) return Date.now()
  if (now instanceof Date) return now.getTime()
  if (typeof now === 'string') return Date.parse(now)
  return now
}

/**
 * Returns true when a grant's `expiresAt` timestamp is at or before `now` (defaults to
 * `Date.now()`). Unparseable timestamps return `false`.
 */
export function isConnectGrantExpired(
  grant: Pick<ConnectGrantRecord, 'expiresAt'>,
  now?: Date | string | number
): boolean {
  const expiresMs = Date.parse(grant.expiresAt)
  const nowMs = resolveReferenceTimestampMs(now)
  if (!Number.isFinite(expiresMs) || !Number.isFinite(nowMs)) return false
  return expiresMs <= nowMs
}

function buildCatalogItem(
  slug: string,
  preset: ConnectCanaryPreset | null,
  server: ConnectServerRecord | null,
  connectionsByServerId: ReadonlyMap<string, readonly ConnectConnectionRecord[]>,
  allGrants: readonly ConnectGrantRecord[],
  referenceNowMs: number
): ConnectCatalogItem {
  const serverConnections = server ? (connectionsByServerId.get(server.serverId) ?? []) : []
  const connection = serverConnections[0] ?? null
  const connById = new Map(serverConnections.map((c) => [c.connectionId, c]))
  const grants = serverConnections.length
    ? allGrants.filter((g) => !g.revoked && connById.has(g.connectionId))
    : []
  const activeGrantCount = grants.filter((g) => {
    const conn = connById.get(g.connectionId)
    return Boolean(
      conn && g.connectionRevision === conn.revision && !isConnectGrantExpired(g, referenceNowMs)
    )
  }).length
  const trustClass = server?.trustClass ?? preset?.trustClass ?? 'external_oauth'
  const authMode = server?.authMode ?? preset?.authMode ?? 'oauth21_cimd'
  const category: ConnectCatalogCategory =
    trustClass === 'internal_service' ? 'internal_service' : 'external_mcp'

  return {
    key: slug,
    slug,
    displayName: server?.displayName ?? preset?.displayName ?? slug,
    shortDescription: resolveShortDescription(slug, preset, server),
    category,
    state: resolveLifecycleState(server, connection),
    preset,
    server,
    connection,
    connections: serverConnections,
    grants,
    activeGrantCount,
    allowedReadTools: server ? server.allowedReadTools : (preset?.allowedReadTools ?? []),
    allowedWriteTools: server ? server.allowedWriteTools : (preset?.allowedWriteTools ?? []),
    endpointUrl: server?.endpointUrl ?? preset?.endpointUrl ?? '',
    authMode,
    trustClass,
    timeoutMs: server?.timeoutMs ?? preset?.timeoutMs ?? DEFAULT_TIMEOUT_MS,
    maxResponseBytes:
      server?.maxResponseBytes ?? preset?.maxResponseBytes ?? DEFAULT_MAX_RESPONSE_BYTES,
  }
}

export function buildConnectCatalog(
  input: ConnectCatalogInput,
  options?: ConnectCatalogOptions
): readonly ConnectCatalogItem[] {
  const referenceNowMs = resolveReferenceTimestampMs(options?.now)
  const connectionsByServerId = indexActiveConnectionsByServer(input.connections)
  const serverBySlug = indexActiveServersBySlug(input.servers)
  const seenSlugs = new Set<string>()
  const ordered: Array<{ readonly order: number; readonly item: ConnectCatalogItem }> = []

  for (const preset of input.presets) {
    if (seenSlugs.has(preset.slug)) continue
    seenSlugs.add(preset.slug)
    const server = serverBySlug.get(preset.slug) ?? null
    ordered.push({
      order: ordered.length,
      item: buildCatalogItem(
        preset.slug,
        preset,
        server,
        connectionsByServerId,
        input.grants,
        referenceNowMs
      ),
    })
  }

  for (const server of input.servers) {
    if (server.status === 'revoked' || seenSlugs.has(server.slug)) continue
    seenSlugs.add(server.slug)
    const canonicalServer = serverBySlug.get(server.slug) ?? server
    ordered.push({
      order: ordered.length,
      item: buildCatalogItem(
        canonicalServer.slug,
        null,
        canonicalServer,
        connectionsByServerId,
        input.grants,
        referenceNowMs
      ),
    })
  }

  ordered.sort((a, b) => {
    const rankDiff = STATE_SORT_RANK[a.item.state] - STATE_SORT_RANK[b.item.state]
    return rankDiff !== 0 ? rankDiff : a.order - b.order
  })

  return ordered.map((entry) => entry.item)
}

export function filterConnectCatalog(
  items: readonly ConnectCatalogItem[],
  filter: ConnectCatalogFilter,
  query: string
): readonly ConnectCatalogItem[] {
  const normalizedQuery = query.trim().toLowerCase()

  return items.filter((item) => {
    if (filter === 'connected' && item.state !== 'connected' && item.state !== 'reauth_required') {
      return false
    }
    if (filter === 'available' && item.state !== 'available' && item.state !== 'needs_auth') {
      return false
    }
    if (!normalizedQuery) return true

    return (
      item.displayName.toLowerCase().includes(normalizedQuery) ||
      item.slug.toLowerCase().includes(normalizedQuery) ||
      item.shortDescription.toLowerCase().includes(normalizedQuery) ||
      item.allowedReadTools.some((tool) => tool.toLowerCase().includes(normalizedQuery)) ||
      item.allowedWriteTools.some((tool) => tool.toLowerCase().includes(normalizedQuery))
    )
  })
}

/**
 * Counts total, connected (`connected` + `reauth_required`), and available
 * (`available` + `needs_auth`) items in a Connect catalog.
 */
export function countConnectCatalogBuckets(
  items: readonly ConnectCatalogItem[]
): ConnectCatalogCounts {
  let connected = 0
  let available = 0

  for (const item of items) {
    if (item.state === 'connected' || item.state === 'reauth_required') {
      connected += 1
    } else if (item.state === 'available' || item.state === 'needs_auth') {
      available += 1
    }
  }

  return {
    all: items.length,
    connected,
    available,
  }
}

/**
 * Formats an ISO timestamp as a short UTC date (`Mon D, YYYY`) deterministically across SSR,
 * client hydration, and CI timezones, falling back to the raw string when invalid.
 */
export function formatConnectShortDate(iso: string): string {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return iso
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  })
}

export interface ConnectPolicyLimitsInput {
  readonly timeoutMs?: number
  readonly maxResponseBytes?: number
}

/**
 * Checks whether a Connect MCP tool name matches the allowed ASCII identifier charset and length.
 */
export function isValidConnectToolName(tool: string): boolean {
  return CONNECT_TOOL_NAME_RE.test(tool)
}

/**
 * Validates Connect server timeout (`500`–`120000` ms) and response cap (`4096`–`2097152` bytes)
 * bounds, returning a human-readable error message or `null` when valid.
 */
export function validateConnectPolicyLimits(input: ConnectPolicyLimitsInput): string | null {
  if (
    input.timeoutMs !== undefined &&
    (!Number.isFinite(input.timeoutMs) || input.timeoutMs < 500 || input.timeoutMs > 120_000)
  ) {
    return 'Timeout must be between 0.5 and 120 seconds.'
  }
  if (
    input.maxResponseBytes !== undefined &&
    (!Number.isFinite(input.maxResponseBytes) ||
      input.maxResponseBytes < 4096 ||
      input.maxResponseBytes > 2 * 1024 * 1024)
  ) {
    return 'Response cap must be between 4 and 2048 KiB.'
  }
  return null
}
