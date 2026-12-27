'use client'

import { PageLink } from './page-link.js'

import type { ArchwayShellLink } from './shell.js'
import type { ReactNode } from 'react'
import { AlertTriangle, Check, EyeOff, Lock } from 'lucide-react'
import { cn } from './tokens.js'
import { Badge, Button, CardHeader, CardTitle, CardContent, type BadgeTone } from './ui.js'

export type EvidenceRenderMode = 'inline' | 'blur_with_details_link' | 'omit_link_only'

export interface EvidenceThumbProps {
  readonly LinkComponent?: ArchwayShellLink
  readonly src?: string
  readonly alt: string
  readonly mode: EvidenceRenderMode
  readonly badge?: string
  readonly detailsHref?: string
  readonly className?: string
}

/**
 * Enforces fail-closed inline evidence disclosure rules on UI surfaces:
 * - `inline`: renders EXIF-stripped, PII-screened media cleanly.
 * - `blur_with_details_link`: blurs sensitive visual PII and routes verification to `View details`.
 * - `omit_link_only`: never renders an <img> element at all (zero PII/media leak).
 */
export function EvidenceThumb({
  LinkComponent,
  src,
  alt,
  mode,
  badge,
  detailsHref = '#details',
  className,
}: EvidenceThumbProps) {
  if (mode === 'omit_link_only' || !src) {
    return (
      <PageLink
        LinkComponent={LinkComponent}
        href={detailsHref}
        data-evidence-mode="omit_link_only"
        className={cn(
          'flex items-center justify-center gap-2 rounded-[10px] border border-ds-line bg-ds-subtle p-4 text-xs font-medium text-ds-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ds-foreground',
          className
        )}
      >
        <Lock className="size-3.5" aria-hidden="true" />
        <span>Evidence hidden on this surface. View details →</span>
      </PageLink>
    )
  }

  const blurred = mode === 'blur_with_details_link'
  return (
    <div
      data-evidence-mode={mode}
      className={cn(
        'relative overflow-hidden rounded-[10px] border border-ds-line bg-ds-subtle has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-ds-foreground',
        blurred && 'aui-evidence-blur',
        className
      )}
    >
      <img src={src} alt={alt} className="block size-full object-cover" />
      {blurred ? (
        <PageLink
          LinkComponent={LinkComponent}
          href={detailsHref}
          className="absolute inset-0 flex flex-col items-center justify-center gap-1 bg-ds-foreground/75 p-2 text-center text-xs font-medium text-ds-card focus-visible:outline-none"
        >
          <EyeOff className="size-4" aria-hidden="true" />
          <span>Sensitive detail blurred. View details →</span>
        </PageLink>
      ) : badge ? (
        <span className="absolute right-2 bottom-2 rounded-full bg-ds-foreground/75 px-2 py-0.5 text-[0.6875rem] font-medium text-ds-card">
          {badge}
        </span>
      ) : null}
    </div>
  )
}

export interface DecisionCardProps {
  readonly LinkComponent?: ArchwayShellLink
  readonly eyebrow?: string
  readonly urgencyLabel?: string
  readonly highRisk?: boolean
  readonly headline: string
  readonly artifact?: ReactNode
  readonly trustLine: string
  readonly primaryLabel: string
  readonly onPrimary?: () => void
  readonly secondaryLabel?: string
  readonly onSecondary?: () => void
  readonly declineLabel?: string
  readonly onDecline?: () => void
  readonly detailsHref?: string
  readonly className?: string
}

/**
 * Radical minimalist 4-element Decision Card (Archway New v3 · Decision cards v2):
 * 1. Eyebrow + consequence headline
 * 2. Deciding visual/text artifact inline
 * 3. One quiet trust line
 * 4. Verb action buttons + quiet `View details →` escape hatch
 *
 * Telemetry IDs, hashes, timelines, and routine PASS chips never live on this card —
 * place them strictly inside `<ReceiptAuditSection />` behind `View details`.
 */
