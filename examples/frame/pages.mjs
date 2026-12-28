/* The example describes pages. AppFrame supplies the navigation for every app. */
import { createElement as h } from 'react'
import { AppIcon, AssistantBadge } from '../../dist/frame.js'
import { TICKETS } from './data.mjs'

const group = (label, ...pages) => ({ label, pages })
const first = (...pages) => group(undefined, ...pages)
const check = (...pages) => group('Check', ...pages)

const navigation = {
  console: [first('Home', 'Activity'), group('Organization', 'Stores', 'Apps', 'People')],
  commerce: [
    first('Home', 'Orders', 'Products', 'Customers'),
    group('Sell', 'Discounts', 'Content', 'Markets', 'Marketing'),
    group('Money', 'Finance', 'Analytics'),
  ],
  subscriptions: [
    first('Overview', 'Subscriptions', 'Orders', 'Customers'),
    group('Offer', 'Plans and gifts'),
    group('Keep', 'Retention', 'Payment recovery'),
    check('Forecast', 'Migrations'),
  ],
  reviews: [
    first('Overview', 'Reviews', 'Questions'),
    group('Collect', 'Requests', 'Samples'),
    group('Show', 'Widgets', 'Checkout', 'Catalog and feeds'),
    check('Reports', 'Activity'),
  ],
  convert: [
    first('Overview', 'Experiments'),
    group('Offer', 'Rulesets', 'Blocks', 'Promos'),
    group('Ask and land', 'Surveys', 'Landing pages'),
    check('Publish', 'Activity'),
  ],
  campaigns: [
    first('Overview', 'Campaigns', 'Flows', 'Text messages'),
    group('People', 'Audience', 'Sign-up forms'),
    group('Make', 'Content', 'Coupons'),
    check('Reports', 'Deliverability'),
  ],
  helpdesk: [
    first('Inbox', 'Mine', 'Snoozed', 'Closed'),
    group('Queues', 'Orders', 'Returns', 'Product'),
    check('Reports', 'Quality'),
  ],
  crm: [
    first('Today', 'Inbox', 'Pipeline'),
    group('Records', 'Companies', 'People', 'Deals', 'Lists'),
    check('Reports', 'Agents'),
  ],
  connections: [
    first('Overview', 'Routes', 'Sources', 'Destinations'),
    group('People', 'Profiles', 'Audiences', 'Traits', 'Do not contact'),
    group('Data', 'Models', 'Warehouse syncs'),
    check('Activity', 'Event rules'),
  ],
  attribution: [
    first('Overview', 'Explore'),
    group('Attribution', 'Channels', 'Ads', 'Products', 'Journeys'),
    group('Growth', 'Customers', 'Targets', 'Lift tests', 'Budget'),
    group('Reports', 'Commerce', 'Discount codes', 'Landing pages', 'Support', 'Subscriptions'),
    check('Data health'),
  ],
  flows: [first('Automations', 'Runs'), group('Build', 'Templates', 'App steps')],
  'action-ledger': [
    first('Approvals', 'Activity', 'Receipts', 'Brief'),
    group('Control', 'Rules', 'Stop switches', 'Agents and keys'),
  ],
  knowledge: [first('Home', 'Library', 'Proposals'), check('Health', 'Map', 'Search tests')],
  content: [
    first('Documents', 'Changes', 'Media'),
    group('Site', 'Menus', 'Help center', 'Redirects'),
    check('Published'),
  ],
  links: [
    first('Links', 'Reports', 'Folders'),
    group('Partners', 'Partners', 'Payouts'),
    check('Activity', 'Deliveries'),
  ],
}
const settings = {
  console: [
    group(
      'Fieldwork Group',
      'General',
      'Billing',
      'Connected accounts',
      'Account access',
      'API keys',
      'Custom apps'
    ),
    group('Maya Chen', 'Profile', 'My accounts', 'Notifications'),
  ],
  commerce: [
    group('Store', 'General', 'People and access', 'Plan and billing', 'Domains', 'Languages'),
    group(
      'Selling',
      'Payments',
      'Checkout',
      'Customer accounts',
      'Shipping and locations',
      'Taxes',
      'Returns and policies'
    ),
    group('Messages and data', 'Notifications', 'Customer privacy', 'Custom fields', 'Search'),
    group('Connect', 'Apps and services', 'Events and pixels', 'Import'),
  ],
  subscriptions: [
    first('Customer account', 'Look', 'Orders', 'Messages', 'Failed payments'),
    group('Connect', 'Services', 'Developers', 'Billing', 'Activity'),
  ],
  reviews: [first('Setup', 'Review rules', 'Services', 'Billing', 'Import and export')],
  convert: [first('General', 'Services', 'Import and export')],
  campaigns: [
    first('Sending', 'Texts', 'App messages', 'Brand'),
    group('Data', 'Move from another tool', 'Usage and billing', 'Import and export', 'Activity'),
  ],
  helpdesk: [
    first('General', 'Channels', 'Reply times', 'Customer rating'),
    group('Answers', 'Help articles', 'Macros', 'Rules', 'Order topics', 'Self-service'),
  ],
  crm: [
    group('Records', 'Stages', 'Fields and objects', 'Products and prices', 'Forms'),
    group('Work', 'Rules', 'Playbooks', 'Calendar', 'Alerts'),
    group('Control', 'Roles', 'Mail and services', 'Developers'),
  ],
  connections: [first('General', 'Safety', 'Matching people', 'Import and export')],
  attribution: [first('What counts', 'Credit', 'Alerts', 'Costs')],
  flows: [first('General', 'Services', 'Versions')],
  'action-ledger': [first('General', 'Alerts', 'Keep and export')],
  knowledge: [first('Collections', 'Connect agents', 'Access')],
  content: [first('General', 'Brand', 'Publishing')],
  links: [first('Domains', 'Link tags', 'Folders and access', 'Deliveries', 'Data and privacy')],
}

