'use client'

import { Dialog, DropdownMenu } from 'radix-ui'
import { watchButtonGroup } from './button-target.js'
import {
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type CSSProperties,
  type FormEvent,
  type KeyboardEvent,
  type ReactElement,
  type ReactNode,
  type RefObject,
} from 'react'
import {
  FrameSearchControl,
  type FrameSearch,
  type FrameSearchProvider,
  type AppSearch,
  type GroupedSearch,
} from './frame-search.js'
import {
  FrameContext,
  hasActionContent,
  type FrameSlots,
  type PageOverrides,
} from './frame-page.js'
export { PageActions, type PageActionsProps } from './frame-page.js'
export { FrameSearchControl, type GroupedSearch, type AppSearch } from './frame-search.js'
export type { FrameSearch, FrameSearchProvider, FrameSearchResult } from './frame-search.js'
import { ArchwayMark, AssistantBadge } from './brand.js'
export { AssistantBadge, type AssistantBadgeProps } from './brand.js'
import { initialsOf, isSafeNavigationHref, safeShellHref } from './helpers.js'
import { PageLinkContext } from './page-link.js'
import type { ArchwayShellLink, ArchwayShellLinkProps } from './shell.js'
import type { ArchwayMode } from './tokens.js'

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
  | 'crm'
  | 'links'
  | 'content'
  | 'knowledge'
  | 'pixel'

/* 16 by 16 line icons, drawn with the current color. */
const GLYPHS = {
  pencil: <path d="M2.5 13.5l.8-3.4 7.6-7.6a1.8 1.8 0 0 1 2.6 2.6l-7.6 7.6zM9.5 3.9l2.6 2.6" />,
  lock: <path d="M3.5 7h9v6.5h-9zM5.2 7V5a2.8 2.8 0 1 1 5.6 0v2M8 9.5V11" />,
  dollar: <path d="M8 1.8v12.4M11 4.4C9.6 3 5 3 5 5.7c0 3.1 6 1.5 6 4.6 0 2.7-4.6 2.7-6 1.3" />,
  arrow: <path d="M4.5 11.5l7-7M5.5 4.5h6v6" />,
  book: (
    <path d="M8 4C6 2.8 4.5 2.5 2 2.5v10c2.5 0 4 .3 6 1.5 2-1.2 3.5-1.5 6-1.5v-10c-2.5 0-4 .3-6 1.5v10" />
  ),
  building: <path d="M3.5 13.5v-11h6v11M9.5 6.5h3v7M2 13.5h12M5.5 5h2M5.5 7.5h2M5.5 10h2" />,
  bag: <path d="M3.5 5.5h9l-.6 8h-7.8zM5.8 7V4.7a2.2 2.2 0 0 1 4.4 0V7" />,
  box: <path d="M8 2.2l5 2.7v6.2l-5 2.7-5-2.7V4.9zM3.2 5L8 7.6 12.8 5M8 7.6v6" />,
  chart: <path d="M3.5 13V9M8 13V3.5M12.5 13V6.5" />,
  check: <path d="M3 8.5l3.2 3.2L13 4.8" />,
  chain: (
    <path d="M6.8 9.2a2.6 2.6 0 0 0 3.7 0l2.2-2.2a2.6 2.6 0 0 0-3.7-3.7L8 4.3M9.2 6.8a2.6 2.6 0 0 0-3.7 0L3.3 9A2.6 2.6 0 0 0 7 12.7l1-1" />
  ),
  clock: <path d="M8 2.5a5.5 5.5 0 1 1 0 11 5.5 5.5 0 0 1 0-11zM8 5v3.2l2 1.3" />,
  contact: (
    <path d="M2.5 3h11v10h-11zM6 5.4a1.5 1.5 0 1 1 0 3 1.5 1.5 0 0 1 0-3zM3.9 13c.1-1.8.9-2.7 2.1-2.7s2 .9 2.1 2.7M10 6.5h1.8M10 9h1.8" />
  ),
  flow: <path d="M2.5 3h4v4h-4zM9.5 9h4v4h-4zM6.5 5H10a1.5 1.5 0 0 1 1.5 1.5V9" />,
  gear: (
    <path d="M8 5.6a2.4 2.4 0 1 1 0 4.8 2.4 2.4 0 0 1 0-4.8zM8 1.8v1.8M8 12.4v1.8M1.8 8h1.8M12.4 8h1.8M3.6 3.6l1.3 1.3M11.1 11.1l1.3 1.3M12.4 3.6l-1.3 1.3M4.9 11.1l-1.3 1.3" />
  ),
  grid: <path d="M3 3h3.5v3.5H3zM9.5 3H13v3.5H9.5zM3 9.5h3.5V13H3zM9.5 9.5H13V13H9.5z" />,
  home: <path d="M2.8 7.4L8 3l5.2 4.4V13H9.8V9.6H6.2V13H2.8z" />,
  inbox: <path d="M2.8 3.2h10.4v7.6H7.4L4.6 13v-2.2H2.8z" />,
  mail: <path d="M2.5 3.8h11v8.4h-11zM3 4.5L8 8.6l5-4.1" />,
  page: <path d="M4 2.5h5.2L12 5.3v8.2H4zM9 2.6v2.9h2.9M6 8.2h4M6 10.7h4" />,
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
  target: (
    <path d="M8 3.7a4.3 4.3 0 1 1 0 8.6 4.3 4.3 0 0 1 0-8.6zM8 1.8v3.4M8 10.8v3.4M1.8 8h3.4M10.8 8h3.4" />
  ),
  trend: <path d="M2.5 11.5l4-4 2.5 2.5 4.5-4.5M9.5 5.5h4v4" />,
  warning: <path d="M8 2.6l6 10.6H2zM8 6.6v3M8 11.3v.1" />,
  search: <path d="M7 2.8a4.2 4.2 0 1 1 0 8.4 4.2 4.2 0 0 1 0-8.4zM10.2 10.2L13.5 13.5" />,
} satisfies Record<string, ReactNode>

export type FrameIconName = keyof typeof GLYPHS

/* Controls the frame draws for itself. Apps cannot name these. */
const CONTROL_GLYPHS = {
  plus: <path d="M3 8h10M8 3v10" />,
  menu: <path d="M2 4h12M2 8h12M2 12h12" />,
  bell: (
    <path d="M3.6 11.2h8.8c-.8-.9-1.1-1.8-1.1-3.4 0-2.2-1.2-3.9-3.3-3.9S4.7 5.6 4.7 7.8c0 1.6-.3 2.5-1.1 3.4zM8 2.4v1.5M6.8 13.3a1.4 1.4 0 0 0 2.4 0" />
  ),
  'chevron-down': <path d="M4.5 6.5L8 10l3.5-3.5" />,
  'chevron-left': <path d="M9.8 3.5L5.3 8l4.5 4.5" />,
  clear: <path d="M8 2.5a5.5 5.5 0 1 1 0 11 5.5 5.5 0 0 1 0-11zM5.6 8.2l1.7 1.7 3.2-3.5" />,
  close: <path d="M4 4l8 8M12 4l-8 8" />,
} satisfies Record<string, ReactNode>

function Glyph({ name }: { readonly name: FrameIconName | keyof typeof CONTROL_GLYPHS }) {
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
      {{ ...GLYPHS, ...CONTROL_GLYPHS }[name]}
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
  crm: 'contact',
  links: 'chain',
  content: 'page',
  knowledge: 'book',
  pixel: 'target',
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
  | { readonly kind: FrameStore['host']; readonly name?: string; readonly logoUrl?: string }
  | { readonly kind: 'all' }
  | { readonly kind: 'organization'; readonly name: string }
) & { readonly size?: FrameIconSize; readonly label?: string }

function storeGlyph(props: StoreIconProps): ReactNode {
  if (props.kind === 'all') return <Glyph name="grid" />
  const name = props.name ?? props.label
  return name ? initialsOf(name) : <Glyph name="store" />
}

function StoreLogo({ src, fallback }: { src: string; fallback: ReactNode }) {
  const [failed, setFailed] = useState(false)
  if (failed) return fallback
  return <img src={src} alt="" referrerPolicy="no-referrer" onError={() => setFailed(true)} />
}

export function StoreIcon(props: StoreIconProps) {
  const logo = 'logoUrl' in props ? props.logoUrl : undefined
  return (
    <span
      className="aui-store-icon"
      data-kind={props.kind}
      data-size={props.size ?? 'sm'}
      {...named(props.label)}
    >
      {logo && isSafeNavigationHref(logo) ? (
        <StoreLogo key={logo} src={logo} fallback={storeGlyph(props)} />
      ) : (
        storeGlyph(props)
      )}
    </span>
  )
}

export interface FrameOrg {
  readonly id: string
  readonly name: string
  readonly role: string
}

export type FrameAppGroup = 'sell' | 'engage' | 'data' | 'run'

export interface FrameApp {
  readonly slug: AppSlug | (string & Record<never, never>)
  readonly name: string
  readonly url: string
  readonly group: FrameAppGroup
  /** Visible stores where this app is on. An empty list does not mean the app is off. */
  readonly storeIds: readonly string[]
}

export interface FrameStore {
  /** Disable the store with a setup dot. Supply disabledReason for localized text. */
  readonly setup?: true
  readonly disabledReason?: string
  readonly id: string
  readonly name: string
  readonly host: 'archway' | 'shopify'
}

export interface FrameAttention {
  readonly total: number
  readonly byApp: Readonly<Partial<Record<string, number>>>
  /**
   * Slugs of apps whose numbers are missing or may be too low, because they do not report yet or
   * could not be read in full. When that is every app and nothing was counted, the panel says so
   * once.
   */
  readonly incomplete: readonly string[]
}

/**
 * Where the frame's own entries go. These are paths in Console, so join them to the Console
 * address your app already uses before passing them in. `apps[].url` is already a full address.
 */
export interface FrameLinks {
  readonly home: string
  readonly stores: string
  /** null when this person may not see it.  */
  readonly people: string | null
  readonly attention: string
  /** null unless the person is an owner or admin. */
  readonly orgSettings: string | null
  readonly mySettings: string
  /** Supply management links only when authorized for this organization. */
  readonly turnOnApp?: string
  readonly addStore?: string
  readonly invite?: string
  readonly newOrg?: string
}

/**
 * What Console knows, in the names and shapes of its `archway.console-frame.v1` answer. An app
 * can pass that answer once it has joined the links to its Console address.
 */
export interface FrameConsole {
  readonly org: FrameOrg
  readonly otherOrgs: readonly FrameOrg[]
  readonly apps: readonly FrameApp[]
  readonly stores: readonly FrameStore[]
  readonly attention: FrameAttention
  readonly links: FrameLinks
}

interface FrameCount {
  readonly count?: number
  /** The number with its meaning, such as "14 open items", for hover and speech. */
  readonly countLabel?: string
  /** Show a plus sign and prefix the count or its label with "at least". */
  readonly countAtLeast?: boolean
}

export interface FrameNavPage extends FrameCount {
  /** Show a supplied zero. An omitted count still leaves the column empty. */
  readonly showZero?: boolean
  /** Show an ellipsis instead of the previous count until the next value arrives. */
  readonly countLoading?: boolean
  readonly id: string
  readonly label: string
  readonly href: string
}

