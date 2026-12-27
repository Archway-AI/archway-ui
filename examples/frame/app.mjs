/* global window, document */
import { createElement as h, useEffect, useRef, useState } from 'react'
import { AppFrame, ArchwayMenu, AttentionList } from '../../dist/frame.js'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  Popover,
  PopoverTrigger,
  PopoverContent,
  SidePanel,
} from '../../dist/ui.js'
import {
  appMenu,
  studioPage,
  inboxTabs,
  Inbox,
  LoadingInbox,
  Notice,
  findResults,
} from './pages.mjs'
import { ATTENTION, LONG, NOW, sample, TICKETS } from './data.mjs'

export function readOptions(url) {
  const query = url.searchParams
  const kept = new URLSearchParams(query)
  for (const key of ['open', 'q', 'state', 'draft', 'item', 'view', 'store', 'search', 'mode'])
    kept.delete(key)
  return {
    path: url.pathname,
    query: query.get('q') ?? '',
    view: query.get('view') ?? 'all',
    search: query.get('search'),
    modal: query.get('modal') === '1',
    singleOrg: query.get('orgs') === 'one',
    disableSwitch: query.get('switch') === 'none',
    state: query.get('state'),
    store: query.get('store'),
    ticket: Number(query.get('item') ?? 1),
    draft: query.get('draft') === '1',
    saveClears: query.get('save') === 'clears',
    saveFails: query.get('save') === 'failed',
    compact: query.get('compact') === '1',
    manyOrgs: query.get('orgs') === 'many',
    org: query.get('org'),
    mode: query.get('mode') === 'dark' ? 'dark' : 'light',
    stores: query.get('stores') ?? (query.get('console') === 'none' ? 'one' : 'many'),
    long: query.get('names') === 'long',
    allApps: query.get('apps') === 'all',
    quiet: query.get('attention') === '0',
    incomplete: query.get('incomplete') === '1',
    /* No app was read. */
    uncounted: query.get('incomplete') === 'all',
    open: query.get('open') ?? undefined,
    /*
     * 'loading' and 'unavailable' stay so, 'none' runs without Console. 'late' loads and then
     * answers, 'failed' loads and then cannot be read: after two seconds, or with hold=1 when the
     * page is sent an 'ex:answer' event.
     */
    console: query.get('console') ?? 'ready',
    hold: query.get('hold') === '1',
    /* The answer adds the number of new notifications to their entry. */
    news: query.get('news') === '1',
    swap: query.get('swap') === '1',
    /* Two entries share a name and change places with the answer. */
    twins: query.get('twins') === '1',
    /* The app's chosen store is one Console does not list. */
    unlisted: query.get('unlisted') === '1',
    /* Exercise the bar without approvals and the assistant. */
    bare: query.get('bare') === '1',
    /* On /menu: how trying again ends, and a mode for the menu alone. */
    then: query.get('then') === 'ready' ? 'ready' : 'failed',
    theme: query.get('theme') === 'dark' ? 'dark' : undefined,
    keep: kept.size ? `?${kept}` : '',
  }
}

const item = (id, label, icon, href, count) => ({ id, label, icon, href, count })

function ticketList(to, current) {
  return h(
    'ul',
    { className: 'ex-tickets' },
    TICKETS.map(([who, subject, due], index) =>
      h(
        'li',
        { key: who },
        h(
          'a',
          {
            href: to('/inbox/ticket', { item: index }),
            'aria-current': who === current ? 'true' : undefined,
          },
          h('span', { className: 'ex-who' }, who),
          h('span', { className: 'ex-due' }, due),
          h('span', { className: 'ex-subject' }, subject)
        )
      )
    )
  )
}

function card(...children) {
  return h('div', { className: 'ex-card' }, ...children)
}

/*
 * Stands in for the app's own call to Console. A real app reads through its server, joins the
 * links to its Console address, and passes 'loading' until then and 'unavailable' when it cannot.
 */
const UNLISTED = {
  kind: 'store',
  id: 'annex',
  name: 'fieldwork-annex.example.com',
  host: 'shopify',
}

function useConsole({ console: kind, hold }, answer) {
  const settled = { ready: answer, unavailable: 'unavailable', none: 'none' }
  const [received, setReceived] = useState(kind in settled ? settled[kind] : 'loading')
  useEffect(() => {
    if (kind !== 'late' && kind !== 'failed') return
    const arrive = () => setReceived(kind === 'late' ? answer : 'unavailable')
    if (hold) {
      window.addEventListener('ex:answer', arrive)
      return () => window.removeEventListener('ex:answer', arrive)
    }
    const timer = setTimeout(arrive, 2000)
    return () => clearTimeout(timer)
    /* The sample answer is made new on each render and never changes, so only kind is watched. */
  }, [kind])
  return [received, () => setReceived(answer)]
}

