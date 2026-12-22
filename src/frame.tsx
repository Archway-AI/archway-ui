'use client'

import type { CSSProperties, ReactNode } from 'react'
import { ArchwayMark } from './brand.js'
import { SHOPIFY_BRAND_ICON } from './connect-icons.js'
import { initialsOf } from './helpers.js'

export type AppSlug =
  | 'commerce'
  | 'subscriptions'
  | 'reviews'
  | 'convert'
  | 'campaigns'
  | 'helpdesk'
  | 'connections'
  | 'attribution'
  | 'flows'
  | 'action-ledger'

/* 16 by 16 line icons, drawn with the current color. */
const GLYPHS = {
  arrow: <path d="M4.5 11.5l7-7M5.5 4.5h6v6" />,
  bag: <path d="M3.5 5.5h9l-.6 8h-7.8zM5.8 7V4.7a2.2 2.2 0 0 1 4.4 0V7" />,
  chart: <path d="M3.5 13V9M8 13V3.5M12.5 13V6.5" />,
  check: <path d="M3 8.5l3.2 3.2L13 4.8" />,
  clock: <path d="M8 2.5a5.5 5.5 0 1 1 0 11 5.5 5.5 0 0 1 0-11zM8 5v3.2l2 1.3" />,
  flow: <path d="M2.5 3h4v4h-4zM9.5 9h4v4h-4zM6.5 5H10a1.5 1.5 0 0 1 1.5 1.5V9" />,
  gear: (
    <path d="M8 5.6a2.4 2.4 0 1 1 0 4.8 2.4 2.4 0 0 1 0-4.8zM8 1.8v1.8M8 12.4v1.8M1.8 8h1.8M12.4 8h1.8M3.6 3.6l1.3 1.3M11.1 11.1l1.3 1.3M12.4 3.6l-1.3 1.3M4.9 11.1l-1.3 1.3" />
  ),
  grid: <path d="M3 3h3.5v3.5H3zM9.5 3H13v3.5H9.5zM3 9.5h3.5V13H3zM9.5 9.5H13V13H9.5z" />,
  home: <path d="M2.8 7.4L8 3l5.2 4.4V13H9.8V9.6H6.2V13H2.8z" />,
  inbox: <path d="M2.8 3.2h10.4v7.6H7.4L4.6 13v-2.2H2.8z" />,
  mail: <path d="M2.5 3.8h11v8.4h-11zM3 4.5L8 8.6l5-4.1" />,
  people: (
    <path d="M6 3.2a2.3 2.3 0 1 1 0 4.6 2.3 2.3 0 0 1 0-4.6zM2 13c.3-2.4 1.9-3.6 4-3.6s3.7 1.2 4 3.6M10.5 3.5a2.2 2.2 0 0 1 0 4.1M11.8 9.7c1.3.5 2 1.6 2.2 3.3" />
  ),
  pie: <path d="M8 2.5a5.5 5.5 0 1 0 5.5 5.5H8zM10.4 2.9a5.5 5.5 0 0 1 2.7 2.7h-2.7z" />,
  receipt: <path d="M3.8 2.5h8.4v11H3.8zM6 5.5h4M6 8h4M6 10.5h2.5" />,
  refresh: (
    <path d="M12.8 6.6A5 5 0 0 0 3.6 5.4M3.2 9.4a5 5 0 0 0 9.2 1.2M3.4 2.6v3h3M12.6 13.4v-3h-3" />
  ),
  route: (
    <path d="M4 2.6a1.7 1.7 0 1 1 0 3.4 1.7 1.7 0 0 1 0-3.4zM4 6v3.5A2.5 2.5 0 0 0 6.5 12h3.8M12 10.3a1.7 1.7 0 1 1 0 3.4 1.7 1.7 0 0 1 0-3.4z" />
  ),
  star: <path d="M8 2.4l1.7 3.5 3.8.5-2.8 2.7.7 3.8L8 11.1l-3.4 1.8.7-3.8-2.8-2.7 3.8-.5z" />,
  store: <path d="M3 3h10v3.2H3zM3.8 6.2V13h8.4V6.2M6.5 13V9.5h3V13" />,
  trend: <path d="M2.5 11.5l4-4 2.5 2.5 4.5-4.5M9.5 5.5h4v4" />,
  warning: <path d="M8 2.6l6 10.6H2zM8 6.6v3M8 11.3v.1" />,
} satisfies Record<string, ReactNode>

export type FrameIconName = keyof typeof GLYPHS

function Glyph({ name }: { readonly name: FrameIconName }) {
  return (
    <svg
      className="aui-frame-glyph"
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {GLYPHS[name]}
    </svg>
  )
}

const APP_GLYPHS: Readonly<Record<AppSlug, FrameIconName>> = {
  commerce: 'bag',
  subscriptions: 'refresh',
  reviews: 'star',
  convert: 'trend',
  campaigns: 'mail',
  helpdesk: 'inbox',
  connections: 'route',
  attribution: 'pie',
  flows: 'flow',
  'action-ledger': 'receipt',
}

function isAppSlug(slug: string): slug is AppSlug {
  return Object.hasOwn(APP_GLYPHS, slug)
}

export type FrameIconSize = 'sm' | 'md' | 'lg'

function named(label: string | undefined) {
  return label
    ? ({ role: 'img', 'aria-label': label } as const)
    : ({ 'aria-hidden': true } as const)
}

export interface AppIconProps {
  /** A slug this version does not know gets a neutral tile with its initial. */
  readonly slug: AppSlug | (string & Record<never, never>)
  readonly size?: FrameIconSize
  /** Accessible name. Leave out when the app's name is beside the icon. */
  readonly label?: string
}

export function AppIcon({ slug, size = 'md', label }: AppIconProps) {
  const known = isAppSlug(slug)
  return (
    <span
      className="aui-app-icon"
      data-size={size}
      style={{ '--aui-app': `var(--ds-app-${known ? slug : 'other'})` } as CSSProperties}
      {...named(label)}
    >
      {known ? <Glyph name={APP_GLYPHS[slug]} /> : initialsOf(label ?? slug).slice(0, 1)}
    </span>
  )
}

export type StoreIconProps = (
  | { readonly kind: 'archway' | 'shopify' | 'all' }
  | { readonly kind: 'organization'; readonly name: string }
) & { readonly size?: FrameIconSize; readonly label?: string }

function storeGlyph(props: StoreIconProps): ReactNode {
  switch (props.kind) {
    case 'archway':
      return <ArchwayMark />
    case 'shopify':
      return (
        <svg
          className="aui-brand-mark"
          viewBox="0 0 24 24"
          fill="currentColor"
          aria-hidden="true"
          focusable="false"
          style={
            {
              '--aui-brand-color': SHOPIFY_BRAND_ICON.color,
              '--aui-brand-color-dark': SHOPIFY_BRAND_ICON.darkColor,
            } as CSSProperties
          }
        >
          <path d={SHOPIFY_BRAND_ICON.path} />
        </svg>
      )
    case 'all':
      return <Glyph name="grid" />
    case 'organization':
      return initialsOf(props.name)
  }
}

export function StoreIcon(props: StoreIconProps) {
  return (
    <span
      className="aui-store-icon"
      data-kind={props.kind}
      data-size={props.size ?? 'sm'}
      {...named(props.label)}
    >
      {storeGlyph(props)}
    </span>
  )
}
