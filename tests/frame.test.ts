import test from 'node:test'
import assert from 'node:assert/strict'
import { createElement as h } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'

/* A reader for server markup, so assertions are about roles and names rather than tags. */
interface Node {
  readonly tag: string
  readonly attrs: Readonly<Record<string, string>>
  readonly children: (Node | string)[]
}

const VOID = new Set(['br', 'hr', 'img', 'input', 'meta', 'link'])

function decode(value: string): string {
  return value
    .replaceAll('&lt;', '<')
    .replaceAll('&gt;', '>')
    .replaceAll('&quot;', '"')
    .replaceAll('&#x27;', "'")
    .replaceAll('&amp;', '&')
}

function parse(html: string): Node {
  const root: Node = { tag: '#root', attrs: {}, children: [] }
  const open: Node[] = [root]
  for (const [token] of html.matchAll(/<[^>]*>|[^<]+/g)) {
    if (token.startsWith('<!')) continue
    if (token.startsWith('</')) {
      open.pop()
      continue
    }
    if (!token.startsWith('<')) {
      open.at(-1)!.children.push(decode(token))
      continue
    }
    const tag = /^<([^\s/>]+)/.exec(token)![1]!
    const attrs: Record<string, string> = {}
    for (const [, name, value] of token
      .slice(tag.length + 1)
      .matchAll(/([^\s=/>]+)(?:="([^"]*)")?/g))
      attrs[name!] = decode(value ?? '')
    const node: Node = { tag, attrs, children: [] }
    open.at(-1)!.children.push(node)
    if (!token.endsWith('/>') && !VOID.has(tag)) open.push(node)
  }
  return root
}

function all(node: Node, match: (node: Node) => boolean): Node[] {
  return node.children.flatMap((child) =>
    typeof child === 'string' ? [] : [...(match(child) ? [child] : []), ...all(child, match)]
  )
}

function text(node: Node): string {
  if (node.attrs['aria-hidden'] === 'true') return ''
  return node.children.map((child) => (typeof child === 'string' ? child : text(child))).join(' ')
}

const name = (node: Node) => (node.attrs['aria-label'] ?? text(node)).replace(/\s+/g, ' ').trim()
const role = (node: Node, value: string) => all(node, (child) => child.attrs.role === value)
const tags = (node: Node, tag: string) => all(node, (child) => child.tag === tag)

function named(nodes: Node[], wanted: string | RegExp): Node {
  const found = nodes.find((node) =>
    typeof wanted === 'string' ? name(node) === wanted : wanted.test(name(node))
  )
  assert.ok(found, `nothing named ${wanted} among: ${nodes.map(name).join(' | ')}`)
  return found
}

const ORG = { id: 'org_1', name: 'Fieldwork Group', role: 'owner' }
const STORES = [
  { id: 'goods', name: 'Fieldwork Goods', host: 'archway' },
  { id: 'wholesale', name: 'Fieldwork Wholesale', host: 'shopify' },
  { id: 'kiln', name: 'Kiln & Co', host: 'archway' },
]
const APPS = [
  { slug: 'flows', name: 'Automations', url: '/flows', group: 'run', storeIds: ['goods'] },
  {
    slug: 'helpdesk',
    name: 'Help Desk',
    url: '/help',
    group: 'engage',
    storeIds: ['goods', 'wholesale'],
  },
  { slug: 'connections', name: 'Connections', url: '/connections', group: 'data', storeIds: [] },
  { slug: 'commerce', name: 'Commerce', url: '/commerce', group: 'sell', storeIds: ['goods'] },
]
const LINKS = {
  home: '/home',
  stores: '/stores',
  attention: '/attention',
  orgSettings: '/org',
  mySettings: '/me',
}
const BASE = {
  appSlug: 'helpdesk',
  org: ORG,
  apps: APPS,
  stores: STORES,
  attention: { total: 7, byApp: { helpdesk: 2, commerce: 5 } },
  links: LINKS,
  title: 'Inbox',
  nav: {
    kind: 'menu',
    currentId: 'inbox',
    groups: [
      {
        items: [
          { id: 'inbox', label: 'Inbox', href: '/inbox', count: 14 },
          { id: 'closed', label: 'Closed', href: '/closed' },
        ],
      },
    ],
  },
}
const STORE_MENU = {
  kind: 'menu',
  chosen: { kind: 'all' },
  onChoose: () => {},
  all: {},
  none: {},
}

async function render(props: Record<string, unknown> = {}): Promise<Node> {
  const frame = await import('../dist/frame.js')
  const Frame = frame.AppFrame as unknown as (props: Record<string, unknown>) => null
  return parse(renderToStaticMarkup(h(Frame, { ...BASE, ...props }, h('p', null, 'Page body'))))
}

test('AppFrame has one main, a skip link to it, and marks only the current page', async () => {
  const page = await render()

  const [main, ...others] = tags(page, 'main')
  assert.equal(others.length, 0)
  assert.match(text(main!), /Page body/)
  assert.equal(named(tags(page, 'a'), 'Skip to main content').attrs.href, `#${main!.attrs.id}`)

  const current = all(page, (node) => node.attrs['aria-current'] === 'page')
  assert.deepEqual(current.map(name), ['Inbox 14'])
})

test('AppFrame turns unsafe links into #, also for an app link component', async () => {
  const page = await render({
    apps: [{ ...APPS[1], url: 'javascript:alert(1)' }],
    links: { ...LINKS, home: 'data:text/html,x', orgSettings: '//evil.example' },
    nav: { kind: 'list', back: { label: 'Inbox', href: 'javascript:alert(2)' }, children: null },
    defaultOpen: 'apps',
    LinkComponent: (props: Record<string, unknown>) => h('a', { ...props, 'data-custom': true }),
  })

  const links = tags(page, 'a')
  assert.ok(
    links.every(
      (link) => link.attrs['data-custom'] !== undefined || link.attrs.href?.startsWith('#')
    )
  )
  for (const wanted of [/^Help Desk/, /^Home/, /^Fieldwork Group settings/, /^Inbox/])
    assert.equal(named(links, wanted).attrs.href, '#', String(wanted))
})

test('the Archway button names the app with no count, and the panel carries the total', async () => {
  const page = await render({ defaultOpen: 'apps' })

  named(tags(page, 'button'), 'Help Desk Fieldwork Group')
  const items = role(page, 'menuitem')
  assert.equal(named(items, /^Attention/).attrs.href, '/attention')
  assert.equal(name(named(items, /^Attention/)), 'Attention 7')
  assert.match(name(named(items, /^Commerce/)), /5 need attention$/)
  assert.equal(named(items, /^Help Desk/).attrs['aria-current'], 'true')

  const quiet = await render({ defaultOpen: 'apps', attention: { total: 0, byApp: {} } })
  assert.equal(name(named(role(quiet, 'menuitem'), /^Attention/)), 'Attention')
})

test('the panel lists Sell, Engage, Data, Run, then the organization links', async () => {
  const page = await render({ defaultOpen: 'apps' })
  const menu = role(page, 'menu')[0]!

  assert.deepEqual(
    role(menu, 'group').map((group) => group.attrs['aria-label']),
    ['Sell', 'Engage', 'Data', 'Run']
  )
  const names = role(menu, 'menuitem').map(name)
  assert.deepEqual(
    names.slice(-4).map((value) => value.replace(/ \d+$/, '')),
    ['Home', 'Stores', 'Fieldwork Group settings', 'My settings']
  )

  const member = await render({ defaultOpen: 'apps', links: { ...LINKS, orgSettings: null } })
  assert.ok(!role(member, 'menuitem').some((item) => name(item).endsWith('Group settings')))
})

test('the store menu lists all, without a store, then stores, and an off store is disabled', async () => {
  const page = await render({ defaultOpen: 'store', store: STORE_MENU })
  const choices = role(page, 'menuitemradio')

  assert.deepEqual(choices.map(name), [
    'All stores 2 on',
    'Without a store',
    'Fieldwork Goods Commerce',
    'Fieldwork Wholesale Shopify',
    'Kiln & Co Commerce Off',
  ])
  assert.deepEqual(
    choices.map((choice) => choice.attrs['aria-disabled'] === 'true'),
    [false, false, false, false, true]
  )
  assert.equal(choices[0]!.attrs['aria-checked'], 'true')
  named(tags(page, 'button'), 'Store All stores')
})

test('a store menu with nothing to offer says there are no stores', async () => {
  const page = await render({
    stores: [],
    store: { kind: 'menu', chosen: { kind: 'none' }, onChoose: () => {} },
  })

  assert.ok(!tags(page, 'button').some((button) => name(button).startsWith('Store ')))
  assert.match(text(page), /No stores/)
})

test('long names stay whole in the accessible name', async () => {
  const long = 'Fieldwork Wholesale and Export Trading Company of the Northern Regions'
  const page = await render({
    org: { ...ORG, name: long },
    stores: [{ id: 'goods', name: `${long} Store`, host: 'archway' }],
    store: { ...STORE_MENU, chosen: { kind: 'store', id: 'goods' } },
  })

  named(tags(page, 'button'), `Help Desk ${long}`)
  named(tags(page, 'button'), `Store ${long} Store`)
})

test('the assistant button says whether its panel is open and points at it', async () => {
  const assistant = { name: 'Assistant', context: 'Looking at Inbox' }
  const closed = await render({ assistant })
  const opened = await render({ assistant: { ...assistant, open: true, onOpenChange: () => {} } })

  for (const [page, expanded] of [
    [closed, 'false'],
    [opened, 'true'],
  ] as const) {
    const button = named(tags(page, 'button'), 'Assistant')
    assert.equal(button.attrs['aria-expanded'], expanded)
    assert.equal(all(page, (node) => node.attrs.id === button.attrs['aria-controls']).length, 1)
  }
  assert.equal(role(closed, 'dialog').length, 0)
  const [dialog] = role(opened, 'dialog')
  assert.equal(name(tags(dialog!, 'h2')[0]!), 'Assistant')
  named(tags(dialog!, 'button'), 'Close Assistant')
})

test('AppIcon and StoreIcon are decorative beside a name and labelled on their own', async () => {
  const frame = await import('../dist/frame.js')

  assert.match(renderToStaticMarkup(h(frame.AppIcon, { slug: 'reviews' })), /aria-hidden="true"/)
  assert.match(
    renderToStaticMarkup(h(frame.AppIcon, { slug: 'reviews', label: 'Reviews' })),
    /role="img" aria-label="Reviews"/
  )
  assert.match(renderToStaticMarkup(h(frame.AppIcon, { slug: 'links', label: 'Links' })), />L</)

  const org = renderToStaticMarkup(
    h(frame.StoreIcon, { kind: 'organization', name: 'Fieldwork Group' })
  )
  assert.match(org, />FG</)
  assert.match(
    renderToStaticMarkup(h(frame.StoreIcon, { kind: 'shopify', label: 'Shopify store' })),
    /aria-label="Shopify store"/
  )
})