let mounts = 0

/* Shows that the answer fills the frame in place: the page mounts once and keeps what you typed. */
function MountCount() {
  const [count, setCount] = useState(1)
  useEffect(() => {
    mounts += 1
    setCount(mounts)
  }, [])
  return h(
    'div',
    { className: 'ex-card' },
    h(
      'p',
      { id: 'ex-mounts' },
      `This page has mounted ${count} ${count === 1 ? 'time' : 'times'}.`
    ),
    h('input', { className: 'ex-note', 'aria-label': 'A note that must survive' })
  )
}

/* An app that still owns its own panel can keep supplying just onOpen. */
function useLegacySearch() {
  const dialog = useRef(null)
  const onOpen = () => dialog.current?.showModal()
  const element = h(
    'dialog',
    { ref: dialog, className: 'ex-search', 'aria-label': 'Jump to' },
    h(
      'form',
      { method: 'dialog' },
      h('input', { 'aria-label': 'Page or order', placeholder: 'Page or order' }),
      h('button', { className: 'ex-primary' }, 'Close')
    )
  )
  return { control: { label: 'Jump to', shortcut: 'Ctrl K', onOpen }, element }
}

/* A menu whose entries have pages of their own, and a last group for apps shown inside it. */
const storeMenu = (to, currentId) => ({
  kind: 'menu',
  currentId,
  groups: [
    {
      items: [
        {
          ...item('orders', 'Orders', 'box', to('/orders'), 5),
          pages: [
            item('drafts', 'Drafts', undefined, to('/orders/drafts'), 2),
            item('abandoned', 'Abandoned checkouts', undefined, '#abandoned'),
            item('returns', 'Returns', undefined, '#returns'),
          ],
        },
        {
          ...item('products', 'Products', 'grid', '#products'),
          pages: [item('collections', 'Collections', undefined, '#collections')],
        },
        item('customers', 'Customers', 'people', '#customers'),
      ],
    },
    { label: 'Apps', items: [item('reviews', 'Reviews', 'star', to('/reviews'))] },
  ],
  settings: { id: 'settings', label: 'Store settings', href: to('/studio/commerce/settings') },
})