export interface FrameNavItem extends FrameNavPage {
  readonly icon?: FrameIconName
  /** The entry's own pages. The menu lists them below it while it or one of them is open. */
  readonly pages?: readonly FrameNavPage[]
}

export interface FrameNavGroup {
  readonly label?: string
  readonly items: readonly FrameNavItem[]
}

export interface FrameBackLink extends FrameCount {
  readonly label: string
  readonly href: string
}

export type FrameAction =
  | { readonly label: string; readonly href: string; readonly onSelect?: never }
  | { readonly label: string; readonly onSelect: () => void; readonly href?: never }

export interface FrameAccount {
  /** The signed-in person. The frame draws their initials and starts the menu with the name. */
  readonly name: string
  /**
   * The app's own entries, with Sign out last. My settings and the theme stand above them. An
   * icon and the shortcut key are optional.
   */
  readonly items: readonly (FrameAction & {
    readonly icon?: FrameIconName
    readonly shortcut?: string
    /** Stands with My settings, above the theme. */
    readonly personal?: boolean
  })[]
  /** Current availability. The label accompanies the dot in the accessible name and menu. */
  readonly status?: { readonly tone: 'idle' | 'ok' | 'warn' | 'bad'; readonly label: string }
  readonly email?: string
  readonly theme?: {
    readonly value: ArchwayMode | 'auto'
    readonly onChange: (value: ArchwayMode | 'auto') => void
  }
}

/** The left column: the app's menu, or the list beside a detail page. */
export type FrameNav =
  | {
      readonly kind: 'menu'
      readonly currentId?: string
      /** For settings, supply the settings groups and a link back to the app. */
      readonly back?: FrameBackLink
      readonly groups: readonly FrameNavGroup[]
      readonly settings?: Omit<FrameNavItem, 'pages'>
    }
  | {
      readonly kind: 'list'
      /** The list's name, when the link back does not lead to the same list. */
      readonly label?: string
      readonly back: FrameBackLink
      readonly search?: FrameAction
      readonly children: ReactNode
    }

/* A store goes with its name and host, so the header can say it whether or not Console lists it. */
export type StoreChoice =
  | {
      readonly kind: 'store'
      readonly id: string
      readonly name: string
      readonly host: FrameStore['host']
    }
  | { readonly kind: 'all' }
  | { readonly kind: 'none' }

export interface StoreMenuEntry {
  readonly label?: string
  readonly detail?: string
}

export type FrameStoreControl =
  | {
      readonly kind: 'menu'
      /**
       * The store in use, every store, or none. `onChoose` hands back a listed store with its name
       * and host. Keep all of it, so the header can name the store on the next load.
       */
      readonly chosen: StoreChoice
      readonly onChoose: (choice: StoreChoice) => void
      /** Offer every store at once. Leave out when the app cannot show them together. */
      readonly all?: StoreMenuEntry
      /** An independent app can supply its own store list. */
      readonly stores?: readonly FrameStore[]
      readonly summary?: string
      /** When present, save the current draft before handing the new scope to onChoose. */
      readonly draft?: {
        readonly message: string
        readonly save: () => void | Promise<void>
      }
      /** Start with a confirmation for this available store when there is a draft. */
      readonly confirmId?: string
      /** Offer work that belongs to no store. */
      readonly none?: StoreMenuEntry
    }
  /** A store the app knows by itself. The frame does not look it up in Console's list. */
  | { readonly kind: 'fixed'; readonly name: string; readonly host: FrameStore['host'] }

/** The views of one page, or the pages of an app shown inside another app's menu. */
export interface FrameTabs {
  readonly currentId?: string
  readonly pages: readonly FrameNavPage[]
}

export interface FrameActions {
  /** App controls in the title row, such as UnsavedChanges. */
  readonly content?: ReactNode
  readonly primary?: FrameAction
  readonly secondary?: readonly FrameAction[]
}

export type FrameAssistant = {
  readonly name: string
  /** What the assistant is looking at. */
  readonly context?: string
  readonly content?: ReactNode
  readonly ask?: { readonly placeholder: string; readonly onAsk: (question: string) => void }
} & (
  | { readonly open: boolean; readonly onOpenChange: (open: boolean) => void }
  | { readonly open?: never; readonly onOpenChange?: (open: boolean) => void }
)

export interface AppFrameProps {
  /** The app being shown. null is the organization's Home. */
  readonly appSlug: string | null
  /** The app's own name, so the frame can say where you are before Console answers. */
  readonly appName: string
  /** Defaults to the app URL or its first page. */
  readonly appHome?: string
  /** Local display name when running independently or waiting for Console. */
  readonly organizationName?: string
  readonly onRetryConsole?: () => void
  /**
   * Console's answer, or why there is none. The page and tools stay in place while the
   * names resolve. `'none'` is an app that runs without Console, such as a self-hosted one.
   * null is not allowed, because a failed read often gives null: pass `'unavailable'` for it.
   * Without an answer the frame leaves out the organization, the other apps, the store list and
   * the attention count. Keep the last answer while you read a new one.
   */
  readonly console: FrameConsole | 'loading' | 'unavailable' | 'none'
  /** App message and optional retry below the title, even when Console is unavailable. */
  readonly notice?: ArchwayMenuNotice
  /** Omit unread text when a count is unavailable. */
  readonly hideUnreadText?: boolean
  readonly onSwitchOrg?: (orgId: string) => void
  readonly nav: FrameNav
  readonly title: string
  /** A small badge beside the page title, outside the heading's accessible name. */
  readonly titleBadge?: ReactNode
  /** A link back shown in the title bar, before the title. */
  readonly back?: FrameBackLink
  readonly store?: FrameStoreControl
  /** A row of links below the title. */
  readonly tabs?: FrameTabs
  readonly actions?: FrameActions
  /** Keep the page's primary action filled beside a side panel or the assistant. */
  readonly keepPrimaryOnPanel?: boolean
  /** An open SidePanel shares the page with the list. */
  readonly panel?: ReactNode
  /** The app's search, in the header of every page: a field on a desktop, an icon on a phone. */
  readonly search?: FrameSearch | FrameSearchProvider | AppSearch | GroupedSearch
  readonly assistant?: FrameAssistant
  /** An entry in the phone menu. The frame shows the count it is given. */
  readonly approvals?: FrameCount & { readonly href: string }
  /** The last control in the header. */
  readonly account?: FrameAccount
  /** What is open on the first render. */
  readonly defaultOpen?: 'org' | 'apps' | 'store' | 'assistant' | 'account' | 'search' | 'menu'
  /** Must pass every prop, `ref` included, to its anchor. Menus depend on it. */
  readonly LinkComponent?: ArchwayShellLink
  /** Leave out to follow the mode set on the document. */
  readonly mode?: ArchwayMode
  readonly mainId?: string
  readonly children: ReactNode
}

const APP_GROUPS: readonly (readonly [FrameAppGroup, string])[] = [
  ['sell', 'Sell'],
  ['engage', 'Engage'],
  ['data', 'Data'],
  ['run', 'Run'],
]

function DefaultAnchor({ href, ...rest }: ArchwayShellLinkProps) {
  return <a href={safeShellHref(href)} {...rest} />
}

/*
 * Only a mode that was passed starts a theme scope. Without one there is no theme attribute at
 * all, so no token rule matches the frame and every token comes from the document. A surface
 * without a mode would match an app's light rules on a dark page.
 */
function themeAttrs(mode: ArchwayMode | undefined) {
  return mode ? { 'data-ds-surface': 'app', 'data-ds-theme': 'archway', 'data-ds-mode': mode } : {}
}

const LOADING = 'Loading organization'
const UNAVAILABLE = 'Organization unavailable'

/* For a number that may be too low. */
const menuNumber = new Intl.NumberFormat('en-US')
function AtLeast({ value, label }: { readonly value: number; readonly label?: string }) {
  return (
    <>
      <span aria-hidden="true">{menuNumber.format(value)}+</span>
      <span className="aui-frame-sr">at least {label || menuNumber.format(value)}</span>
    </>
  )
}

function Count({
  showZero,
  loading,
  label,
  value,
  atLeast,
}: {
  readonly value: number | undefined
  readonly label?: string
  readonly atLeast?: boolean
  readonly showZero?: boolean
  readonly loading?: boolean
}) {
  if (loading)
    return (
      <span className="aui-frame-count" aria-hidden="true">
        …
      </span>
    )
  return value || (showZero && value === 0) ? (
    <span className="aui-frame-count" title={atLeast && label ? 'at least ' + label : label}>
      {atLeast ? (
        <AtLeast value={value} label={label} />
      ) : label ? (
        <>
          <span aria-hidden="true">{menuNumber.format(value)}</span>
          <span className="aui-frame-sr">{label}</span>
        </>
      ) : (
        menuNumber.format(value)
      )}
    </span>
  ) : null
}

function ActionControl({
  action,
  className,
  Link,
  children = action.label,
  label,
}: {
  readonly action: FrameAction
  readonly className: string
  readonly Link: ArchwayShellLink
  readonly children?: ReactNode
  readonly label?: string
}) {
  return action.href !== undefined ? (
    <Link href={safeShellHref(action.href)} className={className} aria-label={label}>
      {children}
    </Link>
  ) : (
    <button type="button" className={className} aria-label={label} onClick={action.onSelect}>
      {children}
    </button>
  )
}

export interface ArchwayMenuPlace {
  readonly label: string
  readonly href: string
  readonly icon: FrameIconName
  /** Opens in a new tab, which the row says. */
  readonly newTab?: boolean
}

/** A line about what the menu does not have, such as apps that are still being read. */
export interface ArchwayMenuNotice {
  readonly text: string
  /**
   * Choosing it keeps the menu open. Pass it on as `disabled` while it runs, so that its row stays,
   * cannot be chosen again and keeps the keyboard's place.
   */
  readonly action?: {
    readonly label: string
    readonly onSelect: () => void
    readonly disabled?: boolean
  }
}

export interface ArchwayMenuProps {
  /** Omit unread text when a count is unavailable. */
  readonly hideUnreadText?: boolean
  /** Console's answer. Until it is there, draw the button without this menu. */
  readonly console: FrameConsole
  /** The app being shown. null is a page of Console itself. */
  readonly appSlug: string | null
  /** The menu offers a switch only with this and another organization. */
  readonly onSwitchOrg?: (orgId: string) => void
  /** Console's own entries, listed after Stores. An app has none. */
  readonly places?: readonly ArchwayMenuPlace[]
  /** The address in `links` or `places` of the page being shown. Without it no page is marked. */
  readonly currentHref?: string
  /** Shown under the apps, or in their place when there are none. */
  readonly notice?: ArchwayMenuNotice
  /** Something is changing. The apps and Switch cannot be chosen until it ends. */
  readonly busy?: boolean
  /** What is open on the first render. */
  readonly defaultOpen?: boolean
  readonly onOpenChange?: (open: boolean) => void
  readonly LinkComponent?: ArchwayShellLink
  readonly mode?: ArchwayMode
  /** The button that opens the menu. It must pass every prop, `ref` included, to its element. */
  readonly children: ReactElement
}

