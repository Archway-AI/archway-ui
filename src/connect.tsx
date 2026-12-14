'use client'

import { useEffect, useRef, useState } from 'react'
import {
  AlertTriangle,
  Check,
  Copy,
  ExternalLink,
  Eye,
  EyeOff,
  KeyRound,
  Link2,
  RefreshCw,
  Server,
  ShieldCheck,
} from 'lucide-react'
import { isSafeConnectHttpsUrl, normalizeSafeConnectUrl } from './helpers.js'
import { cn } from './tokens.js'
import { Badge, Button, type BadgeTone } from './ui.js'

export { isSafeConnectHttpsUrl, normalizeSafeConnectUrl }

export type ConnectTrustClass = 'external_oauth' | 'internal_service'
export type ConnectAuthMode = 'oauth21_cimd' | 'oauth21_dcr' | 'oauth21_static' | 'service_hmac'
export type ConnectServerStatus = 'active' | 'disabled' | 'revoked'
export type ConnectConnectionStatus = 'verified' | 'reauth_required' | 'revoked' | 'not_connected'

export interface ConnectConnectorSummary {
  readonly serverId: string
  readonly slug: string
  readonly displayName: string
  readonly endpointUrl: string
  readonly trustClass: ConnectTrustClass
  readonly authMode: ConnectAuthMode
  readonly status: ConnectServerStatus
  readonly allowedReadTools: readonly string[]
  readonly allowedWriteTools: readonly string[]
  readonly connectionStatus?: ConnectConnectionStatus
  readonly connectionSubject?: string | null
  readonly activeGrantCount?: number
  readonly revision?: number
}

export interface ConnectConnectorListProps {
  readonly connectors: readonly ConnectConnectorSummary[]
  readonly title?: string
  readonly emptyMessage?: string
  readonly busyServerId?: string
  readonly onConnect?: (connector: ConnectConnectorSummary) => void
  readonly onRevokeConnection?: (connector: ConnectConnectorSummary) => void
  readonly onToggleStatus?: (
    connector: ConnectConnectorSummary,
    nextStatus: 'active' | 'disabled'
  ) => void
  readonly onManageGrants?: (connector: ConnectConnectorSummary) => void
  readonly onRevokeServer?: (connector: ConnectConnectorSummary) => void
  readonly className?: string
}

const TRUST_LABEL: Record<ConnectTrustClass, string> = {
  external_oauth: 'External OAuth 2.1',
  internal_service: 'Internal Rust rmcp',
}

const AUTH_MODE_LABEL: Record<ConnectAuthMode, string> = {
  oauth21_cimd: 'OAuth 2.1 · CIMD',
  oauth21_dcr: 'OAuth 2.1 · DCR',
  oauth21_static: 'OAuth 2.1 · Static client',
  service_hmac: 'Service HMAC',
}

function resolveConnectorStatusBadge(connector: ConnectConnectorSummary): {
  label: string
  tone: BadgeTone
} {
  if (connector.status === 'revoked') {
    return { label: 'Revoked', tone: 'err' }
  }
  if (connector.status === 'disabled') {
    return { label: 'Disabled', tone: 'neutral' }
  }
  if (connector.trustClass === 'internal_service') {
    if (connector.connectionStatus === 'not_connected') {
      return { label: 'Not connected', tone: 'neutral' }
    }
    if (connector.connectionStatus === 'revoked') {
      return { label: 'Disconnected', tone: 'neutral' }
    }
    if (connector.connectionStatus === 'reauth_required') {
      return { label: 'Re-auth required', tone: 'warn' }
    }
    return { label: 'Active service', tone: 'ok' }
  }
  switch (connector.connectionStatus) {
    case 'verified':
      return { label: 'Connected', tone: 'ok' }
    case 'reauth_required':
      return { label: 'Re-auth required', tone: 'warn' }
    case 'revoked':
      return { label: 'Disconnected', tone: 'neutral' }
    default:
      return { label: 'Not connected', tone: 'neutral' }
  }
}

function summarizeToolBoundary(readCount: number, writeCount: number): string {
  const readPart = `${readCount} read ${readCount === 1 ? 'tool' : 'tools'}`
  if (writeCount === 0) return `${readPart} · Read-only`
  return `${readPart} · ${writeCount} governed ${writeCount === 1 ? 'write' : 'writes'}`
}