const PAGES = {
  '/canvas': ({ to, options }) => ({
    back: options.state === 'detail' ? { label: 'Automations', href: to('/canvas') } : undefined,
    actions:
      options.view === 'edit' ? { primary: { label: 'Publish', onSelect: () => {} } } : undefined,
    appSlug: 'flows',
    appName: 'Automations',
    title: 'Welcome series',
    nav: appMenu('flows', 'Automations', to),
    body: h(
      'div',
      { className: 'ex-flex-body' },
      h('div', { className: 'ex-canvas' }, h('span', null, 'Send welcome message'))
    ),
  }),
  '/editor': ({ to }) => ({
    appSlug: 'campaigns',
    appName: 'Campaigns',
    title: 'Edit template',
    nav: appMenu('campaigns', 'Campaigns', to),
    body: h(
      'label',
      { className: 'ex-editor' },
      'Message',
      h('textarea', { className: 'ex-note', defaultValue: 'Welcome to Fieldwork Goods.' })
    ),
  }),
  '/inbox': ({ to }) => ({
    appSlug: 'helpdesk',
    appName: 'Help Desk',
    title: 'Inbox',
    nav: appMenu('helpdesk', 'Help Desk', to),
    stores: 'all',
    context: 'Looking at Inbox',
  }),

  '/inbox/new': ({ to }) => ({
    appSlug: 'helpdesk',
    appName: 'Help Desk',
    title: 'New ticket',
    nav: appMenu('helpdesk', 'Help Desk', to),
    back: { label: 'Inbox', href: to('/inbox') },
    stores: 'fixed',
    context: 'Writing a ticket',
    body: h(NewTicket),
  }),

  '/inbox/ticket': ({ to, options }) => {
    const [who, subject, , store] = TICKETS[options.ticket] ?? TICKETS[1]
    return {
      appSlug: 'helpdesk',
      appName: 'Help Desk',
      title: subject,
      nav: {
        kind: 'list',
        back: { label: 'Inbox', href: to('/inbox'), count: TICKETS.length },
        children: ticketList(to, who),
      },
      stores: 'fixed',
      chosen: store,
      context: 'Looking at ' + who,
      body: h(
        'div',
        { className: 'ex-thread' },
        card(
          h('strong', null, who),
          h('p', null, who === 'Jon Bell' ? 'Both moss bowls came with chips.' : subject)
        ),
        h('label', null, 'Reply to ' + who, h('textarea', { className: 'ex-note' }))
      ),
    }
  },

  '/routes/route': ({ to }) => ({
    appSlug: 'connections',
    appName: 'Connections',
    title: 'Orders to fulfillment',
    back: { label: 'Routes', href: to('/routes') },
    nav: {
      kind: 'menu',
      currentId: 'routes',
      groups: [{ items: [item('routes', 'Routes', 'route', to('/routes'), 1)] }],
    },
    stores: 'all',
    chosen: 'wholesale',
    actions: { primary: { label: 'Sign in again', onSelect: () => {} } },
    context: 'Looking at this route',
    body: card(h('p', null, 'The connection signed out at 8:22. 201 events are waiting.')),
  }),

  '/review': ({ to }) => ({
    appSlug: 'action-ledger',
    appName: 'Action Ledger',
    title: 'Refund 2 moss bowls',
    back: { label: 'Action Ledger', href: to('/inbox') },
    nav: {
      kind: 'menu',
      currentId: 'changes',
      groups: [{ items: [item('changes', 'Changes', 'receipt', to('/review'), 3)] }],
    },
    stores: 'fixed',
    actions: {
      primary: { label: 'Refund and send reply', onSelect: () => {} },
      secondary: [
        { label: 'Edit reply', onSelect: () => {} },
        { label: 'Discard draft', onSelect: () => {} },
      ],
    },
    context: 'Looking at this change',
    body: card(h('p', null, '$184.00 to the card that paid. The reply sends after the refund.')),
  }),

  '/routes': ({ to }) => ({
    appSlug: 'connections',
    appName: 'Connections',
    title: 'Routes',
    nav: {
      kind: 'menu',
      currentId: 'routes',
      groups: [
        {
          label: 'Move data',
          items: [
            item('routes', 'Routes', 'route', to('/routes'), 1),
            item('sources', 'Sources', 'store', '#sources'),
            item('destinations', 'Destinations', 'arrow', '#destinations'),
            item('models', 'Models', 'grid', '#models'),
          ],
        },
        {
          label: 'Check',
          items: [
            item('activity', 'Activity', 'clock', '#activity'),
            item('rules', 'Event rules', 'check', '#rules'),
          ],
        },
        {
          label: 'People',
          items: [
            item('profiles', 'Profiles', 'people', '#profiles'),
            item('traits', 'Traits', 'star', '#traits'),
          ],
        },
      ],
      settings: {
        id: 'settings',
        label: 'Connections settings',
        href: to('/studio/connections/settings'),
      },
    },
    stores: 'all',
    chosen: 'wholesale',
    actions: {
      primary: { label: 'New route', onSelect: () => {} },
      secondary: [{ label: 'Import', onSelect: () => {} }],
    },
    context: 'Looking at Routes',
    body: card(h('p', null, 'The connection signed out at 8:22. 201 events are waiting.')),
  }),

  '/orders': ({ to }) => ({
    appSlug: 'commerce',
    appName: 'Commerce',
    title: 'Orders',
    nav: storeMenu(to, 'orders'),
    stores: 'fixed',
    actions: { primary: { label: 'Create order', onSelect: () => {} } },
    context: 'Looking at Orders',
    body: card(h('p', null, 'Five orders are waiting to be sent.')),
  }),

  '/orders/drafts': ({ to }) => ({
    appSlug: 'commerce',
    appName: 'Commerce',
    title: 'Drafts',
    nav: storeMenu(to, 'drafts'),
    stores: 'fixed',
    context: 'Looking at Drafts',
    body: card(h('p', null, 'Two drafts are open.')),
  }),

  '/reviews': ({ to, options }) => ({
    appSlug: 'commerce',
    appName: 'Commerce',
    title: 'Reviews',
    nav: storeMenu(to, 'reviews'),
    tabs: {
      currentId: 'widgets',
      pages: [
        item('overview', 'Overview', undefined, '#overview'),
        item('reviews', 'Reviews', undefined, '#reviews', 3),
        item('requests', 'Requests', undefined, '#requests'),
        item('checkout', 'Checkout', undefined, '#checkout'),
        item('syndication', 'Syndication', undefined, '#syndication'),
        item('widgets', options.long ? `Widgets${LONG}` : 'Widgets', undefined, to('/reviews')),
      ],
    },
    stores: 'fixed',
    actions: { primary: { label: 'Request reviews', onSelect: () => {} } },
    context: 'Looking at Reviews',
    body: card(h('p', null, 'Three reviews are waiting.')),
  }),

  '/home': ({ to, data, options, answered }) => ({
    appSlug: null,
    appName: 'Console',
    title: 'Home',
    nav: {
      kind: 'menu',
      currentId: 'attention',
      groups: [
        {
          items: [
            item(
              'attention',
              'Attention',
              'warning',
              to('/home'),
              /* A menu count is a plain number, so none is shown when it may be too low. */
              answered && !data.attention.incomplete.length ? data.attention.total : undefined
            ),
            item('approvals', 'Approvals', 'check', '#approvals', data.attention.total && 4),
            item('stores', 'Stores', 'store', '#stores'),
            item('people', 'People', 'people', '#people'),
          ],
        },
      ],
    },
    context: 'Looking at Home',
    body: h(
      'div',
      { className: 'ex-wide' },
      answered &&
        h(AttentionList, {
          items: options.quiet ? [] : ATTENTION.filter((entry) => entry.kind !== 'suggestion'),
          suggestions: options.quiet
            ? []
            : ATTENTION.filter((entry) => entry.kind === 'suggestion'),
          total: data.attention.total,
          incomplete: data.attention.incomplete,
          apps: data.apps,
          stores: data.stores,
          now: NOW,
          lead: { app: 'helpdesk', kind: 'due', id: 'parcel' },
        })
    ),
  }),
}