const counts = {
  console: { Home: 7, Stores: 4, People: 9 },
  commerce: { Orders: 3 },
  subscriptions: { 'Payment recovery': 4 },
  reviews: { Reviews: 3, Questions: 2 },
  convert: { Experiments: 1 },
  campaigns: { Campaigns: 1, Flows: 1, 'Text messages': 4 },
  helpdesk: { Inbox: 14, Mine: 4, Orders: 9, Returns: 3, Product: 2 },
  crm: { Today: 6, Inbox: 3 },
  connections: { Routes: 1 },
  flows: { Runs: 1 },
  'action-ledger': { Approvals: 4 },
  knowledge: { Library: 214, Proposals: 3 },
  content: { Changes: 2 },
}
const icons = {
  Home: 'home',
  Overview: 'home',
  Today: 'home',
  Activity: 'clock',
  Orders: 'receipt',
  Stores: 'store',
  Products: 'grid',
  Customers: 'people',
  Apps: 'grid',
  People: 'people',
  Subscriptions: 'refresh',
  Reviews: 'star',
  Questions: 'inbox',
  Campaigns: 'mail',
  Inbox: 'inbox',
  Mine: 'people',
  Snoozed: 'clock',
  Closed: 'check',
  Returns: 'refresh',
  Product: 'grid',
  Reports: 'chart',
  Quality: 'star',
  Routes: 'route',
  Automations: 'flow',
  Runs: 'clock',
  Approvals: 'check',
  Receipts: 'receipt',
  Links: 'chain',
  Documents: 'page',
  Profiles: 'contact',
  Agents: 'people',
  General: 'gear',
  Channels: 'mail',
  'Reply times': 'clock',
  'Customer rating': 'star',
  'Help articles': 'page',
  Rules: 'flow',
  Library: 'book',
  Proposals: 'page',
  Health: 'check',
  Map: 'flow',
  'Search tests': 'target',
  'Plans and gifts': 'bag',
  Retention: 'trend',
  'Payment recovery': 'receipt',
  Forecast: 'chart',
  Migrations: 'arrow',
  Experiments: 'trend',
  Rulesets: 'flow',
  Blocks: 'grid',
  Promos: 'bag',
  Surveys: 'inbox',
  Publish: 'arrow',
  Flows: 'flow',
  'Text messages': 'inbox',
  Audience: 'people',
  Coupons: 'receipt',
  Deliverability: 'check',
  Pipeline: 'trend',
  Companies: 'building',
  Deals: 'receipt',
  Lists: 'grid',
  Sources: 'store',
  Destinations: 'arrow',
  Audiences: 'target',
  'Warehouse syncs': 'refresh',
  'Event rules': 'check',
  Explore: 'chart',
  Ads: 'grid',
  Journeys: 'flow',
  Targets: 'target',
  'Lift tests': 'trend',
  Budget: 'receipt',
  Commerce: 'bag',
  Support: 'inbox',
  'Data health': 'check',
  'App steps': 'grid',
  'Stop switches': 'warning',
  'Agents and keys': 'contact',
  Media: 'grid',
  Changes: 'clock',
  Published: 'check',
  Redirects: 'arrow',
  Folders: 'grid',
  Partners: 'people',
  Payouts: 'receipt',
  Deliveries: 'arrow',
}
const pageId = (label) => label.toLowerCase().replaceAll(' ', '-')
const base = (slug) => '/studio/' + slug

