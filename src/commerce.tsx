'use client'

import { PageLink } from './page-link.js'

import type { ArchwayShellLink } from './shell.js'
import type { ComponentProps, ReactNode } from 'react'
import { Minus, Plus, Star } from 'lucide-react'
import { clampQuantity, formatRatingAriaLabel, isSafeNavigationHref } from './helpers.js'
import { cn } from './tokens.js'
import { Badge, Button, type BadgeTone } from './ui.js'

export { clampQuantity, formatRatingAriaLabel, isSafeNavigationHref } from './helpers.js'

export interface RatingStarsProps extends ComponentProps<'div'> {
  readonly rating: number
  readonly max?: number
  readonly count?: number
  readonly size?: 'sm' | 'md'
  readonly showCount?: boolean
}

export function RatingStars({
  rating,
  max = 5,
  count,
  size = 'sm',
  showCount = true,
  className,
  ...props
}: RatingStarsProps) {
  const safeMax = Number.isFinite(max) && max > 0 ? Math.trunc(max) : 5
  const clamped = Number.isFinite(rating) ? Math.min(safeMax, Math.max(0, rating)) : 0
  const displayRating = Number.isInteger(clamped)
    ? String(clamped)
    : Number(clamped.toFixed(1)).toString()
  const iconSizeClass = size === 'md' ? 'size-4' : 'size-3.5'

  return (
    <div
      data-slot="rating-stars"
      role="img"
      aria-label={formatRatingAriaLabel(clamped, safeMax, count)}
      className={cn('inline-flex shrink-0 items-center gap-1.5', className)}
      {...props}
    >
      <span aria-hidden="true" className="inline-flex items-center gap-0.5">
        {Array.from({ length: safeMax }, (_, index) => {
          const filled = clamped >= index + 0.5
          return (
            <Star
              key={index}
              className={cn(
                iconSizeClass,
                filled ? 'fill-ds-accent text-ds-accent' : 'fill-transparent text-ds-line-strong'
              )}
              strokeWidth={1.75}
            />
          )
        })}
      </span>
      {showCount ? (
        <span className="aui-num text-xs text-ds-muted">
          {displayRating}
          {typeof count === 'number' && Number.isFinite(count) ? ` (${Math.trunc(count)})` : ''}
        </span>
      ) : null}
    </div>
  )
}

export interface QuantityStepperProps extends Omit<ComponentProps<'div'>, 'onChange'> {
  readonly quantity: number
  readonly min?: number
  readonly max?: number
  readonly onChange?: (nextQuantity: number) => void
  readonly disabled?: boolean
  readonly compact?: boolean
  readonly itemLabel?: string
}

export function QuantityStepper({
  quantity,
  min = 1,
  max = 99,
  onChange,
  disabled = false,
  compact = false,
  itemLabel,
  className,
  ...props
}: QuantityStepperProps) {
  const safeValue = clampQuantity(quantity, min, max)
  const prevValue = clampQuantity(safeValue - 1, min, max)
  const nextValue = clampQuantity(safeValue + 1, min, max)
  const atMin = disabled || prevValue === safeValue
  const atMax = disabled || nextValue === safeValue
  const cellClass = compact ? 'h-7 w-7' : 'h-[2.125rem] w-[2.125rem]'
  const suffix = itemLabel ? ` for ${itemLabel}` : ''

  return (
    <div
      data-slot="quantity-stepper"
      className={cn(
        'inline-flex shrink-0 items-center rounded-ds-sm border border-ds-line-strong bg-ds-card text-ds-foreground',
        disabled && 'opacity-50',
        className
      )}
      {...props}
    >
      <button
        type="button"
        disabled={atMin}
        aria-label={`Decrease quantity${suffix}`}
        onClick={() => onChange?.(prevValue)}
        className={cn(
          'inline-flex items-center justify-center rounded-l-ds-sm text-ds-muted transition-colors hover:bg-ds-hover hover:text-ds-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ds-foreground disabled:pointer-events-none disabled:opacity-40',
          cellClass
        )}
      >
        <Minus className="size-3.5" />
      </button>
      <span
        aria-live="polite"
        className={cn(
          'aui-num inline-flex items-center justify-center border-x border-ds-line px-1.5 text-[0.8125rem] font-medium',
          compact ? 'h-7 min-w-7' : 'h-[2.125rem] min-w-[2.125rem]'
        )}
      >
        {safeValue}
      </span>
      <button
        type="button"
        disabled={atMax}
        aria-label={`Increase quantity${suffix}`}
        onClick={() => onChange?.(nextValue)}
        className={cn(
          'inline-flex items-center justify-center rounded-r-ds-sm text-ds-foreground transition-colors hover:bg-ds-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ds-foreground disabled:pointer-events-none disabled:opacity-40',
          cellClass
        )}
      >
        <Plus className="size-3.5" />
      </button>
    </div>
  )
}

export interface ProductCardProps extends Omit<ComponentProps<'article'>, 'title'> {
  readonly LinkComponent?: ArchwayShellLink
  readonly title: string
  readonly subtitle?: string
  readonly price: string
  readonly compareAt?: string
  readonly href?: string
  readonly rating?: number
  readonly reviewCount?: number
  readonly badgeLabel?: string
  readonly badgeTone?: BadgeTone
  readonly media?: ReactNode
  readonly soldOut?: boolean
  readonly showQuickAdd?: boolean
  readonly quickAddLabel?: string
  readonly onQuickAdd?: () => void
}