/* What Console would answer for the sample data. */
function consoleAnswer(data, to) {
  return {
    org: data.org,
    otherOrgs: data.otherOrgs,
    apps: data.apps,
    stores: data.stores,
    attention: data.attention,
    links: {
      home: to('/home'),
      stores: to('/studio/console/stores'),
      people: to('/studio/console/people'),
      attention: to('/home'),
      orgSettings: to('/studio/console/settings'),
      mySettings: to('/studio/console/settings/profile'),
      ...(data.org.role === 'owner'
        ? {
            turnOnApp: to('/studio/console/apps'),
            addStore: to('/studio/console/stores'),
            invite: to('/studio/console/people'),
            newOrg: to('/studio/console/settings'),
          }
        : {}),
    },
  }
}

/*
 * The menu on a button of its own, as Console draws it, in a box that holds whatever is fixed inside
 * it. The apps could not be read. Trying again reads until the page is sent 'ex:answer'. An
 * 'ex:busy' event starts a change, during which nothing can be switched.
 */
function OwnButton({ options }) {
  const data = sample(options)
  const [read, setRead] = useState('failed')
  const [tries, setTries] = useState(0)
  const [busy, setBusy] = useState(false)
  const [open, setOpen] = useState(false)
  useEffect(() => {
    const answer = () => setRead((now) => (now === 'reading' ? options.then : now))
    const change = () => setBusy(true)
    window.addEventListener('ex:answer', answer)
    window.addEventListener('ex:busy', change)
    return () => {
      window.removeEventListener('ex:answer', answer)
      window.removeEventListener('ex:busy', change)
    }
  }, [])
  const again = {
    label: 'Try loading apps again',
    disabled: read === 'reading',
    onSelect: () => {
      setTries((count) => count + 1)
      setRead('reading')
    },
  }
  const notice = {
    failed: { text: 'Could not load your apps.', action: again },
    reading: { text: 'Loading your apps...', action: again },
  }[read]
  return h(
    'div',
    null,
    h(
      'header',
      { className: 'ex-own' },
      h(
        ArchwayMenu,
        {
          console: {
            ...consoleAnswer(data, (path) => path),
            /* Two names that begin alike, so typing has to read past the first letters. */
            otherOrgs: [...data.otherOrgs, { id: 'org_lima', name: 'Lima Goods', role: 'member' }],
          },
          appSlug: null,
          onSwitchOrg: () => {},
          notice,
          busy,
          mode: options.theme,
          onOpenChange: setOpen,
        },
        h('button', { type: 'button' }, data.org.name)
      )
    ),
    h(
      'main',
      null,
      h('p', { id: 'ex-menu' }, `The menu is ${open ? 'open' : 'closed'}. Tried ${tries} times.`)
    )
  )
}