function noCountsYet({ apps, attention }: FrameConsole) {
  return (
    apps.length > 0 &&
    attention.total === 0 &&
    apps.every((app) => attention.incomplete.includes(app.slug))
  )
}

/* "All clear" only when every app was read. With some unread, their own rows say so. */
function AttentionRow({
  attention,
  uncounted,
}: {
  readonly attention: FrameAttention
  readonly uncounted: boolean
}) {
  const { total, incomplete } = attention
  if (total > 0) {
    return (
      <>
        <Glyph name="warning" />
        <span className="aui-frame-menu__label">Attention</span>
        <Count value={total} atLeast={incomplete.length > 0} />
      </>
    )
  }
  const clear = incomplete.length === 0
  return (
    <>
      <Glyph name={clear ? 'clear' : 'bell'} />
      <span className="aui-frame-menu__label">Attention</span>
      {clear || uncounted ? (
        <span className="aui-frame-panel__unread">{clear ? 'All clear' : 'No counts yet'}</span>
      ) : null}
    </>
  )
}

/*
 * How the panel opens: where it is drawn, what a screen reader is told and where the keyboard is
 * left.
 */
function ArchwayPanel({
  notice,
  defaultOpen,
  onOpenChange,
  mode,
  trigger,
  children,
}: {
  readonly notice: string | undefined
  readonly defaultOpen: boolean | undefined
  readonly onOpenChange: ((open: boolean) => void) | undefined
  readonly mode: ArchwayMode | undefined
  readonly trigger: ReactElement
  readonly children: ReactNode
}) {
  const [open, setOpen] = useState(defaultOpen ?? false)
  /*
   * A panel that a person opens is drawn in the body, where nothing around the button can size or
   * clip it. A portal draws nothing on the server, so one that is open from the first render stays
   * where the server drew it.
   */
  const [inBody, setInBody] = useState(false)
  const retry = useRef<Element | null>(null)
  const panel = (
    <DropdownMenu.Content
      className="aui-frame-menu aui-frame-panel"
      align="start"
      sideOffset={6}
      collisionPadding={8}
      {...themeAttrs(mode)}
      onFocus={(event) => {
        const onPanel = event.target === event.currentTarget
        /*
         * When the row that had the focus is gone, the focus comes back to the panel. It stays
         * there: moved on to the first row, a second Enter would choose that.
         */
        if (onPanel && retry.current && !retry.current.isConnected) event.preventDefault()
        const onRetry = !onPanel && event.target.matches('.aui-frame-panel__retry')
        retry.current = onRetry ? event.target : null
      }}
    >
      {children}
    </DropdownMenu.Content>
  )
  return (
    <DropdownMenu.Root
      open={open}
      onOpenChange={(next) => {
        if (next) setInBody(true)
        // The row goes with the panel. The next opening starts at the first row.
        else retry.current = null
        setOpen(next)
        onOpenChange?.(next)
      }}
    >
      <DropdownMenu.Trigger asChild>{trigger}</DropdownMenu.Trigger>
      {/*
       * Beside the button, since an open panel hides everything else from a screen reader but what
       * has `aria-live`. Empty while closed, so that opening says what the panel does not have.
       */}
      <span role="status" aria-live="polite" className="aui-frame-sr">
        {open ? notice : null}
      </span>
      {inBody ? <DropdownMenu.Portal>{panel}</DropdownMenu.Portal> : panel}
    </DropdownMenu.Root>
  )
}

/**
 * The standalone organization and app menu for callers with their own trigger.
 */
