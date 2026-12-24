'use client'

import { Dialog, DropdownMenu } from 'radix-ui'
import {
  useEffect,
  useId,
  useRef,
  useState,
  useSyncExternalStore,
  type CSSProperties,
  type FormEvent,
  type MouseEvent,
  type ReactElement,
  type ReactNode,
  type RefObject,
} from 'react'
import { ArchwayMark } from './brand.js'
import { SHOPIFY_BRAND_ICON } from './connect-icons.js'
import { initialsOf, isSafeNavigationHref, safeShellHref } from './helpers.js'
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
  | 'pixel'

/* 16 by 16 line icons, drawn with the current color. */
const GLYPHS = {
  arrow: <path d="M4.5 11.5l7-7M5.5 4.5h6v6" />,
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
} satisfies Record<string, ReactNode>

export type FrameIconName = keyof typeof GLYPHS

/* Controls the frame draws for itself. Apps cannot name these. */
const CONTROL_GLYPHS = {
  bell: (
    <path d="M3.6 11.2h8.8c-.8-.9-1.1-1.8-1.1-3.4 0-2.2-1.2-3.9-3.3-3.9S4.7 5.6 4.7 7.8c0 1.6-.3 2.5-1.1 3.4zM8 2.4v1.5M6.8 13.3a1.4 1.4 0 0 0 2.4 0" />
  ),
  'chevron-down': <path d="M4.5 6.5L8 10l3.5-3.5" />,
  'chevron-left': <path d="M9.8 3.5L5.3 8l4.5 4.5" />,
  clear: <path d="M8 2.5a5.5 5.5 0 1 1 0 11 5.5 5.5 0 0 1 0-11zM5.6 8.2l1.7 1.7 3.2-3.5" />,
  close: <path d="M4 4l8 8M12 4l-8 8" />,
  search: <path d="M7 2.8a4.2 4.2 0 1 1 0 8.4 4.2 4.2 0 0 1 0-8.4zM10.2 10.2L13.5 13.5" />,
  send: <path d="M8 13V3.5M4 7.5l4-4 4 4" />,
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
  /** Stores where this app is on. */
  readonly storeIds: readonly string[]
}

