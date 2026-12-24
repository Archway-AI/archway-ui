/* global window */
import { createElement as h, useEffect, useRef, useState } from 'react'
import { AppFrame, ArchwayMenu, AttentionList, StoreIcon } from '../../dist/frame.js'
import { ATTENTION, LONG, NOW, sample, TICKETS } from './data.mjs'

export function readOptions(url) {
  const query = url.searchParams
  const kept = new URLSearchParams(query)
  kept.delete('open')
  return {
    path: url.pathname,
    mode: query.get('mode') === 'dark' ? 'dark' : 'light',
    stores: query.get('stores') ?? 'many',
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
    /* The app's chosen store is one Console does not list. */
    unlisted: query.get('unlisted') === '1',
    /* Without approvals and an assistant, so the app has no tabs of its own. */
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
    TICKETS.map(([who, subject, due]) =>
      h(
        'li',
        { key: who },
        h(
          'a',
          { href: to('/inbox/ticket'), 'aria-current': who === current ? 'true' : undefined },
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
  return received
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

/* The app owns search and its keys. The frame only draws the button. */
function useSearch() {
  const dialog = useRef(null)
  const onOpen = () => dialog.current?.showModal()
  useEffect(() => {
    const onKeyDown = (event) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        onOpen()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])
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
  settings: { id: 'settings', label: 'Store settings', href: '#settings' },
})

const PAGES = {
  '/inbox': ({ to }) => ({
    appSlug: 'helpdesk',
    appName: 'Help Desk',
    title: 'Inbox',
    nav: {
      kind: 'menu',
      currentId: 'inbox',
      groups: [
        {
          items: [
            item('inbox', 'Inbox', 'inbox', to('/inbox'), 14),
            item('mine', 'Mine', 'people', '#mine', 4),
            item('closed', 'Closed', 'check', '#closed'),
          ],
        },
      ],
      settings: { id: 'settings', label: 'Help Desk settings', href: '#settings' },
    },
    stores: 'all',
    context: 'Looking at Inbox',
    body: card(ticketList(to)),
  }),

  '/inbox/ticket': ({ to }) => ({
    appSlug: 'helpdesk',
    appName: 'Help Desk',
    title: 'Glaze chipped on arrival',
    nav: {
      kind: 'list',
      back: { label: 'Inbox', href: to('/inbox'), count: 14 },
      search: { label: 'Search the inbox', href: '#search' },
      children: ticketList(to, 'Jon Bell'),
    },
    stores: 'fixed',
    actions: {
      secondary: [
        { label: 'Assign', onSelect: () => {} },
        { label: 'Close', onSelect: () => {} },
      ],
    },
    context: 'Looking at Jon Bell, one order and two photos',
    body: h(
      'div',
      { className: 'ex-thread' },
      card(h('strong', null, 'Jon Bell'), h('p', null, 'Both moss bowls came with chips.')),
      card(
        h('strong', null, 'Refund $184.00 for 2 moss bowls'),
        h('p', null, 'Hi Jon, sorry about the chips. I have refunded the two bowls.'),
        h('button', { type: 'button', className: 'ex-primary' }, 'Refund and send reply')
      )
    ),
  }),

  '/routes/route': ({ to }) => ({
    appSlug: 'connections',
    appName: 'Connections',
    title: 'Orders to Meta',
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
    body: card(h('p', null, 'Meta signed out at 8:22. 201 events are waiting.')),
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
      settings: { id: 'settings', label: 'Connections settings', href: '#settings' },
    },
    stores: 'all',
    chosen: 'wholesale',
    actions: {
      primary: { label: 'New route', onSelect: () => {} },
      secondary: [{ label: 'Import', onSelect: () => {} }],
    },
    context: 'Looking at Routes',
    body: card(h('p', null, 'Meta signed out at 8:22. 201 events are waiting.')),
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
    appName: 'Home',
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
      stores: '#stores',
      people: '#people',
      attention: to('/home'),
      orgSettings: '#organization',
      mySettings: '#me',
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
  return h(options.path === '/menu' ? OwnButton : Frame, { options })
}

function Frame({ options }) {
  const to = (path) => `${path}${options.keep}`
  const data = sample(options)
  const state = useConsole(options, consoleAnswer(data, to))
  const search = useSearch()
  const answered = typeof state === 'object' && state !== null
  const page = (PAGES[options.path] ?? PAGES['/inbox'])({ to, data, options, answered })
  /* The app keeps a store's name and host with its id, so the header can say it at once. */
  const pick = (id) => {
    const found = data.stores.find((candidate) => candidate.id === id)
    return found && { kind: 'store', ...found }
  }
  const [chosen, setChosen] = useState(
    () =>
      (options.unlisted ? UNLISTED : pick(page.chosen)) ??
      (data.stores.length === 1 ? pick('goods') : { kind: 'all' })
  )
  const [questions, setQuestions] = useState([])

  /* An app with one store names it itself, so it shows before Console answers. */
  const own = data.stores[0]
  const store =
    page.stores === 'fixed'
      ? own && { kind: 'fixed', name: own.name, host: own.host }
      : page.stores === 'all'
        ? {
            kind: 'menu',
            chosen,
            onChoose: setChosen,
            all: data.stores.length > 1 ? {} : undefined,
            none: data.stores.length > 1 ? { detail: 'General inbox' } : undefined,
          }
        : undefined

  return h(
    AppFrame,
    {
      appSlug: page.appSlug,
      appName: page.appName,
      console: state,
      onSwitchOrg: () => {},
      nav: page.nav,
      title: page.title,
      back: page.back,
      store,
      tabs: page.tabs,
      actions: page.actions,
      search: search.control,
      approvals: options.bare
        ? undefined
        : { href: '#approvals', count: data.attention.total ? 4 : 0 },
      account: { name: 'Nora Reyes', items: [{ label: 'Sign out', onSelect: () => {} }] },
      defaultOpen: options.open,
      assistant: options.bare
        ? undefined
        : {
            name: 'Assistant',
            context: page.context,
            content: h(
              'div',
              { className: 'ex-chat' },
              h(
                'p',
                null,
                h(StoreIcon, { kind: 'archway' }),
                ' Three tickets this morning report chipped glaze.'
              ),
              questions.map((question, index) =>
                h('p', { key: index, className: 'ex-asked' }, question)
              )
            ),
            ask: {
              placeholder: 'Ask about this page',
              onAsk: (question) => setQuestions((asked) => [...asked, question]),
            },
          },
    },
    options.console !== 'ready' && h(MountCount),
    page.body,
    search.element
  )
}