export function ArchwayMenu({
  console: answer,
  appSlug,
  onSwitchOrg,
  places = [],
  currentHref,
  notice,
  hideUnreadText,
  busy,
  defaultOpen,
  onOpenChange,
  LinkComponent: Link = DefaultAnchor,
  mode,
  children,
}: ArchwayMenuProps) {
  const { org, otherOrgs, apps, stores, attention, links } = answer
  /* No app was read, so there is no number to show and nothing to tell the apps apart. */
  const uncounted = noCountsYet(answer)
  /* Console leaves this link out for a person who may not change the organization or add a store. */
  const mayManage = links.orgSettings !== null
  const current = (href: string) => (href === currentHref ? 'page' : undefined)
  return (
    <ArchwayPanel
      notice={notice?.text}
      defaultOpen={defaultOpen}
      onOpenChange={onOpenChange}
      mode={mode}
      trigger={children}
    >
      <div className="aui-frame-panel__head">
        <span aria-hidden="true">Apps</span>
        <DropdownMenu.Item className="aui-frame-panel__close" aria-label="Close">
          <Glyph name="close" />
        </DropdownMenu.Item>
      </div>
      <div className="aui-frame-panel__org">
        <StoreIcon kind="organization" name={org.name} size="lg" />
        <span className="aui-frame-menu__text">
          <span className="aui-frame-menu__label aui-frame-panel__name" title={org.name}>
            {org.name}
          </span>
          {org.role ? (
            <span className="aui-frame-menu__detail aui-frame-panel__role">{org.role}</span>
          ) : null}
        </span>
        {onSwitchOrg && otherOrgs.length > 0 ? (
          <DropdownMenu.Sub>
            <DropdownMenu.SubTrigger className="aui-frame-panel__switch" disabled={busy}>
              Switch
            </DropdownMenu.SubTrigger>
            <DropdownMenu.Portal>
              <DropdownMenu.SubContent
                className="aui-frame-menu"
                collisionPadding={8}
                {...themeAttrs(mode)}
              >
                {otherOrgs.map((other) => (
                  <DropdownMenu.Item
                    key={other.id}
                    className="aui-frame-menu__row"
                    disabled={busy}
                    /* Typing finds the name, not the initials drawn before it. */
                    textValue={other.name}
                    onSelect={() => onSwitchOrg(other.id)}
                  >
                    <StoreIcon kind="organization" name={other.name} size="md" />
                    <span className="aui-frame-menu__text">
                      <span className="aui-frame-menu__label" title={other.name}>
                        {other.name}
                      </span>
                      {other.role ? (
                        <span className="aui-frame-menu__detail aui-frame-panel__role">
                          {other.role}
                        </span>
                      ) : null}
                    </span>
                  </DropdownMenu.Item>
                ))}
              </DropdownMenu.SubContent>
            </DropdownMenu.Portal>
          </DropdownMenu.Sub>
        ) : null}
      </div>
      {/* With no app and nothing waiting there is nothing to say. */}
      {apps.length > 0 || attention.total > 0 ? (
        <DropdownMenu.Item asChild>
          <Link
            href={safeShellHref(links.attention)}
            className="aui-frame-menu__row aui-frame-panel__attention"
            data-waiting={attention.total > 0 ? 'true' : undefined}
          >
            <AttentionRow attention={attention} uncounted={uncounted && !hideUnreadText} />
          </Link>
        </DropdownMenu.Item>
      ) : null}
      <div className="aui-frame-panel__apps">
        {APP_GROUPS.map(([group, heading]) => {
          const members = apps.filter((app) => app.group === group)
          if (members.length === 0) return null
          return (
            <DropdownMenu.Group key={group} className="aui-frame-panel__group" aria-label={heading}>
              <DropdownMenu.Label className="aui-frame-panel__label">{heading}</DropdownMenu.Label>
              {members.map((app) => {
                const waiting = attention.byApp[app.slug]
                const unread = attention.incomplete.includes(app.slug)
                const row = {
                  className: 'aui-frame-menu__row aui-frame-panel__app',
                  'aria-current': app.slug === appSlug ? ('true' as const) : undefined,
                }
                const face = (
                  <>
                    <AppIcon slug={app.slug} />
                    <span className="aui-frame-menu__label" title={app.name}>
                      {app.name}
                    </span>
                    {app.storeIds.length > 0 && app.storeIds.length < stores.length ? (
                      <span className="aui-frame-panel__stores">
                        {app.storeIds.length === 1 ? '1 store' : `${app.storeIds.length} stores`}
                      </span>
                    ) : null}
                    {waiting ? (
                      <span className="aui-frame-count">
                        {unread ? <AtLeast value={waiting} /> : menuNumber.format(waiting)}
                        <span className="aui-frame-sr"> need attention</span>
                      </span>
                    ) : unread && !uncounted && !hideUnreadText ? (
                      <span className="aui-frame-panel__unread">Not read</span>
                    ) : null}
                  </>
                )
                /* A disabled link would still be followed, so while busy the row is no link. */
                return busy ? (
                  <DropdownMenu.Item key={app.slug} disabled {...row}>
                    {face}
                  </DropdownMenu.Item>
                ) : (
                  <DropdownMenu.Item key={app.slug} asChild>
                    <Link href={safeShellHref(app.url)} {...row}>
                      {face}
                    </Link>
                  </DropdownMenu.Item>
                )
              })}
            </DropdownMenu.Group>
          )
        })}
      </div>
      {notice ? <div className="aui-frame-panel__notice">{notice.text}</div> : null}
      {notice?.action ? (
        <DropdownMenu.Item
          /* Another action is another row, so one never takes over the other's focus. */
          key={notice.action.label}
          className="aui-frame-menu__row aui-frame-panel__retry"
          aria-disabled={notice.action.disabled || undefined}
          onSelect={(event) => {
            event.preventDefault()
            if (!notice.action?.disabled) notice.action?.onSelect()
          }}
        >
          {notice.action.label}
        </DropdownMenu.Item>
      ) : null}
      <DropdownMenu.Separator className="aui-frame-menu__sep" />
      <div className="aui-frame-panel__links">
        <DropdownMenu.Item asChild>
          <Link
            href={safeShellHref(links.home)}
            className="aui-frame-menu__row"
            aria-current={current(links.home)}
          >
            <Glyph name="home" />
            <span className="aui-frame-menu__label">Home</span>
          </Link>
        </DropdownMenu.Item>
        {stores.length > 0 || mayManage ? (
          <DropdownMenu.Item asChild>
            <Link
              href={safeShellHref(links.stores)}
              className="aui-frame-menu__row"
              aria-current={current(links.stores)}
            >
              <Glyph name="store" />
              <span className="aui-frame-menu__label">Stores</span>
              {/* With a notice, no store may only mean that none was read. */}
              {notice && stores.length === 0 ? null : (
                <span className="aui-frame-panel__total">{stores.length}</span>
              )}
            </Link>
          </DropdownMenu.Item>
        ) : null}
        {places.map((place) => (
          <DropdownMenu.Item key={place.href} asChild>
            <Link
              href={safeShellHref(place.href)}
              className="aui-frame-menu__row"
              aria-current={current(place.href)}
              {...(place.newTab ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
            >
              <Glyph name={place.icon} />
              <span className="aui-frame-menu__label">{place.label}</span>
              {place.newTab ? (
                <>
                  <Glyph name="arrow" />
                  <span className="aui-frame-sr"> (opens in a new tab)</span>
                </>
              ) : null}
            </Link>
          </DropdownMenu.Item>
        ))}
        {links.people !== null ? (
          <DropdownMenu.Item asChild>
            <Link
              href={safeShellHref(links.people)}
              className="aui-frame-menu__row aui-frame-panel__people"
              aria-current={current(links.people)}
            >
              <Glyph name="people" />
              <span className="aui-frame-menu__label">People</span>
            </Link>
          </DropdownMenu.Item>
        ) : null}
        {links.orgSettings !== null ? (
          <DropdownMenu.Item asChild>
            <Link
              href={safeShellHref(links.orgSettings)}
              className="aui-frame-menu__row"
              aria-current={current(links.orgSettings)}
            >
              <Glyph name="building" />
              <span className="aui-frame-menu__label" title={`${org.name} settings`}>
                {org.name} settings
              </span>
            </Link>
          </DropdownMenu.Item>
        ) : null}
        <DropdownMenu.Item asChild>
          <Link
            href={safeShellHref(links.mySettings)}
            className="aui-frame-menu__row"
            aria-current={current(links.mySettings)}
          >
            <Glyph name="people" />
            <span className="aui-frame-menu__label">My settings</span>
          </Link>
        </DropdownMenu.Item>
      </div>
    </ArchwayPanel>
  )
}

type StoreMenu = Extract<FrameStoreControl, { kind: 'menu' }>

interface StoreOption {
  readonly key: string
  readonly choice: StoreChoice
  readonly label: string
  readonly detail?: string
  readonly icon: StoreIconProps
  readonly off: boolean
  readonly setup?: true
  readonly disabledReason?: string
}

/* What the switch shows. */
interface ShownChoice {
  readonly label: string
  readonly icon: ReactNode
}

function choiceKey(choice: StoreChoice): string {
  return choice.kind === 'store' ? `store:${choice.id}` : choice.kind
}

/* All stores, without a store, then stores. */
function storeOptions(
  menu: StoreMenu,
  stores: readonly FrameStore[],
  answer: FrameConsole | null,
  appSlug: string | null
): readonly StoreOption[] {
  const app = answer?.apps.find((candidate) => candidate.slug === appSlug)
  const isOn = (storeId: string) => app === undefined || app.storeIds.includes(storeId)
  const options: StoreOption[] = []
  if (menu.all) {
    options.push({
      key: 'all',
      choice: { kind: 'all' },
      label: menu.all.label ?? 'All stores',
      detail:
        menu.all.detail ??
        (stores.length > 0 ? `${stores.filter((store) => isOn(store.id)).length} on` : undefined),
      icon: { kind: 'all' },
      off: false,
    })
  }
  if (menu.none) {
    options.push({
      key: 'none',
      choice: { kind: 'none' },
      label: menu.none.label ?? 'Without a store',
      detail: menu.none.detail,
      icon: { kind: 'organization', name: answer?.org.name ?? '' },
      off: false,
    })
  }
  const row = (
    { id, name, host, setup, disabledReason }: FrameStore,
    off: boolean
  ): StoreOption => ({
    key: `store:${id}`,
    choice: { kind: 'store', id, name, host },
    label: name,
    detail: host === 'shopify' ? 'Shopify' : 'Commerce',
    icon: { kind: host, name },
    off: off || !!setup || !!disabledReason,
    setup: disabledReason === 'Setting up' ? true : setup,
    disabledReason: setup && !disabledReason ? 'Setting up' : disabledReason,
  })
  for (const store of stores) options.push(row(store, !isOn(store.id)))
  /* The app's own store stays in the list, chosen, when Console does not list it. */
  const { chosen } = menu
  if (chosen.kind === 'store' && !stores.some((store) => store.id === chosen.id)) {
    options.push(row(chosen, false))
  }
  return options
}

/* What the app can say about its choice when no listed option stands for it. */
function appChoice({ chosen, all, none }: StoreMenu): ShownChoice {
  switch (chosen.kind) {
    case 'all':
      return { label: all?.label ?? 'All stores', icon: <StoreIcon kind="all" /> }
    case 'none':
      if (!none) return { label: 'Choose a store', icon: null }
      return {
        label: none.label ?? 'Without a store',
        /* The organization's initials are Console's, so a blank square holds their place. */
        icon: <span className="aui-store-icon" data-size="sm" aria-hidden="true" />,
      }
    case 'store':
      return { label: chosen.name, icon: <StoreIcon kind={chosen.host} name={chosen.name} /> }
  }
}

/* Apply link safety before handing the address to an app's router. */
function NavLink({
  item,
  current,
  Link,
  ...rest
}: {
  readonly item: FrameNavItem
  readonly current: boolean
  readonly Link: ArchwayShellLink
} & Omit<ArchwayShellLinkProps, 'href'>) {
  return (
    <Link
      aria-label={item.countLoading ? item.label + ', count loading' : undefined}
      {...rest}
      href={safeShellHref(item.href)}
      aria-current={current ? 'page' : undefined}
    >
      {item.icon ? <Glyph name={item.icon} /> : null}
      <span className="aui-frame-menu__label" title={item.label}>
        {item.label}
      </span>
      <Count
        label={item.countLabel}
        value={item.count}
        atLeast={item.countAtLeast}
        showZero={item.showZero}
        loading={item.countLoading}
      />
    </Link>
  )
}

type MenuNav = Extract<FrameNav, { kind: 'menu' }>

/* The pages the menu lists below an entry now. */
function openPages(item: FrameNavItem, currentId: string | undefined): readonly FrameNavPage[] {
  const pages = item.pages ?? []
  const open = currentId === item.id || pages.some((page) => page.id === currentId)
  return open ? pages : []
}

function ColumnMenu({
  approvals,
  nav,
  label,
  Link,
}: {
  readonly nav: MenuNav
  readonly approvals?: AppFrameProps['approvals']
  readonly label: string
  readonly Link: ArchwayShellLink
}) {
  const id = useId()
  const link = (item: FrameNavItem, className: string) => (
    <NavLink item={item} current={item.id === nav.currentId} Link={Link} className={className} />
  )
  return (
    <nav aria-label={label} className="aui-frame__menu">
      {nav.back ? (
        <Link className="aui-frame__item aui-frame__return" href={safeShellHref(nav.back.href)}>
          <Glyph name="chevron-left" />
          <span className="aui-frame-menu__label">{nav.back.label}</span>
        </Link>
      ) : null}
      {nav.groups.map((group, index) => (
        <div
          key={group.label ?? index}
          className="aui-frame__group"
          role={group.label ? 'group' : undefined}
          aria-labelledby={group.label ? `${id}-${index}` : undefined}
        >
          {group.label ? (
            <p id={`${id}-${index}`} className="aui-frame__group-label">
              {group.label}
            </p>
          ) : null}
          <ul className="aui-frame__items">
            {group.items.map((item) => {
              const pages = openPages(item, nav.currentId)
              return (
                <li key={item.id}>
                  {link(item, 'aui-frame__item')}
                  {pages.length > 0 ? (
                    <ul className="aui-frame__items aui-frame__item-pages">
                      {pages.map((page) => (
                        <li key={page.id}>{link(page, 'aui-frame__item aui-frame__item-page')}</li>
                      ))}
                    </ul>
                  ) : null}
                </li>
              )
            })}
          </ul>
        </div>
      ))}
      {approvals ? (
        <Link href={safeShellHref(approvals.href)} className="aui-frame__item">
          <Glyph name="check" />
          <span className="aui-frame-menu__label">Approvals</span>
          <Count
            label={approvals.countLabel}
            value={approvals.count}
            atLeast={approvals.countAtLeast}
          />
        </Link>
      ) : null}
      {!nav.back && nav.settings
        ? link({ icon: 'gear', ...nav.settings }, 'aui-frame__item aui-frame__settings')
        : null}
    </nav>
  )
}

function PageTabs({
  tabs,
  label,
  Link,
}: {
  readonly tabs: FrameTabs
  readonly label: string
  readonly Link: ArchwayShellLink
}) {
  const row = useRef<HTMLElement>(null)
  /* On a phone the row scrolls sideways, so bring the current tab into it. */
  useEffect(() => {
    const current = row.current?.querySelector<HTMLElement>('[aria-current]')
    if (!row.current || !current) return
    /* A tab wider than the row shows its start. */
    const room = Math.max(0, row.current.clientWidth - current.offsetWidth)
    row.current.scrollLeft = current.offsetLeft - room / 2
  }, [tabs.currentId])
  return (
    <nav ref={row} aria-label={label} className="aui-frame__page-tabs">
      {tabs.pages.map((page) => (
        <NavLink
          key={page.id}
          item={page}
          current={page.id === tabs.currentId}
          Link={Link}
          className="aui-frame__page-tab"
        />
      ))}
    </nav>
  )
}

const PHONE_QUERY = 'not all and (min-width: 48rem)'

function subscribePhone(onChange: () => void) {
  const query = window.matchMedia(PHONE_QUERY)
  query.addEventListener('change', onChange)
  return () => query.removeEventListener('change', onChange)
}

const readPhone = () => window.matchMedia(PHONE_QUERY).matches
const subscribeNothing = () => () => {}

/* Decided when the panel opens. Changing it while open would remount the app's content. */
function useModalWhileOpen(open: boolean): boolean {
  const phone = useSyncExternalStore(subscribePhone, readPhone, () => false)
  const hydrated = useSyncExternalStore(
    subscribeNothing,
    () => true,
    () => false
  )
  const [modal, setModal] = useState<boolean | null>(null)
  if (!open && modal !== null) setModal(null)
  if (open && modal === null && hydrated) setModal(phone)
  return modal ?? false
}

function isShown(element: Element | null): element is HTMLElement {
  return (
    element instanceof HTMLElement &&
    element !== document.body &&
    element.getClientRects().length > 0
  )
}

function AssistantPanel({
  id,
  assistant,
  open,
  onOpenChange,
  openerRef,
  toggleRefs,
}: {
  readonly id: string
  readonly assistant: FrameAssistant
  readonly open: boolean
  readonly onOpenChange: (open: boolean) => void
  readonly openerRef: RefObject<Element | null>
  readonly toggleRefs: readonly RefObject<HTMLButtonElement | null>[]
}) {
  const modal = useModalWhileOpen(open)
  const panel = useRef<HTMLDivElement>(null)
  const ask = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const form = event.currentTarget
    const question = new FormData(form).get('question')
    if (typeof question !== 'string' || !question.trim()) return
    assistant.ask?.onAsk(question.trim())
    form.reset()
  }
  return (
    <div id={id} className="aui-frame__assistant">
      <Dialog.Root open={open} onOpenChange={onOpenChange} modal={modal}>
        <Dialog.Overlay className="aui-frame__scrim" />
        <Dialog.Content
          ref={panel}
          className="aui-frame__sheet"
          aria-modal={modal || undefined}
          {...(assistant.context ? {} : { 'aria-describedby': undefined })}
          onOpenAutoFocus={() => {
            openerRef.current ??= document.activeElement
          }}
          onCloseAutoFocus={(event) => {
            event.preventDefault()
            const from = openerRef.current
            openerRef.current = null
            /* Leave focus alone when the person has already moved it elsewhere. */
            if (document.activeElement && document.activeElement !== document.body) return
            /* CSS hides one of the two assistant buttons, so take the first that is on screen. */
            const targets = [from, ...toggleRefs.map((ref) => ref.current)]
            targets.find(isShown)?.focus()
          }}
          onInteractOutside={(event) => {
            if (!modal) event.preventDefault()
          }}
          onEscapeKeyDown={(event) => {
            const target = event.target as Element
            const ours =
              panel.current?.contains(target) || target.getAttribute('aria-controls') === id
            if (!modal && !ours) event.preventDefault()
          }}
        >
          {/* Radix loops Tab even when not modal, which would shut the keyboard out of the page. */}
          <div
            className="aui-frame__sheet-keys"
            onKeyDown={(event) => {
              if (!modal && event.key === 'Tab') event.stopPropagation()
            }}
          >
            <div className="aui-frame__sheet-head">
              <AssistantBadge size={20} decorative />
              <div className="aui-frame__sheet-who">
                <Dialog.Title className="aui-frame__sheet-name">{assistant.name}</Dialog.Title>
                {assistant.context ? (
                  <Dialog.Description className="aui-frame__sheet-context">
                    {assistant.context}
                  </Dialog.Description>
                ) : null}
              </div>
              <Dialog.Close
                className="aui-frame__icon-button"
                aria-label={`Close ${assistant.name}`}
              >
                <Glyph name="close" />
              </Dialog.Close>
            </div>
            <div className="aui-frame__sheet-body">{assistant.content}</div>
            {assistant.ask ? (
              <form className="aui-frame__ask" onSubmit={ask}>
                <input
                  name="question"
                  className="aui-frame__ask-input"
                  aria-label={assistant.ask.placeholder}
                  placeholder={assistant.ask.placeholder}
                  autoComplete="off"
                />
                <button type="submit" className="aui-frame__ask-send">
                  Ask
                </button>
              </form>
            ) : null}
          </div>
        </Dialog.Content>
      </Dialog.Root>
    </div>
  )
}

function AccountMenu({
  account,
  mySettings,
  Link,
  defaultOpen,
}: {
  readonly account: FrameAccount
  readonly mySettings: string | undefined
  readonly Link: ArchwayShellLink
  readonly defaultOpen: boolean
}) {
  /* An open menu keeps the rows it opened with, so none moves under a pointer. */
  const now = { mySettings, items: account.items }
  const [opened, setOpened] = useState(defaultOpen ? now : null)
  const settings = opened ? opened.mySettings : mySettings
  const shown = opened?.items ?? account.items
  const rows = shown.map((entry, place) => {
    const shares = (item: FrameAction) => item.label === entry.label
    // Rows with one name cannot be told apart, so each keeps the action it opened with.
    if (shown.filter(shares).length > 1 || account.items.filter(shares).length > 1)
      return { place, personal: entry.personal, entry }
    const same = account.items.find(shares)
    const candidate = account.items[place]
    // A row that moved already belongs to its original label.
    const renamed =
      shown.length === account.items.length &&
      !same &&
      !shown.some((original) => original.label === candidate.label) &&
      account.items.filter((item) => item.label === candidate.label).length === 1
    return { place, personal: entry.personal, entry: same ?? (renamed ? candidate : entry) }
  })
  const own = rows.filter((row) => row.personal)
  const others = rows.filter((row) => !row.personal)
  const rowOf = ({ place, entry }: (typeof rows)[number]) => {
    const row = (
      <>
        {entry.icon ? <Glyph name={entry.icon} /> : null}
        <span className="aui-frame-menu__label">{entry.label}</span>
        {entry.shortcut ? <kbd aria-hidden="true">{entry.shortcut}</kbd> : null}
      </>
    )
    return entry.href === undefined ? (
      <DropdownMenu.Item
        key={place}
        className="aui-frame-menu__row"
        aria-keyshortcuts={entry.shortcut}
        onSelect={entry.onSelect}
      >
        {row}
      </DropdownMenu.Item>
    ) : (
      <DropdownMenu.Item key={place} asChild>
        <Link
          href={safeShellHref(entry.href)}
          className="aui-frame-menu__row"
          aria-keyshortcuts={entry.shortcut}
        >
          {row}
        </Link>
      </DropdownMenu.Item>
    )
  }
  const label = account.status ? `${account.name}, ${account.status.label}` : account.name
  const initials = (
    <>
      {initialsOf(account.name)}
      {account.status && (
        <span className="aui-frame__status" aria-hidden="true" data-tone={account.status.tone} />
      )}
    </>
  )
  if (rows.length === 0 && settings === undefined && !account.theme)
    return (
      <span className="aui-frame__person" role="img" aria-label={label}>
        {initials}
      </span>
    )
  return (
    <DropdownMenu.Root
      defaultOpen={defaultOpen}
      onOpenChange={(open) => setOpened(open ? now : null)}
    >
      <DropdownMenu.Trigger asChild>
        <button type="button" className="aui-frame__person" aria-label={`Account, ${label}`}>
          {initials}
        </button>
      </DropdownMenu.Trigger>
      <DropdownMenu.Content
        className="aui-frame-menu aui-frame-account"
        align="end"
        sideOffset={6}
        aria-label={`Account, ${account.name}`}
        collisionPadding={8}
      >
        <DropdownMenu.Label className="aui-frame-account__name">
          {account.name}
          {account.email ? <span>{account.email}</span> : null}
          {account.status && <span>{account.status.label}</span>}
        </DropdownMenu.Label>
        {settings === undefined ? null : (
          <DropdownMenu.Item asChild>
            <Link href={safeShellHref(settings)} className="aui-frame-menu__row">
              <Glyph name="contact" />
              <span className="aui-frame-menu__label">My settings</span>
            </Link>
          </DropdownMenu.Item>
        )}
        {own.map(rowOf)}
        {account.theme ? (
          <DropdownMenu.RadioGroup
            aria-label="Theme"
            className="aui-frame-account__theme"
            value={account.theme.value}
          >
            <span aria-hidden="true">Theme</span>
            <span className="aui-frame-account__modes" role="presentation">
              {(['light', 'dark', 'auto'] as const).map((value) => (
                <DropdownMenu.RadioItem
                  className="aui-frame-account__mode"
                  key={value}
                  value={value}
                  onSelect={(event) => {
                    event.preventDefault()
                    account.theme?.onChange(value)
                  }}
                >
                  {value[0].toUpperCase() + value.slice(1)}
                </DropdownMenu.RadioItem>
              ))}
            </span>
          </DropdownMenu.RadioGroup>
        ) : null}
        {others.length > 0 && (settings !== undefined || own.length > 0 || account.theme) ? (
          <DropdownMenu.Separator className="aui-frame-menu__sep" />
        ) : null}
        {others.map(rowOf)}
      </DropdownMenu.Content>
    </DropdownMenu.Root>
  )
}

type PickerName = 'menu' | 'org' | 'apps' | 'store'
type Picker =
  | PickerName
  | {
      readonly key: string
      readonly from?: string
      readonly orgId?: string
    }
const PICKER_NAMES = {
  menu: 'Menu',
  org: 'Change organization',
  apps: 'Change app',
  store: 'Change store',
}
const ORG_MENU = 'Organization menu'

/* Each change button has its own tab stop. The adjacent name always keeps its link. */
interface BarPart {
  kind: Exclude<PickerName, 'menu'>
  label: string
  icon: ReactNode
  href?: string
  canChange: boolean
  linksOnly?: boolean
}

function Place({
  part,
  Link,
  current,
  show,
  mobileMenu = false,
}: {
  part: BarPart
  Link: ArchwayShellLink
  current: Picker | null
  show: (name: PickerName, button: HTMLButtonElement) => void
  mobileMenu?: boolean
}) {
  const { kind, label, icon, href, canChange, linksOnly } = part
  const content = (
    <>
      {mobileMenu ? <span className="aui-frame-picker__icon">{icon}</span> : icon}
      <span className="aui-frame-menu__label" title={label}>
        {label}
        {mobileMenu ? (
          <small>{kind === 'org' ? 'Organization' : kind === 'apps' ? 'App' : 'Store'}</small>
        ) : null}
      </span>
    </>
  )
  const change = canChange ? (
    <button
      className="aui-frame__change"
      type="button"
      aria-label={linksOnly ? ORG_MENU : PICKER_NAMES[kind]}
      aria-expanded={current === kind}
      aria-haspopup="dialog"
      onClick={(event) => show(kind, event.currentTarget)}
    >
      {mobileMenu ? linksOnly ? 'Menu' : 'Change' : <Glyph name="chevron-down" />}
    </button>
  ) : null
  return (
    <div className={`aui-frame__place aui-frame__${kind}`} data-part={kind}>
      {href ? (
        <Link className="aui-frame__name" href={safeShellHref(href)}>
          {content}
        </Link>
      ) : (
        <span className="aui-frame__name">{content}</span>
      )}
      {change}
    </div>
  )
}

function AppChoices({
  hideUnreadText,
  answer,
  appSlug,
  Link,
  match,
}: {
  hideUnreadText?: boolean
  answer: FrameConsole
  appSlug: string | null
  Link: ArchwayShellLink
  match: (name: string) => boolean
}) {
  const { apps, links, attention } = answer
  const results = apps.filter((app) => match(app.name))
  return (
    <>
      <div className="aui-frame-picker__apps">
        {results.length === 0 ? <p role="status">No apps found</p> : null}
        {APP_GROUPS.map(([group, label]) => {
          const members = results.filter((app) => app.group === group)
          return members.length ? (
            <div key={group} role="group" aria-label={label}>
              <p className="aui-frame-menu__heading">{label}</p>
              {members.map((app) => {
                const count = attention.byApp[app.slug]
                const incomplete = attention.incomplete.includes(app.slug)
                return (
                  <Link
                    key={app.slug}
                    className="aui-frame-menu__row"
                    aria-current={appSlug === app.slug ? 'true' : undefined}
                    href={safeShellHref(app.url)}
                  >
                    <AppIcon slug={app.slug} size="sm" />
                    <span className="aui-frame-menu__label">{app.name}</span>
                    {count ? (
                      <>
                        <Count value={count} atLeast={incomplete} />
                        <span className="aui-frame-sr">need attention</span>
                      </>
                    ) : incomplete && !hideUnreadText ? (
                      <span className="aui-frame-menu__detail">Not read</span>
                    ) : null}
                  </Link>
                )
              })}
            </div>
          ) : null
        })}
      </div>
      <div className="aui-frame-picker__footer">
        <Link className="aui-frame-menu__row" href={safeShellHref(links.home)}>
          <Glyph name="home" />
          Console home
        </Link>
        {links.turnOnApp ? (
          <Link className="aui-frame-button" href={safeShellHref(links.turnOnApp)}>
            Turn on an app
          </Link>
        ) : null}
      </div>
    </>
  )
}

type OrganizationLink = readonly [
  href: string | null | undefined,
  label: string,
  icon: FrameIconName,
]

function OrganizationChoices({
  hideUnreadText,
  answer,
  destinations,
  Link,
  match,
  choose,
}: {
  hideUnreadText?: boolean
  answer: FrameConsole
  destinations: readonly OrganizationLink[]
  Link: ArchwayShellLink
  match: (name: string) => boolean
  choose: ((id: string) => void) | undefined
}) {
  const { org, otherOrgs, links, attention } = answer
  const results = choose ? [org, ...otherOrgs].filter((item) => match(item.name)) : []
  return (
    <>
      {choose ? (
        <div className="aui-frame-picker__options">
          {results.length === 0 ? <p role="status">No organizations found</p> : null}
          {results.map((item) => (
            <button
              key={item.id}
              type="button"
              className="aui-frame-menu__row"
              aria-current={item.id === org.id ? 'true' : undefined}
              onClick={() => choose(item.id)}
            >
              <StoreIcon kind="organization" name={item.name} size="md" />
              <span className="aui-frame-menu__text">
                {item.name}
                <span className="aui-frame-menu__detail">{item.role}</span>
              </span>
              {item.id === org.id ? <Glyph name="check" /> : null}
            </button>
          ))}
        </div>
      ) : null}
      <div className="aui-frame-picker__links">
        {links.home ? (
          <Link className="aui-frame-menu__row" href={safeShellHref(links.home)}>
            <Glyph name="home" />
            {org.name} home
          </Link>
        ) : null}
        {links.attention ? (
          <Link
            href={safeShellHref(links.attention)}
            className="aui-frame-menu__row aui-frame-panel__attention"
            data-waiting={attention.total > 0 ? 'true' : undefined}
          >
            <AttentionRow
              attention={attention}
              uncounted={!hideUnreadText && noCountsYet(answer)}
            />
          </Link>
        ) : null}
        {destinations.map(([href, label, icon]) =>
          href ? (
            <Link key={label} className="aui-frame-menu__row" href={safeShellHref(href)}>
              <Glyph name={icon} />
              {label}
            </Link>
          ) : null
        )}
      </div>
    </>
  )
}

/* Keep native Tab order for links and buttons, and let arrows traverse the filtered choices. */
function movePickerFocus(event: KeyboardEvent<HTMLDivElement>) {
  if (event.nativeEvent.isComposing || event.nativeEvent.keyCode === 229) return
  if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp' && event.key !== 'Enter') return
  const target = event.target
  if (event.key === 'Enter') {
    if (!(target instanceof HTMLInputElement)) return
    event.preventDefault()
    if (!target.value.trim()) return
  }
  const rows = Array.from(
    event.currentTarget.querySelectorAll<HTMLElement>(
      'a[href],button:not(:disabled):not([data-close])'
    )
  ).filter(isShown)
  if (!rows.length) return
  if (event.key === 'Enter') {
    const first = rows.find((row) =>
      row.closest('.aui-frame-picker__options,.aui-frame-picker__apps')
    )
    first?.click()
    return
  }
  event.preventDefault()
  const index = rows.indexOf(target as HTMLElement)
  const next = event.key === 'ArrowDown' ? index + 1 : index <= 0 ? rows.length - 1 : index - 1
  rows[next % rows.length].focus()
}

function StoreConfirmation({
  menu,
  target,
  close,
}: {
  menu: StoreMenu
  target: StoreOption
  close: () => void
}) {
  const [state, setState] = useState<'ready' | 'saving' | 'failed'>('ready')
  const mounted = useRef(false)
  useEffect(() => {
    mounted.current = true
    return () => {
      mounted.current = false
    }
  }, [])
  // A successful save may clear the dirty flag before its promise resolves.
  useEffect(() => {
    if (!menu.draft && state !== 'saving') close()
  }, [menu.draft, state, close])
  const save = async () => {
    if (state === 'saving' || !menu.draft) return
    setState('saving')
    try {
      await menu.draft.save()
    } catch {
      setState('failed')
      return
    }
    if (!mounted.current) return
    close()
    menu.onChoose(target.choice)
  }
  return (
    <>
      <Dialog.Title>Change to {target.label}?</Dialog.Title>
      <Dialog.Description>{menu.draft?.message ?? 'Saving the draft…'}</Dialog.Description>
      {state === 'failed' ? (
        <p role="alert">The draft could not be saved. You are still in the same store.</p>
      ) : null}
      <div className="aui-frame__actions" ref={watchButtonGroup}>
        <Dialog.Close className="aui-frame-button" disabled={state === 'saving'}>
          Stay here
        </Dialog.Close>
        <button
          type="button"
          className="aui-frame-button aui-frame-button--primary"
          onClick={save}
          disabled={state === 'saving'}
        >
          {state === 'saving' ? 'Saving…' : 'Keep draft and change'}
        </button>
      </div>
    </>
  )
}

/** One full-width bar above the app navigation and the current page. */
export function AppFrame(props: AppFrameProps) {
  return (
    <PageLinkContext.Provider value={props.LinkComponent}>
      <FrameLayout {...props} />
    </PageLinkContext.Provider>
  )
}

function FrameLayout(props: AppFrameProps) {
  const {
    appSlug,
    appName,
    console: source,
    nav,
    store,
    tabs,
    search,
    assistant,
    approvals,
    account,
    defaultOpen,
    mode,
    mainId = 'main-content',
    children,
  } = props
  const answer = typeof source === 'string' ? null : source
  const Link = props.LinkComponent ?? DefaultAnchor
  const [page, setPage] = useState<PageOverrides | null>(null)
  const [slots, setSlots] = useState<FrameSlots | null>(null)
  const titleRow = useRef<HTMLDivElement>(null)
  const titleGroup = useRef<HTMLDivElement>(null)
  const title = page?.title ?? props.title
  const actions = page?.hasActions ? undefined : props.actions
  const backLink =
    page?.back === null
      ? undefined
      : (page?.back ?? props.back ?? (nav.kind === 'list' ? nav.back : undefined))
  const detail = Boolean(backLink)
  const hasNav = nav.kind === 'list' || Boolean(nav.groups.length || nav.settings || nav.back)
  const control = store?.kind === 'menu' ? store : undefined
  const stores = answer?.stores ?? control?.stores
  const options = control && stores ? storeOptions(control, stores, answer, appSlug) : []
  const chosen = control ? choiceKey(control.chosen) : undefined
  const listed = options.find((option) => option.key === chosen)
  const shown = listed
    ? { label: listed.label, icon: <StoreIcon {...listed.icon} /> }
    : control
      ? appChoice(control)
      : store?.kind === 'fixed'
        ? { label: store.name, icon: <StoreIcon kind={store.host} name={store.name} /> }
        : undefined
  const canStore =
    !detail &&
    options.some((option) => (!option.off || option.disabledReason) && option.key !== chosen)
  const orgName = answer?.org.name ?? props.organizationName
  const canSwitchOrg = Boolean(props.onSwitchOrg && answer?.otherOrgs.length)
  const links = answer?.links
  const destinations: readonly OrganizationLink[] = links
    ? [
        [stores?.length || links.orgSettings ? links.stores : null, 'Stores', 'store'],
        [links.orgSettings, 'Organization settings', 'gear'],
        [links.people, 'People', 'people'],
        [links.invite, 'Invite people', 'contact'],
        [links.newOrg, 'New organization', 'building'],
        [account ? null : links.mySettings, 'My settings', 'people'],
        [canStore ? null : links.addStore, 'Add a store', 'store'],
      ]
    : []
  const org: BarPart | undefined =
    orgName || source !== 'none'
      ? {
          kind: 'org',
          label: orgName ?? (source === 'loading' ? LOADING : UNAVAILABLE),
          icon: (
            <span className="aui-frame__mark">
              <ArchwayMark size={20} />
            </span>
          ),
          href: answer?.links.home,
          canChange: Boolean(
            canSwitchOrg || links?.attention || destinations.some(([href]) => href)
          ),
          linksOnly: !canSwitchOrg,
        }
      : undefined
  const first =
    nav.kind === 'menu' ? (nav.back?.href ?? nav.groups[0]?.items[0]?.href) : nav.back.href
  const app: BarPart = {
    kind: 'apps',
    label: appName,
    icon: appSlug ? <AppIcon slug={appSlug} size="sm" /> : <Glyph name="home" />,
    href:
      props.appHome ??
      (appSlug === null
        ? answer?.links.home
        : answer?.apps.find((item) => item.slug === appSlug)?.url) ??
      first,
    canChange: Boolean(
      answer?.apps.some((item) => item.slug !== appSlug) || answer?.links.turnOnApp
    ),
  }
  const scope: BarPart | undefined = shown
    ? {
        kind: 'store',
        label: control && stores && !options.length ? 'No stores' : shown.label,
        icon: shown.icon,
        canChange: canStore,
      }
    : undefined
  const [picker, setPicker] = useState<Picker | null>(() => {
    const target =
      control?.draft && control.confirmId && canStore
        ? options.find(
            (option) =>
              !option.off &&
              option.key !== chosen &&
              option.choice.kind === 'store' &&
              option.choice.id === control.confirmId
          )
        : undefined
    if (target) return { key: target.key, from: chosen, orgId: answer?.org.id }
    if (
      defaultOpen === 'menu' ||
      (defaultOpen === 'org' && org?.canChange) ||
      (defaultOpen === 'apps' && app.canChange) ||
      (defaultOpen === 'store' && canStore)
    )
      return defaultOpen
    return null
  })
  const [query, setQuery] = useState('')
  const opener = useRef<HTMLButtonElement | null>(null)
  const container = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    if (container.current && titleRow.current && titleGroup.current) {
      setSlots({
        frame: container.current,
        titleRow: titleRow.current,
        titleGroup: titleGroup.current,
        setPage,
      })
    }
  }, [])
  const show = (next: PickerName, button: HTMLButtonElement) => {
    if (!picker) opener.current = button
    setQuery('')
    setPicker(next)
  }
  const close = () => {
    setPicker(null)
    setQuery('')
  }
  const part = (item: BarPart | undefined, mobileMenu = false) =>
    item ? (
      <Place part={item} Link={Link} current={picker} show={show} mobileMenu={mobileMenu} />
    ) : null
  const chooseStore = (option: StoreOption) => {
    if (!control || option.off) return
    if (option.key === chosen) {
      close()
      return
    }
    if (control.draft) {
      setPicker({ key: option.key, from: chosen, orgId: answer?.org.id })
      return
    }
    close()
    control.onChoose(option.choice)
  }
  const match = (name: string) => name.toLowerCase().includes(query.trim().toLowerCase())
  const matches = options.filter((item) => match(item.label))
  const pending = typeof picker === 'object' ? picker : null
  const confirm =
    pending && pending.from === chosen && pending.orgId === answer?.org.id && canStore
      ? options.find((option) => option.key === pending.key && !option.off)
      : null
  // A refreshed answer can withdraw a choice while its dialog is open.
  if (
    (pending && !confirm) ||
    (picker === 'store' && !canStore) ||
    (picker === 'apps' && !app.canChange) ||
    (picker === 'org' && !org?.canChange)
  ) {
    close()
  }
  const finder =
    picker === 'apps'
      ? 'Find an app'
      : picker === 'store'
        ? 'Find a store'
        : picker === 'org' && canSwitchOrg && answer && answer.otherOrgs.length >= 7
          ? 'Find an organization'
          : null
  const dialog = useRef<HTMLDivElement>(null)
  const focusPicker = () => {
    const content = dialog.current
    const first = content?.querySelector<HTMLElement>(
      'input,button:not([data-close]):not(:disabled),a[href]'
    )
    const focusTarget = first ?? content
    focusTarget?.focus()
  }
  // Moving from the phone menu into a picker reuses the same open dialog.
  useEffect(() => {
    if (picker) focusPicker()
  }, [picker])
  const assistantId = useId()
  const [ownOpen, setOwnOpen] = useState(defaultOpen === 'assistant')
  const open = assistant !== undefined && (assistant.open ?? ownOpen)
  const openerRef = useRef<Element | null>(null)
  const assistantButton = useRef<HTMLButtonElement>(null)
  const setOpen = (next: boolean) => {
    if (assistant?.open === undefined) setOwnOpen(next)
    assistant?.onOpenChange?.(next)
  }
  const ask = assistant?.ask
    ? (question: string) => {
        openerRef.current = container.current?.querySelector('.aui-frame__search') ?? null
        setOpen(true)
        if (question) assistant.ask?.onAsk(question)
      }
    : undefined

  return (
    <div
      ref={container}
      className="aui-frame"
      data-nav={hasNav ? nav.kind : 'empty'}
      data-page={detail ? 'detail' : 'list'}
      data-place={appSlug === null ? 'home' : 'app'}
      data-console={typeof source === 'string' ? source : 'ready'}
      data-assistant={open ? 'open' : undefined}
      data-keep-primary={props.keepPrimaryOnPanel || undefined}
      {...themeAttrs(mode)}
    >
      <a className="aui-frame__skip" href={safeShellHref(`#${mainId}`)}>
        Skip to main content
      </a>
      <header className="aui-frame__bar">
        <button
          type="button"
          className="aui-frame__phone-menu"
          aria-label="Open menu"
          aria-haspopup="dialog"
          aria-expanded={picker === 'menu'}
          onClick={(event) => show('menu', event.currentTarget)}
        >
          <Glyph name="menu" />
        </button>
        {part(org)}
        {part(app)}
        {part(scope)}
        {control?.summary && scope ? (
          <span className="aui-frame__summary">{control.summary}</span>
        ) : null}
        <div className="aui-frame__tools">
          {search ? (
            <FrameSearchControl
              search={search}
              appName={appName}
              contextKey={JSON.stringify([
                appSlug,
                appName,
                typeof source === 'string' ? source : source.org.id,
                chosen ?? (store?.kind === 'fixed' ? store.name : null),
              ])}
              defaultOpen={defaultOpen === 'search'}
              onAsk={ask}
              disabled={picker !== null}
            />
          ) : null}
          {assistant ? (
            <button
              ref={assistantButton}
              type="button"
              className="aui-frame__assistant-button"
              aria-expanded={open}
              aria-controls={assistantId}
              aria-label={assistant.name}
              onClick={(event) => {
                if (!open) openerRef.current = event.currentTarget
                setOpen(!open)
              }}
            >
              <AssistantBadge decorative />
              <span className="aui-frame__assistant-name">{assistant.name}</span>
            </button>
          ) : null}
          {account ? (
            <AccountMenu
              account={account}
              mySettings={answer?.links.mySettings}
              Link={Link}
              defaultOpen={defaultOpen === 'account'}
            />
          ) : null}
        </div>
      </header>
      {hasNav ? (
        <div className="aui-frame__column">
          {nav.kind === 'menu' ? (
            <ColumnMenu nav={nav} label={appName} Link={Link} />
          ) : (
            <nav aria-label={nav.label ?? nav.back.label} className="aui-frame__list">
              <div className="aui-frame__list-head">
                <Link href={safeShellHref(nav.back.href)} className="aui-frame__list-back">
                  <Glyph name="chevron-left" />
                  <span>{nav.back.label}</span>
                  <Count
                    label={nav.back.countLabel}
                    value={nav.back.count}
                    atLeast={nav.back.countAtLeast}
                  />
                </Link>
                {nav.search ? (
                  <ActionControl
                    action={nav.search}
                    Link={Link}
                    className="aui-frame__icon-button"
                    label={nav.search.label}
                  >
                    <Glyph name="search" />
                  </ActionControl>
                ) : null}
              </div>
              <div className="aui-frame__list-body">{nav.children}</div>
            </nav>
          )}
        </div>
      ) : null}
      <main id={mainId} tabIndex={-1} className="aui-frame__main">
        <div className="aui-frame__heading">
          <div className="aui-frame__page" ref={titleRow}>
            {backLink ? (
              <Link href={safeShellHref(backLink.href)} className="aui-frame__back">
                <Glyph name="chevron-left" />
                <span className="aui-frame__back-label">{backLink.label}</span>
              </Link>
            ) : null}
            <div ref={titleGroup} className="aui-frame__title-group">
              <h1 className="aui-frame__title">{title}</h1>
              {!page?.hasTitleBadge && props.titleBadge}
            </div>
            {actions &&
            (actions.primary || actions.secondary?.length || hasActionContent(actions.content)) ? (
              <div className="aui-frame__actions" ref={watchButtonGroup}>
                {actions.content}
                {actions.secondary?.map((action) => (
                  <ActionControl
                    key={action.label}
                    action={action}
                    Link={Link}
                    className="aui-frame-button"
                  />
                ))}
                {actions.primary ? (
                  <ActionControl
                    action={actions.primary}
                    Link={Link}
                    className="aui-frame-button aui-frame-button--primary"
                  />
                ) : null}
              </div>
            ) : null}
          </div>
        </div>
        {source === 'unavailable' ? (
          <div className="aui-frame__notice" role="status">
            <Glyph name="warning" />
            <span>
              <strong>Console is not answering.</strong> You can keep working here. You cannot
              change organization or app until it is back.
            </span>
            {props.onRetryConsole ? (
              <button type="button" className="aui-frame-button" onClick={props.onRetryConsole}>
                Try again
              </button>
            ) : null}
          </div>
        ) : null}
        {props.notice ? (
          <div className="aui-frame__notice" role="status">
            <span>{props.notice.text}</span>
            {props.notice.action && (
              <button
                className="aui-frame-button"
                type="button"
                disabled={props.notice.action.disabled}
                onClick={props.notice.action.onSelect}
              >
                {props.notice.action.label}
              </button>
            )}
          </div>
        ) : null}
        {tabs?.pages.length ? <PageTabs tabs={tabs} label={`${title} pages`} Link={Link} /> : null}
        <FrameContext.Provider value={slots}>{children}</FrameContext.Provider>
      </main>
      {props.panel}
      {assistant ? (
        <AssistantPanel
          id={assistantId}
          assistant={assistant}
          open={open}
          onOpenChange={setOpen}
          openerRef={openerRef}
          toggleRefs={[assistantButton]}
        />
      ) : null}

      <Dialog.Root
        open={picker !== null}
        onOpenChange={(next) => {
          if (!next) close()
        }}
      >
        <Dialog.Overlay
          className="aui-frame-picker__overlay"
          data-confirm={confirm ? 'true' : undefined}
        />
        <Dialog.Content
          className="aui-frame-picker"
          aria-modal="true"
          ref={dialog}
          data-picker={confirm ? 'confirm' : picker}
          {...(confirm ? {} : { 'aria-describedby': undefined })}
          onOpenAutoFocus={(event) => {
            event.preventDefault()
            focusPicker()
          }}
          onCloseAutoFocus={(event) => {
            event.preventDefault()
            const triggers = container.current?.querySelectorAll<HTMLElement>(
              '.aui-frame__phone-menu,.aui-frame__change,.aui-frame__main'
            )
            const fallback = Array.from(triggers ?? []).find(isShown)
            const from = opener.current
            opener.current = null
            const destination = isShown(from) ? from : fallback
            destination?.focus()
          }}
          onKeyDown={movePickerFocus}
          onClick={(event) => {
            if ((event.target as Element).closest('a')) close()
          }}
        >
          {confirm && control ? (
            <StoreConfirmation target={confirm} menu={control} close={close} />
          ) : null}
          {typeof picker === 'string' ? (
            <>
              <div
                className="aui-frame-picker__head"
                data-bare={picker === 'org' && !finder ? '' : undefined}
              >
                <Dialog.Title className="aui-frame-picker__title">
                  {picker === 'org' && !canSwitchOrg ? ORG_MENU : PICKER_NAMES[picker]}
                </Dialog.Title>
                {finder ? (
                  <>
                    <Glyph name="search" />
                    <input
                      className="aui-frame-picker__find"
                      aria-label={finder}
                      placeholder={finder}
                      autoComplete="off"
                      value={query}
                      onChange={(event) => setQuery(event.currentTarget.value)}
                    />
                  </>
                ) : null}
                <Dialog.Close className="aui-frame__icon-button" data-close="" aria-label="Close">
                  <Glyph name="close" />
                </Dialog.Close>
              </div>
              {picker === 'menu' ? (
                <>
                  <div className="aui-frame-picker__places">
                    {part(org, true)}
                    {part(app, true)}
                    {part(scope, true)}
                  </div>
                  {nav.kind === 'menu' ? (
                    <ColumnMenu nav={nav} label={appName} Link={Link} approvals={approvals} />
                  ) : (
                    <ColumnMenu
                      nav={{ kind: 'menu', groups: [], back: nav.back }}
                      label={appName}
                      Link={Link}
                      approvals={approvals}
                    />
                  )}
                </>
              ) : null}
              {picker === 'org' && answer ? (
                <OrganizationChoices
                  hideUnreadText={props.hideUnreadText}
                  answer={answer}
                  destinations={destinations}
                  Link={Link}
                  match={match}
                  choose={
                    canSwitchOrg
                      ? (id) => {
                          close()
                          if (id !== answer.org.id) props.onSwitchOrg?.(id)
                        }
                      : undefined
                  }
                />
              ) : null}
              {picker === 'apps' && answer ? (
                <AppChoices
                  hideUnreadText={props.hideUnreadText}
                  answer={answer}
                  Link={Link}
                  appSlug={appSlug}
                  match={match}
                />
              ) : null}
              {picker === 'store' ? (
                <>
                  <div className="aui-frame-picker__options">
                    {matches.length === 0 ? <p role="status">No stores found</p> : null}
                    {matches.map((option) => (
                      <button
                        key={option.key}
                        type="button"
                        className="aui-frame-menu__row"
                        disabled={option.off}
                        aria-current={option.key === chosen ? 'true' : undefined}
                        onClick={() => chooseStore(option)}
                      >
                        <StoreIcon {...option.icon} size="md" />
                        <span className="aui-frame-menu__text">
                          {option.label}
                          <span className="aui-frame-menu__detail">{option.detail}</span>
                        </span>
                        {option.key === chosen ? <Glyph name="check" /> : null}
                        {option.off ? (
                          <span className="aui-frame-menu__off" data-setup={option.setup}>
                            {option.disabledReason ?? 'Off'}
                          </span>
                        ) : null}
                      </button>
                    ))}
                  </div>
                  {answer?.links.addStore ? (
                    <div className="aui-frame-picker__footer">
                      <Link
                        className="aui-frame-menu__row"
                        href={safeShellHref(answer.links.addStore)}
                      >
                        <Glyph name="plus" />
                        Add a store
                      </Link>
                    </div>
                  ) : null}
                </>
              ) : null}
            </>
          ) : null}
        </Dialog.Content>
      </Dialog.Root>
    </div>
  )
}