export function Example({ options }) {
  if (options.path === '/menu') return h(OwnButton, { options })
  if (options.path === '/editor') return h('div', { 'data-menu': 'hidden' }, h(Frame, { options }))
  if (options.state === 'popover')
    return h(
      Frame,
      { options },
      h(
        Popover,
        { defaultOpen: true },
        h(PopoverTrigger, null, 'Options'),
        h(PopoverContent, { 'aria-label': 'Options' }, h('button', null, 'Sort'))
      )
    )
  if (options.state === 'panel')
    return h(Frame, { options }, h(SidePanel, { title: 'Filters', onClose: () => {} }, 'Status'))
  if (options.modal || options.search === 'dialog') return h(DialogExample, { options })
  if (options.search === 'inline') return h(InlineSearch, { options })
  return h(Frame, { options })
}

/* The app remembers the original button when its own search dialog opens. */
function DialogExample({ options }) {
  const [open, setOpen] = useState(options.modal)
  const [calls, setCalls] = useState(0)
  const origin = useRef(null)
  const owned = options.search === 'dialog'
  function show() {
    origin.current = document.activeElement
    setCalls((n) => n + 1)
    setOpen(true)
  }
  return h(
    Frame,
    { options, searchOverride: owned ? { label: 'Jump to', onOpen: show } : undefined },
    h(
      'button',
      { type: 'button', className: 'aui-frame-button ex-origin', onClick: show },
      owned ? 'Find a ticket' : 'Review draft'
    ),
    h(
      Dialog,
      { open, onOpenChange: setOpen },
      h(
        DialogContent,
        {
          className: 'ex-local-modal',
          'data-opens': calls,
          onCloseAutoFocus: (event) => {
            if (origin.current) {
              event.preventDefault()
              origin.current.focus()
            }
          },
        },
        h(DialogTitle, null, owned ? 'Find a ticket' : 'Review draft'),
        h(
          DialogDescription,
          null,
          owned ? 'Search the inbox.' : 'Check your reply before sending.'
        ),
        h('input', { 'aria-label': owned ? 'Ticket' : 'Reply', className: 'ex-note' })
      )
    )
  )
}

/* Updating an app-owned counter gives the frame a fresh callback after each request. */
function InlineSearch({ options }) {
  const [calls, setCalls] = useState(0)
  const [revision, setRevision] = useState(0)
  const failed = useRef(false)
  useEffect(() => {
    const refresh = () => setRevision((n) => n + 1)
    window.addEventListener('ex:refresh', refresh)
    return () => window.removeEventListener('ex:refresh', refresh)
  }, [])
  const search = {
    label: 'Search the inbox',
    onSearch: async (query, scope) => {
      // Bound a broken caller so this example can report repeated requests without hanging.
      if (calls < 8) setCalls((n) => n + 1)
      if (query === 'retry' && !failed.current) {
        failed.current = true
        throw new Error('Try again')
      }
      return TICKETS.slice(0, 3).map(([name, subject], index) => ({
        id: String(index),
        label: name,
        detail: subject,
        hint: scope,
        onSelect: () => window.location.assign('/inbox/ticket?item=' + index),
      }))
    },
  }
  return h(
    Frame,
    { options, searchOverride: search },
    h(
      'output',
      { className: 'ex-search-count', 'data-calls': calls, 'data-revision': revision },
      'Searches: ' + calls
    )
  )
}

function NewTicket() {
  const [saved, setSaved] = useState(false)
  return h(
    'form',
    {
      className: 'ex-card',
      onSubmit: (event) => {
        event.preventDefault()
        setSaved(true)
      },
    },
    h('label', null, 'Subject', h('input', { className: 'ex-note', required: true })),
    h('label', null, 'Message', h('textarea', { className: 'ex-note', required: true })),
    h('button', { className: 'aui-frame-button aui-frame-button--primary' }, 'Save draft'),
    saved && h('p', { role: 'status' }, 'Draft saved.')
  )
}

