import { createElement as h, useState } from 'react'
import { AppFrame, AttentionList, StoreIcon } from '../../dist/frame.js'
import { ATTENTION, NOW, sample, TICKETS } from './data.mjs'

export function readOptions(url) {
  const query = url.searchParams
  const kept = new URLSearchParams(query)
  kept.delete('open')
  return {
    path: url.pathname,
    mode: query.get('mode') === 'dark' ? 'dark' : 'light',
    stores: query.get('stores') ?? 'many',
    long: query.get('names') === 'long',
    elevenApps: query.get('apps') === '11',
    quiet: query.get('attention') === '0',
    incomplete: query.get('incomplete') === '1',
    open: query.get('open') ?? undefined,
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

const PAGES = {
  '/inbox': ({ to }) => ({
    appSlug: 'helpdesk',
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

  '/review': ({ to }) => ({
    appSlug: 'action-ledger',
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
    chosen: { kind: 'store', id: 'wholesale' },
    actions: {
      primary: { label: 'New route', onSelect: () => {} },
      secondary: [{ label: 'Import', onSelect: () => {} }],
    },
    context: 'Looking at Routes',
    body: card(h('p', null, 'Meta signed out at 8:22. 201 events are waiting.')),
  }),

  '/home': ({ to, data, options }) => ({
    appSlug: null,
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
              data.attention.incomplete.length ? undefined : data.attention.total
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
      h(AttentionList, {
        items: options.quiet ? [] : ATTENTION.filter((entry) => entry.kind !== 'suggestion'),
        suggestions: options.quiet ? [] : ATTENTION.filter((entry) => entry.kind === 'suggestion'),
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

export function Example({ options }) {
  const to = (path) => `${path}${options.keep}`
  const data = sample(options)
  const page = (PAGES[options.path] ?? PAGES['/inbox'])({ to, data, options })
  const preset = data.stores.some((store) => store.id === page.chosen?.id) && page.chosen
  const [chosen, setChosen] = useState(
    preset || (data.stores.length > 1 ? { kind: 'all' } : { kind: 'store', id: 'goods' })
  )
  const [questions, setQuestions] = useState([])

  const store =
    page.stores === 'fixed'
      ? data.stores[0] && { kind: 'fixed', storeId: data.stores[0].id }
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
      org: data.org,
      otherOrgs: data.otherOrgs,
      onSwitchOrg: () => {},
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
      nav: page.nav,
      title: page.title,
      back: page.back,
      store,
      actions: page.actions,
      approvals: { href: '#approvals', count: data.attention.total ? 4 : 0 },
      person: { name: 'Nora Reyes' },
      defaultOpen: options.open,
      assistant: {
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
    page.body
  )
}