export function ProductCard({
  LinkComponent,
  title,
  subtitle,
  price,
  compareAt,
  href,
  rating,
  reviewCount,
  badgeLabel,
  badgeTone = 'accent',
  media,
  soldOut = false,
  showQuickAdd = true,
  quickAddLabel = '+ Quick add',
  onQuickAdd,
  className,
  ...props
}: ProductCardProps) {
  const safeHref = href && isSafeNavigationHref(href) ? href : undefined
  const titleNode = safeHref ? (
    <PageLink
      LinkComponent={LinkComponent}
      href={safeHref}
      className="text-sm leading-5 font-medium text-ds-foreground no-underline hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ds-foreground"
    >
      {title}
    </PageLink>
  ) : (
    <div className="text-sm leading-5 font-medium text-ds-foreground">{title}</div>
  )

  return (
    <article
      data-slot="product-card"
      className={cn(
        'flex flex-col overflow-hidden rounded-ds-md border border-ds-line bg-ds-card text-ds-foreground',
        className
      )}
      {...props}
    >
      <div className="relative flex aspect-[4/3] flex-col justify-between border-b border-ds-line-soft bg-ds-subtle p-3.5">
        <div className="z-10 flex items-center justify-between">
          {badgeLabel ? <Badge tone={badgeTone}>{badgeLabel}</Badge> : <span />}
        </div>
        {media ? (
          <div className="flex flex-1 items-center justify-center overflow-hidden">{media}</div>
        ) : null}
      </div>
      <div className="flex flex-1 flex-col gap-2.5 p-4">
        <div className="flex flex-col gap-0.5">
          {titleNode}
          {subtitle ? (
            <div className="text-[0.8125rem] leading-[1.125rem] text-ds-muted">{subtitle}</div>
          ) : null}
        </div>
        {typeof rating === 'number' ? (
          <RatingStars rating={rating} count={reviewCount} size="sm" />
        ) : null}
        <div className="mt-auto flex items-center justify-between gap-2 pt-1">
          <div className="flex items-baseline gap-1.5">
            <span className="aui-num text-[0.9375rem] font-semibold text-ds-foreground">
              {price}
            </span>
            {compareAt ? (
              <span className="aui-num text-[0.78125rem] text-ds-dim line-through">
                {compareAt}
              </span>
            ) : null}
          </div>
          {showQuickAdd ? (
            <Button variant="secondary" size="sm" disabled={soldOut} onClick={onQuickAdd}>
              {soldOut ? 'Sold out' : quickAddLabel}
            </Button>
          ) : null}
        </div>
      </div>
    </article>
  )
}

export interface CartLineItemProps extends Omit<ComponentProps<'div'>, 'title'> {
  readonly title: string
  readonly variant?: string
  readonly price: string
  readonly unitNote?: string
  readonly quantity: number
  readonly minQuantity?: number
  readonly maxQuantity?: number
  readonly onQuantityChange?: (nextQuantity: number) => void
  readonly onRemove?: () => void
  readonly removeLabel?: string
  readonly media?: ReactNode
  readonly compact?: boolean
}

export function CartLineItem({
  title,
  variant,
  price,
  unitNote,
  quantity,
  minQuantity = 1,
  maxQuantity = 99,
  onQuantityChange,
  onRemove,
  removeLabel = 'Remove',
  media,
  compact = false,
  className,
  ...props
}: CartLineItemProps) {
  return (
    <div
      data-slot="cart-line-item"
      className={cn(
        'flex w-full items-start gap-3.5 border-b border-ds-line-soft',
        compact ? 'py-3' : 'py-4',
        className
      )}
      {...props}
    >
      <div
        className={cn(
          'flex shrink-0 items-center justify-center overflow-hidden rounded-ds-sm border border-ds-line bg-ds-subtle',
          compact ? 'size-[3.75rem]' : 'size-[4.5rem]'
        )}
      >
        {media}
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-2">
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 flex-col gap-0.5">
            <div className="truncate text-sm leading-5 font-medium text-ds-foreground">{title}</div>
            {variant ? (
              <div className="text-[0.8125rem] leading-[1.125rem] text-ds-muted">{variant}</div>
            ) : null}
          </div>
          <div className="flex shrink-0 flex-col items-end gap-0.5">
            <span className="aui-num text-sm font-semibold text-ds-foreground">{price}</span>
            {unitNote ? (
              <span className="aui-num text-[0.8125rem] leading-[1.125rem] text-ds-dim">
                {unitNote}
              </span>
            ) : null}
          </div>
        </div>
        <div className="flex items-center justify-between gap-2">
          <QuantityStepper
            quantity={quantity}
            min={minQuantity}
            max={maxQuantity}
            onChange={onQuantityChange}
            compact
            itemLabel={title}
          />
          {onRemove ? (
            <button
              type="button"
              onClick={onRemove}
              className="text-xs text-ds-dim underline underline-offset-2 transition-colors hover:text-ds-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ds-foreground"
            >
              {removeLabel}
            </button>
          ) : null}
        </div>
      </div>
    </div>
  )
}