export interface FrameStore {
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
  /** null when this person may not see it. Listed on phones only. */
  readonly people: string | null
  readonly attention: string
  /** null unless the person is an owner or admin. */
  readonly orgSettings: string | null
  readonly mySettings: string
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

export interface FrameNavPage {
  readonly id: string
  readonly label: string
  readonly href: string
  readonly count?: number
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

export interface FrameBackLink {
  readonly label: string
  readonly href: string
  readonly count?: number
}

export type FrameAction =
  | { readonly label: string; readonly href: string; readonly onSelect?: never }
  | { readonly label: string; readonly onSelect: () => void; readonly href?: never }

export interface FrameAccount {
  /** The signed-in person. The frame draws their initials and starts the menu with the name. */
  readonly name: string
  /** The app's own entries, such as Sign out. My settings comes first once Console answers. */
  readonly items: readonly FrameAction[]
}

export interface FrameSearch {
  /** The words on the button, such as "Jump to". */
  readonly label: string
  /** The keys that open it, shown beside the label. The frame does not listen for them. */
  readonly shortcut?: string
  readonly onOpen: () => void
}

/** The left column: the app's menu, or the list beside a detail page. */
export type FrameNav =
  | {
      readonly kind: 'menu'
      readonly currentId?: string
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
  /** The app being shown. null is the organization's Home. Its desktop layout is not included yet. */
  readonly appSlug: string | null
  /** The app's own name, so the frame can say where you are before Console answers. */
  readonly appName: string
  /**
   * Console's answer, or why there is none. `'loading'` and `'unavailable'` hold its places, so an
   * answer moves nothing. `'none'` is an app that runs without Console, such as a self-hosted one.
   * null is not allowed, because a failed read often gives null: pass `'unavailable'` for it.
   * Without an answer the frame leaves out the organization, the other apps, the store list and
   * the attention count. Keep the last answer while you read a new one.
   */
  readonly console: FrameConsole | 'loading' | 'unavailable' | 'none'
  readonly onSwitchOrg?: (orgId: string) => void
  readonly nav: FrameNav
  readonly title: string
  /** A link back shown in the title bar, before the title. */
  readonly back?: FrameBackLink
  readonly store?: FrameStoreControl
  /** A row of links below the title. */
  readonly tabs?: FrameTabs
  readonly actions?: FrameActions
  /** The app's search, in the header of every page: a field on a desktop, an icon on a phone. */
  readonly search?: FrameSearch
  readonly assistant?: FrameAssistant
  /** An entry in the phone tab bar. The frame shows the count it is given. */
  readonly approvals?: { readonly href: string; readonly count?: number }
  /** The last control in the header. A phone detail page leaves it out, one step back has it. */
  readonly account?: FrameAccount
  /** What is open on the first render. */
  readonly defaultOpen?: 'apps' | 'store' | 'assistant' | 'account'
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

/* A tab that has not arrived: its shape, and words for a screen reader on one of the two. */
function WaitingTab({ label }: { readonly label?: string }) {
  return (
    <span className="aui-frame__tab" aria-hidden={label ? undefined : 'true'}>
      <span className="aui-frame__waiting aui-frame__waiting--icon" aria-hidden="true" />
      <span className="aui-frame__waiting" aria-hidden="true" />
      {label ? <span className="aui-frame-sr">{label}</span> : null}
    </span>
  )
}

/* For a number that may be too low. */
function AtLeast({ value }: { readonly value: number }) {
  return (
    <>
      <span aria-hidden="true">{value}+</span>
      <span className="aui-frame-sr">at least {value}</span>
    </>
  )
}

function Count({
  value,
  atLeast,
}: {
  readonly value: number | undefined
  readonly atLeast?: boolean
}) {
  return value ? (
    <span className="aui-frame-count">{atLeast ? <AtLeast value={value} /> : value}</span>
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
 * The menu of the Archway button: which organization and app. It never picks a store. `AppFrame`
 * draws it for an app. Console, which has its own bar, puts it around its own button.
 */
export function ArchwayMenu({
  console: answer,
  appSlug,
  onSwitchOrg,
  places = [],
  currentHref,
  notice,
  busy,
  defaultOpen,
  onOpenChange,
  LinkComponent: Link = DefaultAnchor,
  mode,
  children,
}: ArchwayMenuProps) {
  const { org, otherOrgs, apps, stores, attention, links } = answer
  /* No app was read, so there is no number to show and nothing to tell the apps apart. */
  const uncounted =
    apps.length > 0 &&
    attention.total === 0 &&
    apps.every((app) => attention.incomplete.includes(app.slug))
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
            <AttentionRow attention={attention} uncounted={uncounted} />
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
                        {unread ? <AtLeast value={waiting} /> : waiting}
                        <span className="aui-frame-sr"> need attention</span>
                      </span>
                    ) : unread && !uncounted ? (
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
type Chosen = Extract<StoreChoice, { kind: 'store' }>

interface StoreOption {
  readonly key: string
  readonly choice: StoreChoice
  readonly label: string
  readonly detail?: string
  readonly icon: StoreIconProps
  readonly off: boolean
}

/* Labels joined by dots and no spaces, such as a shop's address. */
const DOMAIN = /^[^\s.]+(\.[^\s.]+)+$/

/*
 * Drawn label by label so a long one breaks before a dot. A screen reader hears it whole, because
 * it would hear a space between boxes.
 */
function Address({ value }: { readonly value: string }) {
  return (
    <>
      <span className="aui-frame-sr">{value}</span>
      <span className="aui-frame__domain" aria-hidden="true">
        {value.split(/(?=\.)/).map((label, index) => (
          <span key={index}>{label}</span>
        ))}
      </span>
    </>
  )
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
  { apps, stores, org }: FrameConsole,
  appSlug: string | null
): readonly StoreOption[] {
  const app = apps.find((candidate) => candidate.slug === appSlug)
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
      icon: { kind: 'organization', name: org.name },
      off: false,
    })
  }
  const row = ({ id, name, host }: Omit<Chosen, 'kind'>, off: boolean): StoreOption => ({
    key: `store:${id}`,
    choice: { kind: 'store', id, name, host },
    label: name,
    detail: host === 'shopify' ? 'Shopify' : 'Commerce',
    icon: { kind: host },
    off,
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
      return { label: chosen.name, icon: <StoreIcon kind={chosen.host} /> }
  }
}

/* In the switch's place and at its size, and not a control. */
function StoreWaiting({ shown }: { readonly shown: ShownChoice }) {
  return (
    <span className="aui-frame__store">
      <span className="aui-frame__store-word">Store</span>
      {shown.icon}
      <span className="aui-frame__store-name" title={shown.label}>
        {shown.label}
      </span>
      <span className="aui-frame__store-room" />
    </span>
  )
}

function StoreOptions({
  menu,
  options,
}: {
  readonly menu: StoreMenu
  readonly options: readonly StoreOption[]
}) {
  return (
    <DropdownMenu.RadioGroup
      value={choiceKey(menu.chosen)}
      onValueChange={(key) => {
        const picked = options.find((option) => option.key === key)
        if (picked) menu.onChoose(picked.choice)
      }}
    >
      {options.map((option) => (
        <DropdownMenu.RadioItem
          key={option.key}
          value={option.key}
          disabled={option.off}
          className="aui-frame-menu__row aui-frame-menu__store"
        >
          <span className="aui-frame-menu__check">
            <DropdownMenu.ItemIndicator>
              <Glyph name="check" />
            </DropdownMenu.ItemIndicator>
          </span>
          <StoreIcon {...option.icon} size="md" />
          <span className="aui-frame-menu__text">
            <span className="aui-frame-menu__label" title={option.label}>
              {option.label}
            </span>
            {option.detail ? <span className="aui-frame-menu__detail">{option.detail}</span> : null}
          </span>
          {option.off ? <span className="aui-frame-menu__off">Off</span> : null}
        </DropdownMenu.RadioItem>
      ))}
    </DropdownMenu.RadioGroup>
  )
}

function StoreSwitch({
  menu,
  options,
  shown,
  defaultOpen,
}: {
  readonly menu: StoreMenu
  readonly options: readonly StoreOption[]
  readonly shown: ShownChoice
  readonly defaultOpen: boolean
}) {
  /* Nothing to pick. The box stays as it was while the list was on its way. */
  if (options.length === 0) return <StoreWaiting shown={{ ...shown, label: 'No stores' }} />
  return (
    <DropdownMenu.Root defaultOpen={defaultOpen}>
      <DropdownMenu.Trigger asChild>
        <button type="button" className="aui-frame__store">
          <span className="aui-frame__store-word">Store</span>
          {shown.icon}
          <span className="aui-frame__store-name" title={shown.label}>
            {shown.label}
          </span>
          <Glyph name="chevron-down" />
        </button>
      </DropdownMenu.Trigger>
      <DropdownMenu.Content
        className="aui-frame-menu aui-frame-stores"
        align="start"
        sideOffset={6}
        collisionPadding={8}
      >
        <StoreOptions menu={menu} options={options} />
      </DropdownMenu.Content>
    </DropdownMenu.Root>
  )
}

/* A menu item renders this with `asChild`, so every extra prop and the ref must reach the link. */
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
    <Link {...rest} href={safeShellHref(item.href)} aria-current={current ? 'page' : undefined}>
      {item.icon ? <Glyph name={item.icon} /> : null}
      <span className="aui-frame-menu__label" title={item.label}>
        {item.label}
      </span>
      <Count value={item.count} />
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
  nav,
  label,
  Link,
}: {
  readonly nav: MenuNav
  readonly label: string
  readonly Link: ArchwayShellLink
}) {
  const id = useId()
  const link = (item: FrameNavItem, className: string) => (
    <NavLink item={item} current={item.id === nav.currentId} Link={Link} className={className} />
  )
  return (
    <nav aria-label={label} className="aui-frame__menu">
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
      {nav.settings
        ? link({ icon: 'gear', ...nav.settings }, 'aui-frame__item aui-frame__settings')
        : null}
    </nav>
  )
}

/* On a phone the column is gone, so the title opens the app's menu and its store choices. */
/* Room for the phone tab bar, so a long menu of the header ends above it at normal text size. */
const HEADER_MENU_PADDING = { top: 8, right: 8, bottom: 80, left: 8 }

function TitleMenu({
  nav,
  menu,
  options,
  title,
  describedBy,
  Link,
}: {
  readonly nav: MenuNav
  readonly menu: StoreMenu | undefined
  readonly options: readonly StoreOption[]
  readonly title: string
  readonly describedBy: string | undefined
  readonly Link: ArchwayShellLink
}) {
  const link = (item: FrameNavItem, className = 'aui-frame-menu__row') => (
    <DropdownMenu.Item key={item.id} asChild>
      <NavLink item={item} current={item.id === nav.currentId} Link={Link} className={className} />
    </DropdownMenu.Item>
  )
  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger asChild>
        <button
          type="button"
          className="aui-frame__title-menu"
          aria-label={`${title} menu`}
          aria-describedby={describedBy}
        >
          <Glyph name="chevron-down" />
        </button>
      </DropdownMenu.Trigger>
      <DropdownMenu.Content
        className="aui-frame-menu aui-frame-title-menu"
        align="start"
        sideOffset={6}
        collisionPadding={HEADER_MENU_PADDING}
      >
        {nav.groups.map((group, index) => (
          <DropdownMenu.Group key={group.label ?? index} aria-label={group.label}>
            {group.label ? (
              <DropdownMenu.Label className="aui-frame-menu__heading">
                {group.label}
              </DropdownMenu.Label>
            ) : null}
            {group.items.flatMap((item) => [
              link(item),
              ...openPages(item, nav.currentId).map((page) =>
                link(page, 'aui-frame-menu__row aui-frame-menu__page')
              ),
            ])}
          </DropdownMenu.Group>
        ))}
        {nav.settings ? link({ icon: 'gear', ...nav.settings }) : null}
        {menu && options.length > 0 ? (
          <>
            <DropdownMenu.Separator className="aui-frame-menu__sep" />
            <DropdownMenu.Label className="aui-frame-menu__heading">Store</DropdownMenu.Label>
            <StoreOptions menu={menu} options={options} />
          </>
        ) : null}
      </DropdownMenu.Content>
    </DropdownMenu.Root>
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

function AgentMark({ name, size }: { readonly name: string; readonly size?: 'lg' }) {
  return (
    <span className="aui-frame-agent" data-size={size} aria-hidden="true">
      {initialsOf(name).slice(0, 1)}
    </span>
  )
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
              <AgentMark name={assistant.name} size="lg" />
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
                <button type="submit" className="aui-frame__ask-send" aria-label="Send">
                  <Glyph name="send" />
                </button>
              </form>
            ) : null}
          </div>
        </Dialog.Content>
      </Dialog.Root>
    </div>
  )
}