export function appMenu(slug, name, to, current, editing = false, numbers = counts[slug]) {
  const root = base(slug)
  const pages = (editing ? settings : navigation)[slug] ?? [first('Overview')]
  const groups = pages.map(({ label, pages }) => ({
    label,
    items: pages.map((label) => {
      const id = pageId(label)
      return {
        id,
        label,
        icon: icons[label] ?? (editing ? 'gear' : 'page'),
        count: editing ? undefined : numbers?.[label],
        href: to(root + (editing ? '/settings/' : '/') + id),
      }
    }),
  }))
  const home = groups[0].items[0]
  const selected = groups.flatMap((g) => g.items).find((i) => i.id === current) ?? home
  return {
    kind: 'menu',
    groups,
    currentId: selected.id,
    ...(editing
      ? { back: { label: 'Back to ' + name, href: to(root) } }
      : {
          settings: {
            id: 'settings',
            label: ({ commerce: 'Store', console: 'Organization' }[slug] ?? name) + ' settings',
            href: to(root + '/settings'),
          },
        }),
  }
}

const records = {
  console: ['Fieldwork EU', 'Store connected', 'stores'],
  commerce: ['Serving bowl, moss', '84 in stock', 'products'],
  subscriptions: ['Seasonal tableware', 'Quarterly plan with 32 customers', 'subscriptions'],
  reviews: ['Four reviews mention chipped edges', 'Serving bowl, moss', 'reviews'],
  convert: ['Free delivery offer', 'Experiment running', 'experiments'],
  campaigns: ['Winter glaze', 'Email awaiting approval', 'campaigns'],
  helpdesk: ['Returns and exchanges', 'Published help article', 'settings/help-articles'],
  crm: ['Studio North', 'Trade account', 'companies'],
  connections: ['Orders to fulfillment', 'Route needs attention', 'routes'],
  attribution: ['Sales by channel', 'Report updated today', 'channels'],
  flows: ['Welcome series', 'Six runs today', 'runs'],
  'action-ledger': ['Refund two bowls', 'Awaiting approval', 'approvals'],
  knowledge: ['Returns policy', 'Last updated this morning', 'library'],
  content: ['Moss bowl care instructions', 'New draft', 'documents'],
  links: ['Winter collection', 'Six visits today', 'links'],
}

export function studioPage(slug, name, to, path) {
  const [, , , section, setting] = path.split('/')
  const editing = section === 'settings'
  const nav = appMenu(slug, name, to, editing ? setting : section, editing)
  const items = nav.groups.flatMap((g) => g.items)
  const selected = items.find((i) => i.id === nav.currentId)
  return {
    appSlug: slug === 'console' ? null : slug,
    appName: name,
    title: selected.label,
    nav,
    stores: slug === 'console' ? undefined : 'all',
    context: 'Looking at ' + selected.label,
    body: h(
      'section',
      { className: 'ex-directory' },
      h('h2', null, editing ? name + ' settings' : 'Recent activity'),
      editing
        ? h('p', null, 'Managing ' + selected.label.toLowerCase() + ' for ' + name + '.')
        : h(
            'p',
            null,
            h(
              'a',
              { href: to(base(slug) + '/' + (records[slug]?.[2] ?? 'overview')) },
              records[slug]?.[0] ?? selected.label
            ),
            h('span', null, records[slug]?.[1])
          )
    ),
  }
}

const status = { ready: 'Reply ready', approval: 'Waiting for approval' }
export function inboxTabs(to, view, tickets, loading) {
  const pages = ['all', 'ready', 'approval'].filter(
    (id) => loading || id === 'all' || tickets.some((t) => t[4] === id)
  )
  return {
    currentId: view,
    pages: pages.map((id) => ({
      id,
      label: status[id] ?? 'All',
      href: to('/inbox', { view: id }),
      count: loading ? undefined : tickets.filter((t) => id === 'all' || t[4] === id).length,
    })),
  }
}

export function Inbox({ to, tickets, stores, more, onMore }) {
  const multiple = stores.length > 1
  const rows = tickets.slice(0, more ? tickets.length : 10)
  return h(
    'div',
    { className: 'ex-inbox' },
    h(
      'div',
      { className: 'ex-grid', 'data-multiple': multiple },
      h(
        'div',
        { className: 'ex-head', 'aria-hidden': true },
        h('span', null, 'Customer'),
        h('span', null, 'Ticket'),
        multiple && h('span', null, 'Store'),
        h('span', null, 'State'),
        h('span', null, 'Due in')
      ),
      rows.map((ticket) => {
        const [who, subject, due, id, state] = ticket
        return h(
          'a',
          {
            className: 'ex-row',
            key: who,
            href: to('/inbox/ticket', { item: TICKETS.indexOf(ticket) }),
          },
          h('span', { className: 'ex-who' }, who),
          h('span', { className: 'ex-subject' }, subject),
          multiple &&
            h('span', { className: 'ex-store' }, stores.find((store) => store.id === id)?.name),
          h(
            'span',
            { className: 'ex-state', 'data-state': state },
            state === 'ready' && h(AssistantBadge, { size: 14, decorative: true }),
            status[state]
          ),
          h('span', { className: 'ex-due' }, due)
        )
      }),
      tickets.length > 10 &&
        h(
          'div',
          { className: 'ex-foot' },
          h('span', null, '1 to ' + rows.length + ' of ' + tickets.length),
          h(
            'button',
            { className: 'aui-frame-button', onClick: onMore, type: 'button' },
            more ? 'Show fewer' : 'Show more'
          )
        )
    )
  )
}