export interface AttentionActor {
  readonly kind: 'person' | 'agent'
  readonly id: string
  readonly name: string
}

interface AttentionBase {
  readonly id: string
  /** The app's slug. */
  readonly app: string
  readonly storeId: string | null
  readonly title: string
  readonly detail?: string | undefined
  /** ISO time this started waiting. */
  readonly since: string
  /** A path inside the app's own studio, such as `/tickets/1`. It is appended to the app's url. */
  readonly link: string
  readonly actionLabel?: string | undefined
}

export type AttentionItem = AttentionBase &
  (
    | { readonly kind: 'due'; readonly due: string }
    | { readonly kind: 'problem'; readonly due?: string | undefined }
    | {
        readonly kind: 'request'
        readonly actionId: string
        readonly from: AttentionActor
        readonly due?: string | undefined
      }
    | { readonly kind: 'suggestion'; readonly actionId: string; readonly from: AttentionActor }
  )

export interface AttentionListProps {
  /** What needs a person, shown in this order. */
  readonly items: readonly AttentionItem[]
  /** Offered and never counted. Set apart above the items. */
  readonly suggestions: readonly AttentionItem[]
  /** How many things need attention. The list shows this number and never counts for itself. */
  readonly total: number
  /** Slugs of apps that could not be read in full, so the total may be too low. */
  readonly incomplete: readonly string[]
  readonly apps: readonly FrameApp[]
  readonly stores: readonly FrameStore[]
  /** ISO time to measure waiting and due times against, so server and browser agree. */
  readonly now: string
  /**
   * The item to show first and large, with the view's one primary button. An id can repeat
   * across apps and kinds. If several items still match, the first one leads.
   */
  readonly lead?: {
    readonly app: string
    readonly kind: AttentionItem['kind']
    readonly id: string
  }
  readonly heading?: string
  /** Must pass every prop to its anchor. */
  readonly LinkComponent?: ArchwayShellLink
}