/* The title bar grows when its actions wrap. The assistant panel starts below its real height. */
function useBarHeight(): RefObject<HTMLElement | null> {
  const ref = useRef<HTMLElement>(null)
  useEffect(() => {
    const bar = ref.current
    if (!bar) return
    const observer = new ResizeObserver(() => {
      bar.parentElement?.style.setProperty('--aui-frame-bar-now', `${bar.offsetHeight}px`)
    })
    observer.observe(bar)
    return () => observer.disconnect()
  }, [])
  return ref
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
  const [opened, setOpened] = useState(defaultOpen ? { mySettings } : null)
  const settings = opened ? opened.mySettings : mySettings
  const entries: readonly FrameAction[] = [
    ...(settings === undefined ? [] : [{ label: 'My settings', href: settings }]),
    ...account.items,
  ]
  const initials = initialsOf(account.name)
  if (entries.length === 0)
    return (
      <span className="aui-frame__person" role="img" aria-label={account.name}>
        {initials}
      </span>
    )
  return (
    <DropdownMenu.Root
      defaultOpen={defaultOpen}
      onOpenChange={(open) => setOpened(open ? { mySettings } : null)}
    >
      <DropdownMenu.Trigger asChild>
        <button type="button" className="aui-frame__person" aria-label={`Account, ${account.name}`}>
          {initials}
        </button>
      </DropdownMenu.Trigger>
      <DropdownMenu.Content
        className="aui-frame-menu aui-frame-account"
        align="end"
        sideOffset={6}
        collisionPadding={HEADER_MENU_PADDING}
      >
        <DropdownMenu.Label className="aui-frame-account__name">{account.name}</DropdownMenu.Label>
        {entries.map((entry) =>
          entry.href === undefined ? (
            <DropdownMenu.Item
              key={entry.label}
              className="aui-frame-menu__row"
              onSelect={entry.onSelect}
            >
              {entry.label}
            </DropdownMenu.Item>
          ) : (
            <DropdownMenu.Item key={entry.label} asChild>
              <Link href={safeShellHref(entry.href)} className="aui-frame-menu__row">
                {entry.label}
              </Link>
            </DropdownMenu.Item>
          )
        )}
      </DropdownMenu.Content>
    </DropdownMenu.Root>
  )
}