function useListFilter(active) {
  const [filter, setFilter] = useState('')
  const [visible, setVisible] = useState(false)
  const input = useRef(null)
  useEffect(() => {
    if (!active) return
    function show(event) {
      if (
        event.key !== '/' ||
        event.defaultPrevented ||
        event.metaKey ||
        event.ctrlKey ||
        event.altKey
      )
        return
      if (
        event.target.closest?.('input, textarea, [contenteditable], [role="dialog"], [role="menu"]')
      )
        return
      event.preventDefault()
      if (visible) input.current.focus()
      else setVisible(true)
    }
    window.addEventListener('keydown', show)
    return () => window.removeEventListener('keydown', show)
  }, [active, visible])
  useEffect(() => {
    if (visible) input.current?.focus()
  }, [visible])
  return {
    filter: filter.trim().toLowerCase(),
    field: h('input', {
      className: 'ex-filter',
      ref: input,
      hidden: !visible,
      type: 'search',
      value: filter,
      placeholder: 'Find in this list',
      'aria-label': 'Find in this list',
      onChange: (event) => setFilter(event.target.value),
      onKeyDown: (event) => {
        if (event.key === 'Escape') {
          event.preventDefault()
          setFilter('')
          setVisible(false)
          document.querySelector('main')?.focus()
        }
      },
    }),
  }
}

function useTheme(initial) {
  const [value, onChange] = useState(initial)
  useEffect(() => {
    const system = window.matchMedia('(prefers-color-scheme: dark)')
    const update = () => {
      document.documentElement.dataset.dsMode =
        value === 'auto' ? (system.matches ? 'dark' : 'light') : value
    }
    update()
    system.addEventListener('change', update)
    return () => system.removeEventListener('change', update)
  }, [value])
  return { value, onChange }
}