export function LoadingInbox() {
  return h(
    'div',
    { className: 'ex-loading', role: 'status' },
    h('span', { className: 'aui-frame-sr' }, 'Loading inbox'),
    Array.from({ length: 9 }, (_, index) =>
      h(
        'div',
        { key: index, 'aria-hidden': true },
        h('span'),
        h('span', { style: { width: 45 + ((index * 11) % 32) + '%' } }),
        h('span')
      )
    )
  )
}

export function Notice({ title, detail, primary, onClick, second, href }) {
  return h(
    'section',
    { className: 'ex-notice' },
    h(AppIcon, { slug: 'helpdesk', size: 'lg' }),
    h('h2', null, title),
    h('p', null, detail),
    h(
      'div',
      null,
      h(
        'button',
        { className: 'aui-frame-button aui-frame-button--primary', onClick, type: 'button' },
        primary
      ),
      second && h('a', { className: 'aui-frame-button', href }, second)
    )
  )
}

/* App-owned results and local sample actions. Search never sends data off this page. */
export function findResults({ slug, apps, connected, query, scope, to, open }) {
  const search = query.trim().toLowerCase()
  const results = []
  function add(id, label, detail, group, hint, path, keywords = '', icon) {
    if (![label, detail, hint, keywords].some((word) => word?.toLowerCase().includes(search)))
      return
    results.push({ id, label, detail, group, hint, icon, onSelect: () => open(path) })
  }
  const everywhere = connected && scope === 'everywhere'
  if (slug === 'helpdesk' || everywhere) {
    const indices = search ? TICKETS.map((_, index) => index) : [1, 0]
    for (const index of indices) {
      const [who, subject, due] = TICKETS[index]
      const bowls = [1, 2, 4].includes(index)
      const detail = search
        ? who + (bowls && index !== 4 ? (index === 1 ? ', 2 moss bowls' : ', 1 moss bowl') : '')
        : who + ', ' + due + ' left'
      add(
        'ticket-' + index,
        subject,
        detail,
        search ? 'Tickets' : 'Recent',
        search ? due + ' left' : 'Ticket',
        to('/inbox/ticket', { item: index }),
        bowls ? 'moss bowl' : '',
        who
          .split(' ')
          .map((word) => word[0])
          .join('')
      )
    }
  }
  const allApps = [{ slug: 'console', name: 'Console' }, ...apps]
  const current = allApps.find((app) => app.slug === slug)
  function addRecord(app) {
    const row = records[app.slug]
    if (!row) return
    const [label, detail, id] = row
    const own = slug === app.slug
    add(
      app.slug,
      label,
      detail,
      own ? 'Recent' : 'In other apps',
      own ? (app.name === 'Help Desk' ? 'Help article' : app.name) : app.name,
      to(base(app.slug) + '/' + id),
      ['commerce', 'campaigns', 'reviews'].includes(app.slug) ? 'moss bowl' : '',
      h(AppIcon, { slug: app.slug, size: 'sm' })
    )
  }
  if (current) addRecord(current)
  // The inbox suggests related products, campaigns and reviews. Everywhere also
  // searches the rest of the connected apps, including the content library.
  if (connected) {
    for (const app of allApps) {
      const related =
        slug === 'helpdesk' && search && ['commerce', 'campaigns', 'reviews'].includes(app.slug)
      if (app !== current && (everywhere || related)) addRecord(app)
    }
  }
  if (slug === 'helpdesk') {
    add('new', 'New ticket', undefined, 'Do', 'C', to('/inbox/new'))
    add(
      'reply',
      'Reply times',
      undefined,
      'Do',
      'Help Desk settings',
      to('/studio/helpdesk/settings/reply-times')
    )
  }
  const groups = navigation[slug] ?? []
  for (const { pages } of groups) {
    for (const label of pages) {
      if (!search && (slug === 'helpdesk' || results.length >= 5)) continue
      add(
        'page-' + label,
        label,
        undefined,
        'Pages',
        current?.name,
        to(base(slug) + '/' + pageId(label))
      )
    }
  }
  return results
}