const APP_NAMES = new Intl.ListFormat('en-GB')

function duration(ms: number): string {
  const minutes = Math.floor(ms / 60_000)
  if (minutes < 60) return `${minutes} min`
  const hours = Math.floor(minutes / 60)
  if (hours >= 24) return hours < 48 ? '1 day' : `${Math.floor(hours / 24)} days`
  return minutes % 60 ? `${hours} h ${minutes % 60} min` : `${hours} h`
}

function waitingFor(since: string, now: string): string | undefined {
  const ms = Date.parse(now) - Date.parse(since)
  return Number.isFinite(ms) ? duration(Math.max(0, ms)) : undefined
}

function dueNote(item: AttentionItem, now: string) {
  if (item.kind === 'suggestion' || item.due === undefined) return undefined
  const ms = Date.parse(item.due) - Date.parse(now)
  if (!Number.isFinite(ms)) return undefined
  return {
    text: ms < 0 ? `Overdue ${duration(-ms)}` : `Due in ${duration(ms)}`,
    tone: ms < 0 ? 'danger' : 'warning',
  }
}

/* Stands in for the origin of a root-relative app address. */
const ANY_ORIGIN = 'https://app.invalid'

/* The link is appended to the app's address, which may have a path of its own. */
function itemHref(link: string, app: FrameApp | undefined): string {
  if (!app || !link.startsWith('/') || /[?#]/.test(app.url)) return '#'
  if (!isSafeNavigationHref(link) || !isSafeNavigationHref(app.url)) return '#'
  const base = app.url.replace(/\/+$/, '')
  const href = `${base}${link}`
  /* Resolved as a browser would, so dot segments cannot climb out of the address. */
  const root = new URL(`${base}/`, ANY_ORIGIN)
  const target = new URL(href, ANY_ORIGIN)
  const inside = target.origin === root.origin && target.pathname.startsWith(root.pathname)
  return inside ? safeShellHref(href) : '#'
}

interface AttentionView {
  readonly item: AttentionItem
  readonly key: string
  readonly titleId: string
  readonly app: FrameApp | undefined
  readonly store: FrameStore | undefined
  readonly now: string
  readonly Link: ArchwayShellLink
}

function AttentionOpen({
  view: { item, titleId, app, Link },
  primary,
}: {
  readonly view: AttentionView
  readonly primary?: boolean
}) {
  const fallback = item.kind === 'due' || item.kind === 'problem' ? 'Open' : 'Review'
  return (
    <Link
      href={itemHref(item.link, app)}
      className={`aui-frame-button aui-attention__open${primary ? ' aui-frame-button--primary' : ''}`}
      aria-describedby={titleId}
    >
      <span className="aui-attention__open-label">{item.actionLabel ?? fallback}</span>
    </Link>
  )
}

function DueNote({ view: { item, now } }: { readonly view: AttentionView }) {
  const due = dueNote(item, now)
  return due ? (
    <span className="aui-attention__due" data-tone={due.tone}>
      {due.text}
    </span>
  ) : null
}

function AttentionStore({ view: { store } }: { readonly view: AttentionView }) {
  return (
    <span className="aui-attention__store" data-empty={store ? undefined : 'true'}>
      {store ? (
        <>
          <span className="aui-frame-sr">Store </span>
          <StoreIcon kind={store.host} name={store.name} />
          <span className="aui-attention__name" title={store.name}>
            {store.name}
          </span>
        </>
      ) : null}
    </span>
  )
}

function AttentionAvatar({
  actor,
  size = 20,
}: {
  readonly actor: AttentionActor
  readonly size?: 20 | 28
}) {
  if (actor.kind === 'agent' && (actor.id === 'assistant' || actor.name === 'Assistant')) {
    return <AssistantBadge size={size} decorative />
  }
  return (
    <span className="aui-attention__person" aria-hidden="true">
      {initialsOf(actor.name)}
    </span>
  )
}

function AttentionFrom({ view: { item } }: { readonly view: AttentionView }) {
  const from = 'from' in item ? item.from : undefined
  return (
    <span className="aui-attention__from" data-empty={from ? undefined : 'true'}>
      {from ? (
        <>
          <span className="aui-attention__word">From </span>
          <AttentionAvatar actor={from} />
          <span className="aui-attention__name" title={from.name}>
            {from.name}
          </span>
        </>
      ) : null}
    </span>
  )
}

function AttentionSummary({
  view,
  Title,
  children,
}: {
  readonly view: AttentionView
  readonly Title: 'h3' | 'p'
  readonly children?: ReactNode
}) {
  const { item, titleId } = view
  const suggested = item.kind === 'suggestion'
  return (
    <div className="aui-attention__what">
      <div className="aui-attention__line">
        <Title id={titleId} className="aui-attention__title">
          {item.title}
        </Title>
        {suggested ? (
          <span className="aui-attention__label">Suggestion</span>
        ) : (
          <DueNote view={view} />
        )}
      </div>
      {children}
      {suggested || item.detail ? (
        <span className="aui-attention__detail">
          {suggested ? (
            /* Stands in for the label on a narrow list. */
            <span className="aui-attention__prefix">
              {item.detail ? 'Suggestion, ' : 'Suggestion'}
            </span>
          ) : null}
          {item.detail}
        </span>
      ) : null}
    </div>
  )
}

function AttentionIcon({ view: { item, app } }: { readonly view: AttentionView }) {
  return <AppIcon slug={item.app} size="lg" label={app?.name ?? item.app} />
}

/** What needs a person, across apps. A suggestion is labelled and is never part of the count. */
export function AttentionList({
  items,
  suggestions,
  total,
  incomplete,
  apps,
  stores,
  now,
  lead,
  heading = 'Attention',
  LinkComponent: Link = DefaultAnchor,
}: AttentionListProps) {
  const id = useId()
  const viewsOf = (list: readonly AttentionItem[], name: string) => {
    const seen = new Map<string, number>()
    return list.map((item, index): AttentionView => {
      /* App, kind, id and action tell items apart. The repeat number separates exact copies. */
      const action = 'actionId' in item ? item.actionId : null
      const identity = JSON.stringify([item.app, item.kind, item.id, action])
      const repeat = seen.get(identity) ?? 0
      seen.set(identity, repeat + 1)
      return {
        item,
        key: `${identity}${repeat}`,
        titleId: `${id}-${name}${index}`,
        app: apps.find((app) => app.slug === item.app),
        store: stores.find((store) => store.id === item.storeId),
        now,
        Link,
      }
    })
  }
  const counted = viewsOf(items, 'item')
  const offered = viewsOf(suggestions, 'suggestion')
  const first =
    lead &&
    counted.find(
      ({ item }) => item.app === lead.app && item.kind === lead.kind && item.id === lead.id
    )
  const rows = counted.filter((view) => view !== first)
  const unread = incomplete.map((slug) => apps.find((app) => app.slug === slug)?.name ?? slug)

  return (
    <section className="aui-attention" aria-labelledby={id}>
      <h2 id={id} className="aui-attention__heading">
        {heading}
        {total > 0 ? (
          <span className="aui-attention__total">
            {' '}
            {unread.length > 0 ? <AtLeast value={total} /> : menuNumber.format(total)}
          </span>
        ) : null}
      </h2>
      {unread.length > 0 ? (
        <p className="aui-attention__unread">
          {APP_NAMES.format(unread)} could not be read in full. There may be more.
        </p>
      ) : null}
      {total === 0 && items.length + suggestions.length + unread.length === 0 ? (
        <p className="aui-attention__empty">Nothing needs your attention.</p>
      ) : null}
      {first ? (
        <div className="aui-attention__lead" data-problem={first.item.kind === 'problem'}>
          <AttentionIcon view={first} />
          <AttentionSummary view={first} Title="h3">
            <span className="aui-attention__meta">
              <AttentionStore view={first} />
              <AttentionFrom view={first} />
            </span>
          </AttentionSummary>
          <AttentionOpen view={first} primary />
        </div>
      ) : null}
      {offered.map((view) => (
        <div key={view.key} className="aui-attention__suggestion">
          {'from' in view.item ? <AttentionAvatar actor={view.item.from} size={28} /> : null}
          <AttentionSummary view={view} Title="h3">
            {'from' in view.item ? (
              <span className="aui-frame-sr">From {view.item.from.name}</span>
            ) : null}
            {view.store ? (
              <span className="aui-attention__meta">
                <AttentionStore view={view} />
              </span>
            ) : null}
          </AttentionSummary>
          <AttentionOpen view={view} />
        </div>
      ))}
      {rows.length > 0 ? (
        <div className="aui-attention__table">
          <div className="aui-attention__columns" aria-hidden="true">
            <span />
            <span>What</span>
            <span>Store</span>
            <span>From</span>
            <span>Waiting</span>
            <span />
          </div>
          <ul className="aui-attention__rows">
            {rows.map((view) => {
              const waiting = waitingFor(view.item.since, now)
              return (
                <li key={view.key} className="aui-attention__row">
                  <AttentionIcon view={view} />
                  <AttentionSummary view={view} Title="p" />
                  <span className="aui-attention__meta">
                    <AttentionStore view={view} />
                    <AttentionFrom view={view} />
                    <span
                      className="aui-attention__waiting"
                      data-empty={waiting ? undefined : 'true'}
                    >
                      <span className="aui-frame-sr">Waiting </span>
                      {waiting}
                    </span>
                  </span>
                  <AttentionOpen view={view} />
                </li>
              )
            })}
          </ul>
        </div>
      ) : null}
    </section>
  )
}