function Frame({ options, searchOverride, children }) {
  const data = sample(options)
  const theme = useTheme(options.mode)
  const [orgId, setOrgId] = useState(options.org)
  const [status, setStatus] = useState('')
  const [requested, setRequested] = useState(false)
  const [issue, setIssue] = useState(options.state)
  const [questions, setQuestions] = useState([])
  const [assistantOpen, setAssistantOpen] = useState(options.open === 'assistant')
  const [more, setMore] = useState(false)
  const [drafts, setDrafts] = useState({})
  const [reply, setReply] = useState(
    options.draft ? 'Hi Jon, I can send two replacement bowls.' : ''
  )
  const [view, setView] = useState(options.view)
  const [selected, setSelected] = useState()
  const legacy = useLegacySearch()

  const to = (path, params = {}) => {
    const query = new URLSearchParams(options.keep)
    if (orgId) query.set('org', orgId)
    if (theme.value === 'dark') query.set('mode', theme.value)
    for (const [key, value] of Object.entries(params)) query.set(key, value)
    return path + (query.size ? '?' + query : '')
  }
  const [state, retry] = useConsole(options, consoleAnswer(data, to))
  const answered = typeof state === 'object' && state !== null
  let source = state
  if (answered) {
    const orgs = [state.org, ...state.otherOrgs]
    const org = orgs.find((o) => o.id === orgId) ?? state.org
    source = consoleAnswer(
      {
        ...data,
        org: issue === 'denied' ? { ...org, role: 'member' } : org,
        otherOrgs: orgs.filter((o) => o !== org),
        apps: data.apps.map((app) => ({ ...app, url: to(app.url) })),
      },
      to
    )
  }

  const slug = options.path.split('/')[2]
  const studio =
    options.path.startsWith('/studio/') &&
    (slug === 'console' || data.apps.some((a) => a.slug === slug))
  const inbox =
    ['/', '/inbox'].includes(options.path) || /^\/studio\/helpdesk(?:\/inbox)?$/.test(options.path)
  const page =
    studio && !inbox
      ? studioPage(
          slug,
          data.apps.find((a) => a.slug === slug)?.name ?? 'Console',
          to,
          options.path
        )
      : (PAGES[options.path] ?? PAGES['/inbox'])({ to, data, options, answered })
  const filter = useListFilter(inbox && !issue)
  const pick = (id) => {
    const found = data.stores.find((store) => store.id === id)
    return found && { kind: 'store', ...found }
  }
  const chosen =
    selected ??
    (options.unlisted
      ? UNLISTED
      : pick(issue === 'off' ? 'kiln' : (options.store ?? page.chosen))) ??
    (data.stores.length === 1 ? pick('goods') : { kind: 'all' })
  const key = (choice) => (choice.kind === 'store' ? choice.id : choice.kind)
  const forChoice = (choice) =>
    TICKETS.filter((ticket) => choice.kind === 'all' || ticket[3] === choice.id)
  const tickets = forChoice(chosen)
  const onChoose = (choice) => {
    if (key(chosen) === key(choice)) return
    setSelected(choice)
    setReply(drafts[key(choice)] ?? '')
    setMore(false)
    if (!forChoice(choice).some((t) => t[4] === view)) setView('all')
    if (issue === 'off') setIssue(null)
  }
  const draft =
    inbox && reply.trim()
      ? {
          message:
            'Your reply to Jon Bell is unsent. We will keep it as a draft for when you come back.',
          save: () => {
            if (options.saveFails) throw new Error('Saving failed')
            setDrafts((previous) => ({ ...previous, [key(chosen)]: reply }))
            if (options.saveClears) {
              setReply('')
              return new Promise((resolve) => setTimeout(resolve, 100))
            }
          },
        }
      : undefined
  const own = pick(page.chosen) ?? data.stores[0]
  const store =
    page.stores === 'fixed'
      ? own && { kind: 'fixed', name: own.name, host: own.host }
      : page.stores === 'all'
        ? {
            kind: 'menu',
            chosen,
            onChoose,
            stores: state === 'none' ? data.stores : undefined,
            all:
              data.stores.length > 1
                ? { detail: inbox ? TICKETS.length + ' open tickets' : undefined }
                : undefined,
            summary: inbox && !issue ? tickets.length + ' open' : undefined,
            draft,
            confirmId: options.open === 'confirm' ? 'eu' : undefined,
          }
        : undefined
  const ask = (question) => {
    setAssistantOpen(true)
    setQuestions((asked) => [...asked, question || 'What should I answer first?'])
  }
  const appName = page.appName
  const search = {
    label: page.appSlug ? 'Search ' + appName : 'Search',
    shortcut: '⌘K',
    initialQuery: options.query,
    onSearch: async (query, scope, signal) => {
      if (options.search === 'failed') throw new Error('Search failed')
      if (options.search === 'empty' || issue === 'off' || issue === 'denied') return []
      if (options.search === 'slow' || options.search === 'loading') {
        await new Promise((resolve) => {
          const timer = options.search === 'slow' ? setTimeout(resolve, 1200) : undefined
          signal.addEventListener(
            'abort',
            () => {
              clearTimeout(timer)
              resolve()
            },
            { once: true }
          )
        })
        if (signal.aborted) return []
      }
      return findResults({
        slug: page.appSlug ?? 'console',
        apps: data.apps,
        connected: answered,
        query,
        scope,
        to,
        open: (path) => window.location.assign(path),
      })
    },
    onAsk: options.bare ? undefined : ask,
  }
  if (inbox) {
    const loading = issue === 'loading'
    const count =
      state === 'none' && data.stores.length === 1
        ? { Inbox: 8, Mine: 2, Orders: 3, Returns: 3, Product: 2 }
        : undefined
    page.nav = appMenu('helpdesk', appName, to, 'inbox', false, issue ? {} : count)
    page.context = 'Looking at Inbox, ' + (chosen.name ?? 'all stores')
    if (!issue || loading) {
      const visible = tickets.filter(
        ([name, subject, , , state]) =>
          (view === 'all' || state === view) &&
          (name + ' ' + subject).toLowerCase().includes(filter.filter)
      )
      page.tabs = inboxTabs(
        (path, params) => to(path, { ...params, store: key(chosen) }),
        view,
        tickets,
        loading
      )
      page.actions = { primary: { label: 'New ticket', href: to('/inbox/new') } }
      page.body = loading
        ? h(LoadingInbox)
        : h(
            'div',
            { className: options.compact ? 'ex-compact' : undefined },
            filter.field,
            options.draft &&
              h(
                'label',
                { className: 'ex-draft' },
                'Reply to Jon Bell',
                h('textarea', {
                  className: 'ex-note ex-reply',
                  value: reply,
                  onChange: (event) => setReply(event.target.value),
                })
              ),
            visible.length
              ? h(Inbox, {
                  to,
                  tickets: visible,
                  stores: chosen.kind === 'all' ? data.stores : [],
                  more,
                  onMore: () => setMore(!more),
                })
              : h('p', { role: 'status' }, 'No matching tickets.')
          )
    } else if (issue === 'failed') {
      page.body = h(Notice, {
        title: 'The inbox did not load',
        detail: 'Your tickets are safe. We could not reach Help Desk just now.',
        primary: 'Try again',
        onClick: () => setIssue(null),
        second: 'See status',
        href: to('/studio/console/activity'),
      })
    } else {
      const off = issue === 'off'
      page.nav = { kind: 'menu', groups: [] }
      page.body = h(
        Notice,
        off
          ? {
              title: 'Help Desk is off for Kiln & Co',
              detail:
                'Turn it on to answer customers here. No messages go out until you connect an address.',
              primary: 'Turn on Help Desk',
              onClick: () => window.location.assign(to('/studio/console/apps')),
              second: 'Back to Fieldwork Goods',
              href: to('/inbox', { store: 'goods' }),
            }
          : {
              title: 'You do not have access to Help Desk',
              detail:
                'Maya Chen and Iris Holm can grant access. We will let you know when they reply.',
              primary: requested ? 'Access requested' : 'Ask for access',
              onClick: () => setRequested(true),
              second: 'Console home',
              href: to('/home'),
            }
      )
    }
  }

  const account = {
    name: issue === 'denied' ? 'Theo Park' : 'Maya Chen',
    email: issue === 'denied' ? 'theo@example.com' : 'maya@example.com',
    items: [
      ...(source === 'none'
        ? []
        : [
            {
              label: options.news && state !== 'loading' ? 'Notifications, 3 new' : 'Notifications',
              href: to('/studio/console/settings/notifications'),
            },
            { label: 'My accounts', href: to('/studio/console/settings/my-accounts') },
          ]),
      { label: 'Help', href: to('/studio/helpdesk/settings/help-articles') },
      {
        label: 'Keyboard shortcuts',
        onSelect: () =>
          setStatus('Press Ctrl K or ⌘K for search. Press / to find a ticket in the list.'),
      },
      { label: 'Sign out', onSelect: () => setStatus('Signed out of the example.') },
    ],
    theme,
  }
  if (options.swap) {
    const labels = state === 'loading' ? ['Notifications', 'Help'] : ['Billing', 'Notifications']
    account.items = [...labels, 'Sign out'].map((label) => ({
      label,
      onSelect: () => setStatus('Opened ' + label),
    }))
  }
  if (options.twins && (!options.swap || state !== 'loading')) {
    const pages = state === 'loading' ? ['first', 'second'] : ['second', 'first']
    account.items = [
      ...pages.map((name) => ({ label: 'Open', onSelect: () => setStatus('Opened ' + name) })),
      { label: 'Sign out', onSelect: () => setStatus('Opened Sign out') },
    ]
  }
  const showInbox = inbox && !issue
  const assistant = options.bare
    ? undefined
    : {
        name: 'Assistant',
        open: assistantOpen,
        onOpenChange: setAssistantOpen,
        context: page.context,
        content: h(
          'div',
          { className: 'ex-chat' },
          showInbox && h('p', { className: 'ex-asked' }, 'What should I answer first?'),
          h(
            'p',
            null,
            showInbox
              ? 'Clara Weiss is due a reply in 14 minutes. A draft is ready. Then tackle the three tickets about chipped bowls together.'
              : 'What would you like to know about ' + page.title + '?'
          ),
          showInbox &&
            h(
              'div',
              { className: 'ex-followups' },
              h(
                'a',
                { href: to('/inbox/ticket', { item: 0 }) },
                'Parcel stuck in customs',
                h('span', null, 'Open')
              ),
              h(
                'a',
                { href: to('/inbox', { view: 'ready' }) },
                'Three chipped bowls',
                h('span', null, 'Open')
              )
            ),
          questions.map((q, index) => h('p', { key: index, className: 'ex-asked' }, q))
        ),
        ask: { placeholder: inbox ? 'Ask about this inbox' : 'Ask about this page', onAsk: ask },
      }
  return h(
    AppFrame,
    {
      appSlug: page.appSlug,
      appName,
      appHome:
        page.appSlug === 'helpdesk' ? to('/inbox') : to('/studio/' + (page.appSlug ?? 'console')),
      console: source,
      onSwitchOrg: options.disableSwitch ? undefined : setOrgId,
      onRetryConsole: retry,
      organizationName: source === 'none' ? data.org.name : undefined,
      nav: page.nav,
      title: page.title,
      back: page.back,
      store,
      tabs: page.tabs,
      actions: page.actions,
      search: searchOverride ?? (options.search === 'legacy' ? legacy.control : search),
      approvals:
        options.bare || state === 'none'
          ? undefined
          : { href: to('/studio/action-ledger'), count: data.attention.total ? 4 : 0 },
      account,
      defaultOpen: options.open === 'confirm' ? undefined : options.open,
      assistant,
    },
    children,
    ['late', 'failed'].includes(options.console) && h(MountCount),
    status && h('p', { role: 'status' }, status),
    page.body,
    options.search === 'legacy' && legacy.element
  )
}