export function DecisionCard({
  LinkComponent,
  eyebrow,
  urgencyLabel,
  highRisk = false,
  headline,
  artifact,
  trustLine,
  primaryLabel,
  onPrimary,
  secondaryLabel,
  onSecondary,
  declineLabel,
  onDecline,
  detailsHref = '#details',
  className,
}: DecisionCardProps) {
  return (
    <article data-slot="decision-card" className={cn('aui-decision-card', className)}>
      <div className="flex flex-col gap-2">
        {eyebrow || urgencyLabel ? (
          <div className="flex items-center gap-2 text-[0.8125rem] leading-[1.125rem] text-ds-muted">
            {eyebrow ? <span>{eyebrow}</span> : null}
            <span className="flex-1" />
            {urgencyLabel ? (
              <span className="inline-flex items-center gap-1.5">
                <span
                  className={cn(
                    'size-1.5 shrink-0 rounded-full',
                    highRisk ? 'bg-ds-danger-dot' : 'bg-ds-warning-dot'
                  )}
                  aria-hidden="true"
                />
                {urgencyLabel}
              </span>
            ) : null}
          </div>
        ) : null}
        <h2 className="text-2xl leading-tight font-semibold tracking-tight text-ds-foreground">
          {headline}
        </h2>
      </div>

      {artifact ? <div data-slot="decision-artifact">{artifact}</div> : null}

      <div className="flex items-center gap-2 text-[0.8125rem] leading-[1.125rem] text-ds-muted">
        <Check className="size-3.5 shrink-0 text-ds-success" aria-hidden="true" />
        <span>{trustLine}</span>
      </div>

      <div className="flex items-center gap-2.5 border-t border-ds-line pt-3">
        <Button variant="primary" onClick={onPrimary}>
          {primaryLabel}
        </Button>
        {secondaryLabel ? (
          <Button variant="secondary" onClick={onSecondary}>
            {secondaryLabel}
          </Button>
        ) : null}
        {declineLabel ? (
          <Button variant="ghost" onClick={onDecline}>
            {declineLabel}
          </Button>
        ) : null}
        <span className="flex-1" />
        <PageLink
          LinkComponent={LinkComponent}
          href={detailsHref}
          className="text-[0.8125rem] leading-[1.125rem] font-medium whitespace-nowrap text-ds-muted hover:text-ds-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ds-foreground"
        >
          View details →
        </PageLink>
      </div>
    </article>
  )
}

export interface DomainBatchCardData {
  readonly id: string
  readonly name: string
  readonly cognitiveMode: string
  readonly count: number
  readonly ownerChannel: string
  readonly href: string
  readonly shortcutKey?: string
  readonly featured?: boolean
  readonly preview: ReactNode
}

export function DomainBatchGrid({
  LinkComponent,
  batches,
  className,
}: {
  readonly LinkComponent?: ArchwayShellLink
  readonly batches: readonly DomainBatchCardData[]
  readonly className?: string
}) {
  return (
    <section
      data-slot="domain-batch-grid"
      className={cn('grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3', className)}
    >
      {batches.map((batch) => (
        <article
          key={batch.id}
          className={cn(
            'flex flex-col gap-3.5 rounded-ds-md border bg-ds-card p-5',
            batch.featured ? 'border-ds-accent/30' : 'border-ds-line'
          )}
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <h3 className="text-sm leading-5 font-medium text-ds-foreground">{batch.name}</h3>
              <p className="text-[0.8125rem] leading-[1.125rem] text-ds-muted">
                {batch.cognitiveMode}
              </p>
            </div>
            <span
              className={cn(
                'aui-num text-2xl leading-[1.875rem] font-semibold tracking-tight',
                batch.featured ? 'text-ds-accent' : 'text-ds-foreground'
              )}
            >
              {batch.count}
            </span>
          </div>
          <div className="flex min-h-[76px] flex-col justify-center rounded-[9px] bg-ds-subtle p-3">
            {batch.preview}
          </div>
          <div className="mt-auto flex items-center justify-between gap-2 border-t border-ds-line pt-3 text-[0.8125rem] leading-[1.125rem]">
            <span className="truncate text-ds-muted">{batch.ownerChannel}</span>
            <PageLink
              LinkComponent={LinkComponent}
              href={batch.href}
              className={cn(
                'inline-flex items-center gap-1.5 font-medium whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ds-foreground',
                batch.featured ? 'font-semibold text-ds-accent' : 'text-ds-foreground'
              )}
            >
              <span>Open batch →</span>
              {batch.shortcutKey ? (
                <kbd className="aui-mono inline-flex h-[1.1875rem] min-w-[1.1875rem] items-center justify-center rounded border border-ds-line-strong bg-ds-subtle px-1 text-[0.65625rem] text-ds-muted">
                  {batch.shortcutKey}
                </kbd>
              ) : null}
            </PageLink>
          </div>
        </article>
      ))}
    </section>
  )
}