/**
 * The frame every app shares: where you are, which store, what needs attention, and the
 * assistant. The page goes in `children`.
 */
export function AppFrame(props: AppFrameProps) {
  const {
    appSlug,
    appName,
    console: source,
    nav,
    title,
    back,
    store,
    tabs,
    actions,
    search,
    assistant,
    approvals,
    account,
    defaultOpen,
    mode,
    mainId = 'main-content',
    children,
  } = props
  /* A string says why there is no answer, so only the answer itself is read below. */
  const answer = typeof source === 'string' ? null : source
  const Link = props.LinkComponent ?? DefaultAnchor
  const archwayMenu = {
    appSlug,
    currentHref: appSlug === null ? answer?.links.home : undefined,
    onSwitchOrg: props.onSwitchOrg,
    LinkComponent: Link,
    mode,
  }
  const assistantId = useId()
  const sublineId = useId()
  const [ownOpen, setOwnOpen] = useState(defaultOpen === 'assistant')
  /* A Console menu opens by default on the first render only, never when the answer arrives. */
  const [openAtFirst] = useState(answer ? defaultOpen : undefined)
  const open = assistant !== undefined && (assistant.open ?? ownOpen)
  const openerRef = useRef<Element | null>(null)
  const assistantButton = useRef<HTMLButtonElement>(null)
  const assistantTab = useRef<HTMLButtonElement>(null)
  const barRef = useBarHeight()

  const setOpen = (next: boolean) => {
    if (assistant?.open === undefined) setOwnOpen(next)
    assistant?.onOpenChange?.(next)
  }
  const toggle = (event: MouseEvent<HTMLButtonElement>) => {
    if (!open) openerRef.current = event.currentTarget
    setOpen(!open)
  }

  const backLink = back ?? (nav.kind === 'list' ? nav.back : undefined)
  const detail = backLink !== undefined

  /* A store menu lists the stores, which only Console knows. */
  const control = store?.kind === 'menu' ? store : undefined
  const menu = answer ? control : undefined
  const options = answer && menu ? storeOptions(menu, answer, appSlug) : []
  const fixed = store?.kind === 'fixed' ? store : undefined
  const listed = control && options.find((option) => option.key === choiceKey(control.chosen))
  const shown = listed
    ? { label: listed.label, icon: <StoreIcon {...listed.icon} /> }
    : control && appChoice(control)
  /* The phone's line under the title says the app and the store, and nothing the title says. */
  const lineApp = appName === title ? undefined : appName
  const said = !control
    ? fixed?.name
    : control.chosen.kind === 'none' && !control.none
      ? undefined
      : shown?.label
  /* "All stores" reads as part of a sentence after the app name. A store keeps its name. */
  const lineStore =
    lineApp && control && control.chosen.kind !== 'store'
      ? said?.replace(/^[A-Z](?=[a-z ])/, (first) => first.toLowerCase())
      : said
  const hasLine = Boolean(lineApp || lineStore)

  const assistantToggle = (className: string, ref?: RefObject<HTMLButtonElement | null>) =>
    assistant ? (
      <button
        ref={ref}
        type="button"
        className={className}
        aria-expanded={open}
        aria-controls={assistantId}
        onClick={toggle}
      >
        <AgentMark name={assistant.name} />
        <span className="aui-frame__assistant-name">{assistant.name}</span>
      </button>
    ) : null

  const where = (
    <>
      <span className="aui-frame__mark" aria-hidden="true">
        <ArchwayMark />
      </span>
      <span className="aui-frame__where-text">
        <span className="aui-frame__where-app" title={appName}>
          {appName}
        </span>
        {answer ? (
          <span className="aui-frame__where-org" title={answer.org.name}>
            {answer.org.name}
          </span>
        ) : source === 'loading' ? (
          <span className="aui-frame__where-org">
            <span className="aui-frame__waiting" aria-hidden="true" />
            <span className="aui-frame-sr">{LOADING}</span>
          </span>
        ) : source === 'unavailable' ? (
          <span className="aui-frame__where-org" title={UNAVAILABLE}>
            {UNAVAILABLE}
          </span>
        ) : null}
      </span>
      {answer ? (
        <Glyph name="chevron-down" />
      ) : source === 'loading' ? (
        <span className="aui-frame__where-room" />
      ) : null}
    </>
  )

  /* Home and Apps are Console's. Their places are held so the app's own tabs never move. */
  const ownTabs = Boolean(approvals || assistant)
  const homePlace = answer ? (
    <Link
      href={safeShellHref(answer.links.home)}
      className="aui-frame__tab"
      aria-current={appSlug === null ? 'page' : undefined}
    >
      <Glyph name="home" />
      <span>Home</span>
    </Link>
  ) : source === 'loading' ? (
    <WaitingTab />
  ) : source === 'unavailable' && ownTabs ? (
    <span aria-hidden="true" />
  ) : null
  const appsPlace = answer ? (
    <ArchwayMenu {...archwayMenu} console={answer}>
      <button
        type="button"
        className="aui-frame__tab"
        data-active={appSlug === null ? undefined : 'true'}
      >
        <Glyph name="grid" />
        <span>Apps</span>
      </button>
    </ArchwayMenu>
  ) : source === 'loading' ? (
    <WaitingTab label={LOADING} />
  ) : source === 'unavailable' ? (
    /* Beside the app's own tabs the whole sentence would break inside a word. */
    ownTabs ? (
      <span className="aui-frame__tab aui-frame__tab-note">
        <Glyph name="grid" />
        <span aria-hidden="true">Unavailable</span>
        <span className="aui-frame-sr">{UNAVAILABLE}</span>
      </span>
    ) : (
      <span className="aui-frame__tab aui-frame__tab-note">{UNAVAILABLE}</span>
    )
  ) : null

  return (
    <div
      className="aui-frame"
      data-nav={nav.kind}
      data-page={detail ? 'detail' : 'list'}
      data-place={appSlug === null ? 'home' : 'app'}
      data-console={typeof source === 'string' ? source : 'ready'}
      data-assistant={open ? 'open' : undefined}
      {...themeAttrs(mode)}
    >
      <a className="aui-frame__skip" href={safeShellHref(`#${mainId}`)}>
        Skip to main content
      </a>

      <div className="aui-frame__column">
        {answer ? (
          <ArchwayMenu {...archwayMenu} console={answer} defaultOpen={openAtFirst === 'apps'}>
            <button type="button" className="aui-frame__where">
              {where}
            </button>
          </ArchwayMenu>
        ) : (
          <div className="aui-frame__where">{where}</div>
        )}
        {nav.kind === 'menu' ? (
          <ColumnMenu nav={nav} label={appName} Link={Link} />
        ) : (
          <nav aria-label={nav.label ?? nav.back.label} className="aui-frame__list">
            <div className="aui-frame__list-head">
              <Link href={safeShellHref(nav.back.href)} className="aui-frame__list-back">
                <Glyph name="chevron-left" />
                <span>{nav.back.label}</span>
                <Count value={nav.back.count} />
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

      <header ref={barRef} className="aui-frame__bar">
        <div className="aui-frame__row">
          <div className="aui-frame__page">
            {backLink ? (
              <Link
                href={safeShellHref(backLink.href)}
                className="aui-frame__back"
                data-in-column={back ? undefined : 'true'}
              >
                <Glyph name="chevron-left" />
                <span className="aui-frame__back-label">{backLink.label}</span>
              </Link>
            ) : appSlug === null ? (
              answer ? (
                <ArchwayMenu {...archwayMenu} console={answer}>
                  <button type="button" className="aui-frame__home-org">
                    <StoreIcon kind="organization" name={answer.org.name} size="lg" />
                    <span className="aui-frame-menu__label" title={answer.org.name}>
                      {answer.org.name}
                    </span>
                    <Glyph name="chevron-down" />
                  </button>
                </ArchwayMenu>
              ) : null
            ) : (
              <span className="aui-frame__lead">
                <AppIcon slug={appSlug} size="lg" />
              </span>
            )}

            <div className="aui-frame__heading">
              <h1 className="aui-frame__title" title={title}>
                {title}
              </h1>
              {menu && shown ? (
                <StoreSwitch
                  menu={menu}
                  options={options}
                  shown={shown}
                  defaultOpen={openAtFirst === 'store'}
                />
              ) : null}
              {!menu && shown ? <StoreWaiting shown={shown} /> : null}
              {fixed ? (
                <span className="aui-frame__store-label">
                  <StoreIcon kind={fixed.host} />
                  <span className="aui-frame__store-name" title={fixed.name}>
                    {fixed.name}
                  </span>
                </span>
              ) : null}
              {!detail && appSlug !== null && nav.kind === 'menu' ? (
                <>
                  <TitleMenu
                    nav={nav}
                    menu={menu}
                    options={options}
                    title={title}
                    describedBy={hasLine ? sublineId : undefined}
                    Link={Link}
                  />
                  {hasLine ? (
                    <p id={sublineId} className="aui-frame__subline">
                      {lineApp && lineStore ? `${lineApp}, ` : lineApp}
                      {lineStore && DOMAIN.test(lineStore) ? (
                        <Address value={lineStore} />
                      ) : (
                        lineStore
                      )}
                    </p>
                  ) : null}
                </>
              ) : null}
            </div>

            {actions?.primary || actions?.secondary?.length ? (
              <div className="aui-frame__actions">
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
          {search || assistant || account ? (
            <div className="aui-frame__tools">
              {search ? (
                <button type="button" className="aui-frame__search" onClick={search.onOpen}>
                  <Glyph name="search" />
                  <span className="aui-frame__search-label">{search.label}</span>
                  {search.shortcut ? (
                    <kbd className="aui-frame__search-keys" aria-hidden="true">
                      {search.shortcut}
                    </kbd>
                  ) : null}
                </button>
              ) : null}
              {assistantToggle('aui-frame__assistant-button', assistantButton)}
              {account ? (
                <AccountMenu
                  account={account}
                  mySettings={answer?.links.mySettings}
                  Link={Link}
                  defaultOpen={defaultOpen === 'account'}
                />
              ) : null}
            </div>
          ) : null}
        </div>
      </header>

      <main id={mainId} tabIndex={-1} className="aui-frame__main">
        {tabs?.pages.length ? <PageTabs tabs={tabs} label={`${title} pages`} Link={Link} /> : null}
        {children}
      </main>

      {assistant ? (
        <AssistantPanel
          id={assistantId}
          assistant={assistant}
          open={open}
          onOpenChange={setOpen}
          openerRef={openerRef}
          toggleRefs={[assistantButton, assistantTab]}
        />
      ) : null}

      {detail || (source === 'none' && !ownTabs) ? null : (
        <nav aria-label="Archway" className="aui-frame__tabs">
          {homePlace}
          {approvals ? (
            <Link href={safeShellHref(approvals.href)} className="aui-frame__tab">
              <span className="aui-frame__tab-icon">
                <Glyph name="check" />
                <Count value={approvals.count} />
              </span>
              <span>Approvals</span>
            </Link>
          ) : null}
          {appsPlace}
          {assistantToggle('aui-frame__tab aui-frame__tab-assistant', assistantTab)}
        </nav>
      )}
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

const HOUR_MS = 3_600_000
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
    tone: ms < HOUR_MS ? 'danger' : 'warning',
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
          <StoreIcon kind={store.host} />
          <span className="aui-attention__name" title={store.name}>
            {store.name}
          </span>
        </>
      ) : null}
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
          {from.kind === 'agent' ? (
            <AgentMark name={from.name} />
          ) : (
            <span className="aui-attention__person" aria-hidden="true">
              {initialsOf(from.name)}
            </span>
          )}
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
            {unread.length > 0 ? <AtLeast value={total} /> : total}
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
          {'from' in view.item ? <AgentMark name={view.item.from.name} size="lg" /> : null}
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
