import type { CSSProperties } from 'react'

/**
 * `@archwayai/ui/brand`: the Archway mark (Refined A) as raw 32x32 path data plus a minimal
 * Server-Component-safe `<ArchwayMark />` renderer.
 *
 * Notice (Apache-2.0 §6): the source code is licensed under Apache-2.0; the Archway name and
 * Refined A mark remain trademarks of Archway AI and are not granted by the Apache-2.0 license.
 */

/** Every brand mark is drawn in a 32 by 32 coordinate box. */
export const BRAND_BOX = 32
export const BRAND_VIEW_BOX = `0 0 ${BRAND_BOX} ${BRAND_BOX}`

/** Refined A: one filled path (two sub-paths), even-odd not needed. */
export const ARCHWAY_MARK_PATH = 'M13 4h6l9 24h-6L15 10l-3 8-3-7ZM8 13l6 15H8L4 19Z'

export interface ArchwayMarkProps {
  /** Rendered width and height in px. Default 32. */
  readonly size?: number
  /** Accessible name. Omit when the mark is decorative (default: `aria-hidden`). */
  readonly title?: string
  readonly className?: string
  readonly style?: CSSProperties
}

/** The Archway Refined A mark, filled with `currentColor` (Server-Component-safe). */
export function ArchwayMark({ size = BRAND_BOX, title, className, style }: ArchwayMarkProps) {
  const a11y = title
    ? ({ role: 'img', 'aria-label': title } as const)
    : ({ 'aria-hidden': true, focusable: 'false' } as const)

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox={BRAND_VIEW_BOX}
      width={size}
      height={size}
      className={className}
      style={style}
      data-ds-brand-mark="archway"
      {...a11y}
    >
      {title ? <title>{title}</title> : null}
      <path d={ARCHWAY_MARK_PATH} fill="currentColor" />
    </svg>
  )
}

export interface AssistantBadgeProps {
  /** Height in design pixels at the default text size. */
  readonly size?: 14 | 18 | 20 | 24 | 28
  /** Set beside text or within an already named control. */
  readonly decorative?: boolean
}

/** One mark for the assistant, named by default when used on its own. */
export function AssistantBadge({ size = 18, decorative = false }: AssistantBadgeProps) {
  return (
    <span
      className="aui-frame-agent"
      data-size={size}
      {...(decorative ? { 'aria-hidden': true } : { role: 'img', 'aria-label': 'Assistant' })}
    >
      <span>A</span>
    </span>
  )
}