export interface MicroBatchTile {
  readonly id: string
  readonly title: string
  readonly amountLabel: string
  readonly subtitle: string
  readonly photoSrc?: string
  readonly photoAlt: string
  readonly evidenceMode: EvidenceRenderMode
  readonly included: boolean
  readonly urgentLabel?: string
}

export function MicroBatchStrip({
  tiles,
  onToggleTile,
  className,
}: {
  readonly tiles: readonly MicroBatchTile[]
  readonly onToggleTile?: (id: string) => void
  readonly className?: string
}) {
  return (
    <div
      data-slot="micro-batch-strip"
      className={cn('grid grid-cols-2 gap-3.5 md:grid-cols-4', className)}
    >
      {tiles.map((tile) => (
        <button
          key={tile.id}
          type="button"
          aria-pressed={tile.included}
          onClick={() => onToggleTile?.(tile.id)}
          className={cn(
            'flex flex-col gap-2 rounded-ds-md border p-2.5 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ds-foreground',
            tile.included ? 'border-ds-foreground bg-ds-selected' : 'border-ds-line bg-ds-card'
          )}
        >
          <EvidenceThumb
            src={tile.photoSrc}
            alt={tile.photoAlt}
            mode={tile.evidenceMode}
            badge={tile.urgentLabel}
            className="h-36 w-full"
          />
          <div className="flex items-baseline justify-between gap-2 px-0.5">
            <span className="text-sm leading-5 font-medium text-ds-foreground">{tile.title}</span>
            <span className="aui-num text-[0.84375rem] font-semibold text-ds-foreground">
              {tile.amountLabel}
            </span>
          </div>
          <span className="px-0.5 text-[0.8125rem] leading-[1.125rem] text-ds-muted">
            {tile.subtitle}
          </span>
        </button>
      ))}
    </div>
  )
}

export interface ExecutiveAwarenessRow {
  readonly id: string
  readonly timeLabel: string
  readonly actorLabel: string
  readonly summary: string
  readonly inspectHref: string
}

/**
 * Read-only Executive Awareness list: inspection links only, never approval buttons.
 */
export function ExecutiveAwarenessList({
  LinkComponent,
  title = 'Notable manager decisions',
  linkLabel = 'Inspect →',
  rows,
  className,
}: {
  readonly LinkComponent?: ArchwayShellLink
  readonly title?: string
  readonly linkLabel?: string
  readonly rows: readonly ExecutiveAwarenessRow[]
  readonly className?: string
}) {
  return (
    <section
      data-slot="executive-awareness-list"
      data-read-only="true"
      className={cn('rounded-ds-md border border-ds-line bg-ds-card', className)}
    >
      <CardHeader>
        <CardTitle>{title}</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col divide-y divide-ds-line px-4 py-2">
        {rows.map((row) => (
          <div key={row.id} className="flex items-start gap-3.5 py-3 first:pt-1 last:pb-1">
            <span className="aui-num w-16 shrink-0 pt-0.5 text-xs text-ds-dim">
              {row.timeLabel}
            </span>
            <div className="flex min-w-0 flex-1 flex-col gap-0.5">
              <span className="text-sm leading-5 font-medium text-ds-foreground">
                {row.actorLabel}
              </span>
              <span className="text-sm leading-5 text-ds-foreground">{row.summary}</span>
            </div>
            <PageLink
              LinkComponent={LinkComponent}
              href={row.inspectHref}
              className="text-[0.8125rem] leading-[1.125rem] font-medium whitespace-nowrap text-ds-muted hover:text-ds-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ds-foreground"
            >
              {linkLabel}
            </PageLink>
          </div>
        ))}
      </CardContent>
    </section>
  )
}