/**
 * Displays registered federated MCP servers (external OAuth 2.1 servers and first-party
 * internal Rust `rmcp` services) with explicit read vs `action-ledger`-governed write
 * counts and callback-driven custody controls. Performs zero network requests.
 */
export function ConnectConnectorList({
  connectors,
  title = 'Federated connectors',
  emptyMessage = 'No federated MCP connectors registered yet.',
  busyServerId,
  onConnect,
  onRevokeConnection,
  onToggleStatus,
  onManageGrants,
  onRevokeServer,
  className,
}: ConnectConnectorListProps) {
  return (
    <section
      data-slot="connect-connector-list"
      aria-label={title}
      className={cn('rounded-ds-md border border-ds-line bg-ds-card', className)}
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-ds-line px-5 py-3.5">
        <div className="flex min-w-0 items-center gap-2">
          <Server className="size-4 shrink-0 text-ds-muted" aria-hidden="true" />
          <h2 className="text-[0.9375rem] font-semibold tracking-tight text-ds-foreground">
            {title}
          </h2>
        </div>
        <span className="aui-num text-xs text-ds-muted">
          {connectors.length} {connectors.length === 1 ? 'connector' : 'connectors'}
        </span>
      </div>

      {connectors.length === 0 ? (
        <div
          data-slot="connect-connector-empty"
          className="px-5 py-8 text-center text-[0.84375rem] text-ds-muted"
        >
          {emptyMessage}
        </div>
      ) : (
        <ul className="divide-y divide-ds-line">
          {connectors.map((connector) => {
            const statusMeta = resolveConnectorStatusBadge(connector)
            const isBusy = busyServerId === connector.serverId
            const isRevoked = connector.status === 'revoked'
            const isActive = connector.status === 'active'
            const isExternal = connector.trustClass === 'external_oauth'
            const needsInternalConnect =
              !isExternal &&
              (connector.connectionStatus === 'not_connected' ||
                connector.connectionStatus === 'revoked' ||
                connector.connectionStatus === 'reauth_required')
            const canConnect =
              isActive &&
              !!onConnect &&
              ((isExternal && connector.connectionStatus !== 'verified') || needsInternalConnect)
            const canDisconnect =
              !isRevoked &&
              !!onRevokeConnection &&
              (connector.connectionStatus === 'verified' ||
                connector.connectionStatus === 'reauth_required')
            const grantCount = connector.activeGrantCount ?? 0
            const connectLabel =
              connector.connectionStatus === 'reauth_required' ? 'Reconnect' : 'Connect'
            const trustLabel = TRUST_LABEL[connector.trustClass] ?? connector.trustClass
            const authLabel = AUTH_MODE_LABEL[connector.authMode] ?? connector.authMode

            return (
              <li
                key={connector.serverId}
                data-slot="connect-connector-row"
                data-server-slug={connector.slug}
                data-server-status={connector.status}
                className="flex flex-col gap-3 px-5 py-4 lg:flex-row lg:items-center lg:justify-between"
              >
                <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[0.9375rem] font-semibold tracking-tight text-ds-foreground">
                      {connector.displayName}
                    </span>
                    <code className="aui-mono rounded bg-ds-subtle px-1.5 py-0.5 text-xs text-ds-muted">
                      {connector.slug}
                    </code>
                    <Badge tone={statusMeta.tone}>{statusMeta.label}</Badge>
                    <Badge tone={isExternal ? 'neutral' : 'agent'}>{trustLabel}</Badge>
                  </div>

                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-ds-muted">
                    <span>{authLabel}</span>
                    <span aria-hidden="true">·</span>
                    <span className="aui-num">
                      {summarizeToolBoundary(
                        connector.allowedReadTools.length,
                        connector.allowedWriteTools.length
                      )}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="aui-num">
                      {grantCount} active {grantCount === 1 ? 'bot grant' : 'bot grants'}
                    </span>
                    {connector.connectionSubject ? (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="min-w-0 max-w-full truncate">
                          Account: {connector.connectionSubject}
                        </span>
                      </>
                    ) : null}
                  </div>

                  {connector.endpointUrl ? (
                    <div className="aui-mono truncate text-xs text-ds-dim">
                      {connector.endpointUrl}
                    </div>
                  ) : null}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {canConnect ? (
                    <Button
                      variant="primary"
                      size="sm"
                      disabled={isBusy}
                      aria-label={`${connectLabel} ${connector.displayName}`}
                      onClick={() => onConnect(connector)}
                    >
                      <Link2 className="size-3.5" aria-hidden="true" />
                      {connectLabel}
                    </Button>
                  ) : null}

                  {isActive && onManageGrants ? (
                    <Button
                      variant="secondary"
                      size="sm"
                      disabled={isBusy}
                      aria-label={`Manage bot grants for ${connector.displayName}`}
                      onClick={() => onManageGrants(connector)}
                    >
                      Bot grants
                    </Button>
                  ) : null}

                  {canDisconnect ? (
                    <Button
                      variant="secondary"
                      size="sm"
                      disabled={isBusy}
                      aria-label={`Disconnect ${connector.displayName}`}
                      onClick={() => onRevokeConnection(connector)}
                    >
                      Disconnect
                    </Button>
                  ) : null}

                  {!isRevoked && onToggleStatus ? (
                    <Button
                      variant="ghost"
                      size="sm"
                      disabled={isBusy}
                      aria-label={`${isActive ? 'Disable' : 'Enable'} ${connector.displayName}`}
                      onClick={() => onToggleStatus(connector, isActive ? 'disabled' : 'active')}
                    >
                      {isActive ? 'Disable' : 'Enable'}
                    </Button>
                  ) : null}

                  {!isRevoked && onRevokeServer ? (
                    <Button
                      variant="danger"
                      size="sm"
                      disabled={isBusy}
                      aria-label={`Revoke ${connector.displayName}`}
                      onClick={() => onRevokeServer(connector)}
                    >
                      Revoke
                    </Button>
                  ) : null}
                </div>
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}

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

export interface ConnectPresetPickerProps {
  readonly presets: readonly ConnectCanaryPreset[]
  readonly registeredSlugs?: readonly string[]
  readonly busyPresetId?: string
  readonly title?: string
  readonly description?: string
  readonly onSelectPreset?: (preset: ConnectCanaryPreset) => void
  readonly className?: string
}

function formatBudgetSummary(timeoutMs: number, maxResponseBytes: number): string {
  const seconds = Math.max(1, Math.round(timeoutMs / 1000))
  const kib = Math.max(1, Math.round(maxResponseBytes / 1024))
  return `${seconds}s timeout · ${kib} KiB cap`
}

/**
 * 1-click picker for audited Connect canary connector presets (Notion, Sentry, Figma, Stripe,
 * and first-party Archway Rust `rmcp` services). Explicitly separates read-safe tools from
 * `action-ledger`-governed writes so operators see the blast radius before registering.
 */
export function ConnectPresetPicker({
  presets,
  registeredSlugs = [],
  busyPresetId,
  title = 'Canary connector presets',
  description = 'Pre-audited upstream manifests with explicit read allowlists and action-ledger write gates.',
  onSelectPreset,
  className,
}: ConnectPresetPickerProps) {
  const registeredSet = new Set(registeredSlugs)

  return (
    <section
      data-slot="connect-preset-picker"
      aria-label={title}
      className={cn('flex flex-col gap-4', className)}
    >
      <div className="flex flex-col gap-1">
        <h2 className="text-base font-semibold tracking-tight text-ds-foreground">{title}</h2>
        {description ? <p className="text-[0.84375rem] text-ds-muted">{description}</p> : null}
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        {presets.map((preset) => {
          const isRegistered = registeredSet.has(preset.slug)
          const isBusy = busyPresetId === preset.id
          const isInternal = preset.trustClass === 'internal_service'
          const previewReads = preset.allowedReadTools.slice(0, 3)
          const extraReads = Math.max(0, preset.allowedReadTools.length - previewReads.length)
          const authLabel = AUTH_MODE_LABEL[preset.authMode] ?? preset.authMode
          const ctaLabel = isInternal ? 'Configure service' : 'Register preset'

          return (
            <article
              key={preset.id}
              data-slot="connect-preset-card"
              data-preset-id={preset.id}
              className="flex flex-col gap-3 rounded-ds-md border border-ds-line bg-ds-card p-5"
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="flex min-w-0 flex-col gap-0.5">
                  <h3 className="text-[0.9375rem] font-semibold tracking-tight text-ds-foreground">
                    {preset.displayName}
                  </h3>
                  <code className="aui-mono text-xs text-ds-muted">{preset.slug}</code>
                </div>
                <Badge tone={isInternal ? 'agent' : 'neutral'}>{authLabel}</Badge>
              </div>

              <p className="text-[0.8125rem] leading-relaxed text-ds-muted">{preset.description}</p>

              <div className="flex flex-col gap-1.5 rounded-[9px] border border-ds-line bg-ds-subtle p-3 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-medium text-ds-foreground">Read-safe tools</span>
                  <span className="aui-num font-medium text-ds-success">
                    {preset.allowedReadTools.length}
                  </span>
                </div>
                {previewReads.length > 0 ? (
                  <div className="aui-mono truncate text-ds-muted">
                    {previewReads.join(', ')}
                    {extraReads > 0 ? ` +${extraReads} more` : ''}
                  </div>
                ) : (
                  <div className="text-ds-dim">Operator-defined service catalog</div>
                )}

                <div className="mt-1 flex items-center justify-between gap-2 border-t border-ds-line pt-1.5">
                  <span className="font-medium text-ds-foreground">Governed writes</span>
                  <span
                    className={cn(
                      'aui-num font-medium',
                      preset.allowedWriteTools.length > 0 ? 'text-ds-warning' : 'text-ds-muted'
                    )}
                  >
                    {preset.allowedWriteTools.length > 0
                      ? `${preset.allowedWriteTools.length} via action-ledger`
                      : 'Read-only'}
                  </span>
                </div>
              </div>

              <div className="mt-auto flex flex-wrap items-center justify-between gap-2 border-t border-ds-line pt-3">
                <span className="aui-num text-xs text-ds-dim">
                  {formatBudgetSummary(preset.timeoutMs, preset.maxResponseBytes)}
                </span>
                {isRegistered ? (
                  <Badge tone="ok">Registered</Badge>
                ) : (
                  <Button
                    variant="secondary"
                    size="sm"
                    disabled={isBusy || !onSelectPreset}
                    aria-label={`${ctaLabel} ${preset.displayName}`}
                    onClick={() => onSelectPreset?.(preset)}
                  >
                    {ctaLabel}
                  </Button>
                )}
              </div>
            </article>
          )
        })}
      </div>
    </section>
  )
}

export type ConnectRecoveryCode = 'CONNECT_ACCOUNT_REQUIRED' | 'CONNECT_REAUTH_REQUIRED'

export interface ConnectRecoveryPayload {
  readonly code: ConnectRecoveryCode
  readonly serverSlug: string
  readonly displayName: string
  readonly message?: string
  readonly connectUrl?: string
}

export interface ConnectRecoveryBannerProps {
  readonly recovery: ConnectRecoveryPayload
  /**
   * Optional fallback action rendered as a button when `recovery.connectUrl` is absent
   * or rejected by `normalizeSafeConnectUrl`.
   */
  readonly onConnectClick?: (recovery: ConnectRecoveryPayload) => void
  readonly onRetry?: (recovery: ConnectRecoveryPayload) => void
  readonly className?: string
}

/**
 * Mid-chat incremental connect / step-up recovery banner for `CONNECT_ACCOUNT_REQUIRED`
 * and `CONNECT_REAUTH_REQUIRED` tool responses.
 *
 * Fail-closed invariants:
 * - Recognizes only `CONNECT_ACCOUNT_REQUIRED` and `CONNECT_REAUTH_REQUIRED`; unknown
 *   runtime codes omit external links and render a neutral fallback message.
 * - Validates `recovery.connectUrl` via `normalizeSafeConnectUrl` before rendering any
 *   `<a>` element. Unsafe or missing URLs never render a link (`data-recovery-link="omitted"`).
 */
export function ConnectRecoveryBanner({
  recovery,
  onConnectClick,
  onRetry,
  className,
}: ConnectRecoveryBannerProps) {
  const isAccountRequired = recovery.code === 'CONNECT_ACCOUNT_REQUIRED'
  const isReauth = recovery.code === 'CONNECT_REAUTH_REQUIRED'
  const isKnownCode = isAccountRequired || isReauth
  const safeConnectUrl = isKnownCode ? normalizeSafeConnectUrl(recovery.connectUrl) : undefined
  const normalizedCode = isKnownCode ? recovery.code : 'UNKNOWN'

  const heading = isReauth
    ? 'Re-authorization required'
    : isAccountRequired
      ? 'Connector authorization required'
      : 'Connector attention required'
  const actionLabel = isReauth
    ? `Reconnect ${recovery.displayName}`
    : `Connect ${recovery.displayName}`
  const defaultMessage = isReauth
    ? `${recovery.displayName} (${recovery.serverSlug}) requires re-authorization before this tool can run.`
    : isAccountRequired
      ? `${recovery.displayName} (${recovery.serverSlug}) must be connected before this tool can run.`
      : `${recovery.displayName} (${recovery.serverSlug}) requires attention in your workspace Connect settings.`
  const displayMessage = recovery.message?.trim() || defaultMessage

  return (
    <section
      data-slot="connect-recovery-banner"
      data-recovery-code={normalizedCode}
      data-recovery-link={safeConnectUrl ? 'verified-https' : 'omitted'}
      aria-label={heading}
      className={cn(
        'flex flex-col gap-3 rounded-ds-md border border-ds-line bg-ds-card p-4 sm:flex-row sm:items-center sm:justify-between',
        className
      )}
    >
      <div className="flex min-w-0 items-start gap-3">
        <div
          className={cn(
            'mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-ds-sm border border-ds-line',
            isReauth ? 'bg-ds-warning-soft text-ds-warning' : 'bg-ds-info-soft text-ds-info'
          )}
        >
          {isReauth || !isKnownCode ? (
            <AlertTriangle className="size-4" aria-hidden="true" />
          ) : (
            <ShieldCheck className="size-4" aria-hidden="true" />
          )}
        </div>

        <div role="status" className="flex min-w-0 flex-col gap-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[0.875rem] font-semibold text-ds-foreground">{heading}</span>
            <code className="aui-mono rounded bg-ds-subtle px-1.5 py-0.5 text-xs text-ds-muted">
              {recovery.serverSlug}
            </code>
          </div>
          <p className="text-[0.8125rem] text-ds-muted">{displayMessage}</p>
          {!safeConnectUrl && (!isKnownCode || !onConnectClick) ? (
            <p className="text-xs text-ds-dim">
              Open your workspace Connect settings to authorize {recovery.displayName}.
            </p>
          ) : null}
        </div>
      </div>

      <div className="flex shrink-0 flex-wrap items-center gap-2">
        {safeConnectUrl ? (
          <a
            href={safeConnectUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[1.9375rem] items-center justify-center gap-1.5 rounded-ds-sm border border-transparent bg-ds-accent px-3 py-1 text-[0.8125rem] font-medium text-ds-on-brand transition-opacity hover:opacity-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ds-foreground"
          >
            <span>{actionLabel}</span>
            <span className="sr-only"> (opens in a new tab)</span>
            <ExternalLink className="size-3.5 shrink-0" aria-hidden="true" />
          </a>
        ) : isKnownCode && onConnectClick ? (
          <Button variant="primary" size="sm" onClick={() => onConnectClick(recovery)}>
            {actionLabel}
          </Button>
        ) : null}

        {onRetry ? (
          <Button
            variant="secondary"
            size="sm"
            aria-label={`Retry ${recovery.displayName}`}
            onClick={() => onRetry(recovery)}
          >
            <RefreshCw className="size-3.5" aria-hidden="true" />
            Retry
          </Button>
        ) : null}
      </div>
    </section>
  )
}

export interface ConnectBotKeySystemGrant {
  readonly system: string
  readonly tools?: readonly string[]
}

export interface ConnectBotKeySummary {
  readonly id: string
  readonly name: string
  readonly bot?: string
  readonly profileId?: string
  readonly systems?: readonly ConnectBotKeySystemGrant[]
  readonly createdAt?: string
  readonly expiresAt?: string | null
  readonly lastUsedAt?: string | null
  readonly isActive?: boolean
  readonly revoked?: boolean
}

export interface ConnectBotKeyCardProps {
  readonly botKey: ConnectBotKeySummary
  /**
   * Optional newly issued plaintext key shown strictly once after creation.
   * Fail-closed SSR invariant: starts masked (`revealed = false`) so static server markup
   * never embeds the plaintext secret into HTML. Never logged or written to web storage.
   */
  readonly newlyIssuedPlainKey?: string
  readonly busy?: boolean
  readonly onRenew?: (keyId: string) => void
  readonly onRevoke?: (keyId: string) => void
  readonly onCopyPlainKey?: (plainKey: string) => void | Promise<void>
  readonly onDismissPlainKey?: (keyId: string) => void
  readonly className?: string
}

/**
 * Non-reversible 32-bit FNV-1a fingerprint used solely to reset React child state when
 * a card transitions between newly issued secrets without exposing the raw secret in
 * React fiber keys.
 */
function fingerprintSecretForReset(value: string): string {
  let hash = 0x811c9dc5
  for (let i = 0; i < value.length; i += 1) {
    hash ^= value.charCodeAt(i)
    hash = Math.imul(hash, 0x01000193)
  }
  return `${value.length.toString(16)}_${(hash >>> 0).toString(16)}`
}

type CopyState = 'idle' | 'copied' | 'failed'

function ConnectBotKeyOneTimeSecret({
  keyId,
  keyName,
  plainKey,
  busy,
  onCopyPlainKey,
  onDismissPlainKey,
}: {
  readonly keyId: string
  readonly keyName: string
  readonly plainKey: string
  readonly busy: boolean
  readonly onCopyPlainKey?: (plainKey: string) => void | Promise<void>
  readonly onDismissPlainKey?: (keyId: string) => void
}) {
  const [revealed, setRevealed] = useState(false)
  const [copyState, setCopyState] = useState<CopyState>('idle')
  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const mountedRef = useRef(true)

  useEffect(() => {
    mountedRef.current = true
    return () => {
      mountedRef.current = false
      if (copyTimerRef.current !== null) {
        clearTimeout(copyTimerRef.current)
        copyTimerRef.current = null
      }
    }
  }, [])

  async function handleCopyPlainKey() {
    if (copyTimerRef.current !== null) {
      clearTimeout(copyTimerRef.current)
      copyTimerRef.current = null
    }

    let ok = false
    try {
      if (onCopyPlainKey) {
        await onCopyPlainKey(plainKey)
        ok = true
      } else if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(plainKey)
        ok = true
      }
    } catch {
      ok = false
    }

    if (!mountedRef.current) return
    setCopyState(ok ? 'copied' : 'failed')
    if (ok) {
      copyTimerRef.current = setTimeout(() => {
        if (mountedRef.current) {
          setCopyState('idle')
        }
        copyTimerRef.current = null
      }, 2000)
    }
  }

  return (
    <div
      data-slot="connect-bot-key-one-time-secret"
      data-secret-revealed={revealed ? 'true' : 'false'}
      className="flex flex-col gap-2.5 rounded-[9px] border border-ds-line bg-ds-warning-soft/40 p-3.5"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-semibold text-ds-foreground">
          Save this API key now — it will not be shown again.
        </span>
        {onDismissPlainKey ? (
          <Button
            variant="ghost"
            size="sm"
            disabled={busy}
            aria-label={`Dismiss one-time key for ${keyName}`}
            onClick={() => onDismissPlainKey(keyId)}
          >
            Dismiss
          </Button>
        ) : null}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <code
          data-slot="connect-bot-key-secret-value"
          className="aui-mono w-full min-w-0 break-all rounded-ds-sm border border-ds-line bg-ds-card px-2.5 py-1.5 text-xs text-ds-foreground sm:w-auto sm:flex-1"
        >
          {revealed ? (
            plainKey
          ) : (
            <>
              <span className="sr-only">API key hidden</span>
              <span aria-hidden="true">••••••••••••••••••••••••••••••••</span>
            </>
          )}
        </code>
        <Button
          variant="secondary"
          size="sm"
          aria-pressed={revealed}
          aria-label={revealed ? `Hide API key for ${keyName}` : `Reveal API key for ${keyName}`}
          onClick={() => setRevealed((prev) => !prev)}
        >
          {revealed ? (
            <>
              <EyeOff className="size-3.5" aria-hidden="true" />
              Hide
            </>
          ) : (
            <>
              <Eye className="size-3.5" aria-hidden="true" />
              Reveal
            </>
          )}
        </Button>
        <Button
          variant="ink"
          size="sm"
          aria-label={`Copy API key for ${keyName}`}
          onClick={() => {
            void handleCopyPlainKey()
          }}
        >
          {copyState === 'copied' ? (
            <>
              <Check className="size-3.5" aria-hidden="true" />
              Copied
            </>
          ) : (
            <>
              <Copy className="size-3.5" aria-hidden="true" />
              Copy key
            </>
          )}
        </Button>
      </div>

      <div aria-live="polite" className="min-h-0">
        {copyState === 'copied' ? (
          <span className="sr-only">API key copied to clipboard.</span>
        ) : copyState === 'failed' ? (
          <p className="text-xs font-medium text-ds-danger">
            Copy failed — reveal and copy this key manually before dismissing.
          </p>
        ) : null}
      </div>
    </div>
  )
}

/**
 * Displays metadata and lifecycle controls for a headless Connect bot API key
 * (`/api/admin/keys`). Supports one-time masked reveal and copy immediately after issuance
 * without caching, logging, or server-rendering plaintext secrets.
 */
export function ConnectBotKeyCard({
  botKey,
  newlyIssuedPlainKey,
  busy = false,
  onRenew,
  onRevoke,
  onCopyPlainKey,
  onDismissPlainKey,
  className,
}: ConnectBotKeyCardProps) {
  const isRevoked = botKey.revoked === true || botKey.isActive === false
  const plainKey = typeof newlyIssuedPlainKey === 'string' ? newlyIssuedPlainKey : ''
  const hasOneTimeSecret = plainKey.trim().length > 0 && !isRevoked
  const systems = botKey.systems ?? []

  return (
    <article
      data-slot="connect-bot-key-card"
      data-key-id={botKey.id}
      data-key-status={isRevoked ? 'revoked' : 'active'}
      className={cn(
        'flex flex-col gap-3.5 rounded-ds-md border border-ds-line bg-ds-card p-5',
        className
      )}
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 items-start gap-2.5">
          <div className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-ds-sm border border-ds-line bg-ds-subtle text-ds-muted">
            <KeyRound className="size-4" aria-hidden="true" />
          </div>
          <div className="flex min-w-0 flex-col gap-1">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-[0.9375rem] font-semibold tracking-tight text-ds-foreground">
                {botKey.name}
              </h3>
              <Badge tone={isRevoked ? 'err' : 'ok'}>{isRevoked ? 'Revoked' : 'Active'}</Badge>
              {botKey.bot ? <Badge tone="agent">{botKey.bot}</Badge> : null}
              {botKey.profileId ? <Badge tone="neutral">{botKey.profileId}</Badge> : null}
            </div>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-ds-muted">
              <code className="aui-mono break-all">{botKey.id}</code>
              {botKey.expiresAt ? (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="aui-num">Expires {botKey.expiresAt}</span>
                </>
              ) : null}
              {botKey.lastUsedAt ? (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="aui-num">Last used {botKey.lastUsedAt}</span>
                </>
              ) : null}
            </div>
          </div>
        </div>

        {!isRevoked && (onRenew || onRevoke) ? (
          <div className="flex flex-wrap items-center gap-2">
            {onRenew ? (
              <Button
                variant="secondary"
                size="sm"
                disabled={busy}
                aria-label={`Renew ${botKey.name}`}
                onClick={() => onRenew(botKey.id)}
              >
                Renew
              </Button>
            ) : null}
            {onRevoke ? (
              <Button
                variant="danger"
                size="sm"
                disabled={busy}
                aria-label={`Revoke ${botKey.name}`}
                onClick={() => onRevoke(botKey.id)}
              >
                Revoke
              </Button>
            ) : null}
          </div>
        ) : null}
      </div>

      {systems.length > 0 ? (
        <div className="flex flex-wrap items-center gap-1.5">
          {systems.map((grant) => (
            <span
              key={grant.system}
              data-slot="connect-bot-key-system"
              className="inline-flex items-center gap-1.5 rounded-full border border-ds-line bg-ds-subtle px-2.5 py-0.5 text-xs text-ds-foreground"
            >
              <code className="aui-mono font-medium">{grant.system}</code>
              <span className="aui-num text-ds-muted">
                {grant.tools && grant.tools.length > 0
                  ? `${grant.tools.length} ${grant.tools.length === 1 ? 'tool' : 'tools'}`
                  : 'All tools'}
              </span>
            </span>
          ))}
        </div>
      ) : null}

      {hasOneTimeSecret ? (
        <ConnectBotKeyOneTimeSecret
          key={`${botKey.id}:${fingerprintSecretForReset(plainKey)}`}
          keyId={botKey.id}
          keyName={botKey.name}
          plainKey={plainKey}
          busy={busy}
          onCopyPlainKey={onCopyPlainKey}
          onDismissPlainKey={onDismissPlainKey}
        />
      ) : null}
    </article>
  )
}