export interface ReceiptAuditMetadata {
  readonly requestId: string
  readonly revision: number
  readonly previewDigest: string
  readonly policyBundle: string
  readonly receiptId?: string
  readonly idempotencyKey?: string
}

/**
 * Dedicated `View details` cryptographic audit block. Keeps ledger hashes cleanly off
 * 3-second approval cards while keeping every receipt verifiable 1 click away.
 */
export function ReceiptAuditSection({
  audit,
  title = 'Audit and cryptographic proof',
  className,
}: {
  readonly audit: ReceiptAuditMetadata
  readonly title?: string
  readonly className?: string
}) {
  // The third item picks the face: monospace for IDs and digests, tabular figures for numbers.
  const entries: readonly (readonly [string, string, 'aui-mono' | 'aui-num'])[] = [
    ['Request ID', audit.requestId, 'aui-mono'],
    ['Revision', `${audit.revision} (frozen)`, 'aui-num'],
    ['Preview digest', audit.previewDigest, 'aui-mono'],
    ['Policy bundle', audit.policyBundle, 'aui-mono'],
    ...(audit.receiptId ? ([['Receipt ID', audit.receiptId, 'aui-mono']] as const) : []),
    ...(audit.idempotencyKey
      ? ([['Idempotency key', audit.idempotencyKey, 'aui-mono']] as const)
      : []),
  ]
  return (
    <section
      data-slot="receipt-audit-section"
      className={cn('rounded-ds-md border border-ds-line bg-ds-card p-4', className)}
    >
      <div className="pb-3 text-xs font-medium text-ds-muted">{title}</div>
      <dl className="flex flex-col text-[0.8125rem] leading-[1.125rem]">
        {entries.map(([k, v, face]) => (
          <div key={k} className="flex items-baseline justify-between gap-4 py-1.5">
            <dt className="shrink-0 text-ds-muted">{k}</dt>
            <dd className={cn(face, 'truncate text-right text-sm leading-5 text-ds-foreground')}>
              {v}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  )
}

export type DeclineReasonCode =
  | 'missing_business_rule'
  | 'wrong_judgment'
  | 'wrong_tone_or_creative'
  | 'bad_or_stale_data'
  | 'timing_only'

export const DECLINE_REASON_OPTIONS: readonly {
  readonly code: DeclineReasonCode
  readonly label: string
  readonly learningHint: string
}[] = [
  {
    code: 'missing_business_rule',
    label: 'Missing business rule',
    learningHint: 'Brain drafts a new Knowledge Vault rule for approval',
  },
  {
    code: 'wrong_judgment',
    label: 'Wrong judgment / selection',
    learningHint: 'Pinned as an eval regression case',
  },
  {
    code: 'wrong_tone_or_creative',
    label: 'Wrong tone or creative',
    learningHint: 'Feeds Brand Voice playbook & examples',
  },
  {
    code: 'bad_or_stale_data',
    label: 'Stale or bad data',
    learningHint: 'Flags connector / metric freshness check',
  },
  {
    code: 'timing_only',
    label: 'Not right now (timing)',
    learningHint: 'Does not penalize agent or policy',
  },
]

export interface DeclineReasonPickerProps {
  readonly labels?: Partial<
    Record<
      'section' | 'title' | 'hint' | 'group' | 'placeholder' | 'note' | 'cancel' | 'submit',
      string
    >
  >
  readonly options?: typeof DECLINE_REASON_OPTIONS
  readonly submitVariant?: 'primary' | 'danger'
  readonly selected?: DeclineReasonCode
  readonly onSelect?: (code: DeclineReasonCode) => void
  readonly noteValue?: string
  readonly onNoteChange?: (value: string) => void
  readonly onSubmit?: () => void
  readonly onCancel?: () => void
  readonly className?: string
}

/**
 * Calm 1.5-second inline feedback popover shown when a human declines or requests changes.
 * Captures exact root cause so Knowledge Vault / Brain improves safely without survey fatigue.
 */
export function DeclineReasonPicker({
  labels = {},
  options = DECLINE_REASON_OPTIONS,
  submitVariant = 'primary',
  selected,
  onSelect,
  noteValue = '',
  onNoteChange,
  onSubmit,
  onCancel,
  className,
}: DeclineReasonPickerProps) {
  const activeMeta = options.find((o) => o.code === selected)
  return (
    <section
      data-slot="decline-reason-picker"
      aria-label={labels.section ?? 'Why decline or request changes'}
      className={cn(
        'flex flex-col gap-3 rounded-ds-md border border-ds-line bg-ds-card p-4',
        className
      )}
    >
      <div className="flex items-baseline justify-between gap-2">
        <span className="text-[0.8125rem] leading-[1.125rem] font-medium text-ds-foreground">
          {labels.title ?? 'Why decline?'}{' '}
          <span className="font-normal text-ds-muted">{labels.hint ?? '(teaches the agent)'}</span>
        </span>
        {activeMeta ? (
          <span className="text-[0.8125rem] leading-[1.125rem] text-ds-muted">
            {activeMeta.learningHint}
          </span>
        ) : null}
      </div>
      <div
        className="flex flex-wrap gap-1.5"
        role="radiogroup"
        aria-label={labels.group ?? 'Feedback reason'}
      >
        {options.map((opt) => {
          const isSelected = opt.code === selected
          return (
            <button
              key={opt.code}
              type="button"
              role="radio"
              aria-checked={isSelected}
              onClick={() => onSelect?.(opt.code)}
              className={cn(
                'min-h-7 rounded-full border px-3 py-1 text-[0.8125rem] leading-[1.125rem] font-normal aria-checked:font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ds-foreground',
                isSelected
                  ? 'border-ds-accent bg-ds-selected text-ds-accent'
                  : 'border-ds-line bg-ds-subtle text-ds-muted hover:text-ds-foreground'
              )}
            >
              {opt.label}
            </button>
          )
        })}
      </div>
      <input
        type="text"
        value={noteValue}
        onChange={(e) => onNoteChange?.(e.target.value)}
        placeholder={
          labels.placeholder ?? 'Optional: what would have been the better action or rule?'
        }
        aria-label={labels.note ?? 'Preferred outcome or missing rule'}
        className="h-9 w-full rounded-ds-sm border border-ds-line-strong bg-ds-card px-3 text-sm font-normal text-ds-foreground placeholder:text-ds-dim focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ds-foreground"
      />
      <div className="flex items-center justify-end gap-2">
        {onCancel ? (
          <Button variant="ghost" size="sm" onClick={onCancel}>
            {labels.cancel ?? 'Cancel'}
          </Button>
        ) : null}
        <Button variant={submitVariant} size="sm" onClick={onSubmit}>
          {labels.submit ?? 'Save & teach Brain'}
        </Button>
      </div>
    </section>
  )
}

export type AutonomyRung = 'shadow' | 'human_approved' | 'policy_autonomous_capped' | 'auto_demoted'

export function AutonomyLadderBadge({
  rung,
  acceptanceRatePct,
  className,
}: {
  readonly rung: AutonomyRung
  readonly acceptanceRatePct?: number
  readonly className?: string
}) {
  const labels: Record<AutonomyRung, { text: string; tone: BadgeTone }> = {
    shadow: { text: 'Shadow mode', tone: 'idle' },
    human_approved: { text: 'Human-approved', tone: 'ok' },
    policy_autonomous_capped: { text: 'Autonomous (capped)', tone: 'ok' },
    auto_demoted: { text: 'Auto-demoted (review)', tone: 'warn' },
  }
  const meta = labels[rung]
  return (
    <Badge
      data-slot="autonomy-ladder-badge"
      data-rung={rung}
      tone={meta.tone}
      className={cn('aui-num', className)}
    >
      <span>
        {meta.text}
        {typeof acceptanceRatePct === 'number' ? ',' : null}
      </span>{' '}
      {typeof acceptanceRatePct === 'number' ? <span>{acceptanceRatePct}% clean</span> : null}
    </Badge>
  )
}

export type ImpactTone = 'neutral' | 'positive' | 'warning' | 'danger'

export interface ImpactPreviewMetric {
  readonly label: string
  readonly value: string
  readonly delta?: string
  readonly tone?: ImpactTone
}

export interface ImpactPreviewProps {
  readonly scopeLabel?: string
  readonly metrics: readonly ImpactPreviewMetric[]
  readonly exceptionsCount?: number
  readonly exceptionsLabel?: string
  readonly notice?: string
  readonly className?: string
}

const IMPACT_TONE_CLASS: Record<ImpactTone, string> = {
  neutral: 'text-ds-foreground',
  positive: 'text-ds-success',
  warning: 'text-ds-warning',
  danger: 'text-ds-danger',
}

/**
 * Deterministic pre-approval operational impact summary designed to slot directly
 * into `<DecisionCard artifact={<ImpactPreview ... />} />` (e.g., Commerce financial
 * replays, Subscriptions Digital Twin simulations, Campaign sends, or CX replacements).
 *
 * Stays quiet on routine zero-exception checks: the exception callout renders only when
 * `exceptionsCount > 0`. Never include raw PII, commit hashes, or internal trace IDs.
 */
export function ImpactPreview({
  scopeLabel,
  metrics,
  exceptionsCount,
  exceptionsLabel,
  notice,
  className,
}: ImpactPreviewProps) {
  const hasExceptions = typeof exceptionsCount === 'number' && exceptionsCount > 0
  return (
    <section
      data-slot="impact-preview"
      aria-label={scopeLabel ?? 'Operational impact preview'}
      className={cn(
        'flex flex-col gap-3 rounded-[10px] border border-ds-line bg-ds-subtle p-3.5',
        className
      )}
    >
      {scopeLabel ? <div className="text-xs font-medium text-ds-muted">{scopeLabel}</div> : null}
      <dl className="grid grid-cols-1 gap-x-4 gap-y-2 sm:grid-cols-2">
        {metrics.map((metric) => {
          const tone = metric.tone ?? 'neutral'
          return (
            <div key={metric.label} className="flex flex-col gap-0.5">
              <dt className="text-[0.8125rem] leading-[1.125rem] text-ds-muted">{metric.label}</dt>
              <dd className="aui-num flex items-baseline gap-1.5 text-[0.9375rem] font-semibold tracking-tight text-ds-foreground">
                <span className={IMPACT_TONE_CLASS[tone]}>{metric.value}</span>
                {metric.delta ? (
                  <span
                    className={cn(
                      'text-[0.75rem] font-medium',
                      tone === 'neutral' ? 'text-ds-muted' : IMPACT_TONE_CLASS[tone]
                    )}
                  >
                    {metric.delta}
                  </span>
                ) : null}
              </dd>
            </div>
          )
        })}
      </dl>
      {hasExceptions ? (
        <div
          data-slot="impact-preview-exceptions"
          className="aui-num flex items-center gap-1.5 border-t border-ds-line pt-2.5 text-[0.78125rem] font-medium text-ds-warning"
        >
          <AlertTriangle className="size-3.5 shrink-0" aria-hidden="true" />
          <span>
            {exceptionsLabel ??
              `${exceptionsCount} unresolved ${exceptionsCount === 1 ? 'exception' : 'exceptions'}`}
          </span>
        </div>
      ) : null}
      {notice ? (
        <p className="border-t border-ds-line pt-2 text-[0.75rem] text-ds-muted">{notice}</p>
      ) : null}
    </section>
  )
}
