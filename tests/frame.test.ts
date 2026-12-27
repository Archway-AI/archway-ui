import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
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
/* What is drawn but not read out, where a screen reader gets other words. */
const drawn = (node: Node) =>
  all(node, (child) => child.attrs['aria-hidden'] === 'true').map((child) =>
    child.children.join('')
  )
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
const OTHER_ORG = { id: 'org_2', name: 'Atelier', role: 'member' }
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
  people: '/people',
  attention: '/attention',
  orgSettings: '/org',
  mySettings: '/me',
}
const ANSWER = {
  org: ORG,
  otherOrgs: [],
  apps: APPS,
  stores: STORES,
  attention: { total: 7, byApp: { helpdesk: 2, commerce: 5 }, incomplete: [] },
  links: LINKS,
}
/* Console's answer with parts of it changed. */
const answered = (over: Record<string, unknown>) => ({ console: { ...ANSWER, ...over } })
const BASE = {
  appSlug: 'helpdesk',
  appName: 'Help Desk',
  console: ANSWER,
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
const GOODS = { kind: 'store', id: 'goods', name: 'Fieldwork Goods', host: 'archway' }
/* A store Console's list does not have. */
const ATELIER = { kind: 'store', id: 'atelier', name: 'Fieldwork Atelier', host: 'shopify' }

async function render(props: Record<string, unknown> = {}): Promise<Node> {
  const frame = await import('../dist/frame.js')
  const Frame = frame.AppFrame as unknown as (props: Record<string, unknown>) => null
  return parse(renderToStaticMarkup(h(Frame, { ...BASE, ...props }, h('p', null, 'Page body'))))
}

/* An app's own tokens, scoped to its surface the way an app's stylesheet writes them. */
const APP_TOKENS = `
[data-ds-surface='app'] { --ds-ground: app-light; }
[data-ds-surface='app'][data-ds-mode='dark'] { --ds-ground: app-dark; }
`
const SIMPLE_SELECTOR = /^(?::root|\.[\w-]+|\[[\w-]+=['"][\w-]+['"]\])+$/

function matches(element: Node, part: string): boolean {
  if (part === ':root') return element.tag === 'html'
  if (part.startsWith('.')) return (element.attrs.class ?? '').split(' ').includes(part.slice(1))
  const [, attribute, value] = /\[([\w-]+)=['"]([\w-]+)['"]\]/.exec(part)!
  return element.attrs[attribute!] === value
}

/* The cascade and inheritance for one custom property, down a chain of elements. */
function tokenAt(css: string, chain: readonly Node[], property: string): string | undefined {
  const rules = css.replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/([^{}]+)\{([^{}]*)\}/g)
  const declaring = [...rules].flatMap(([, selectors, body]) => {
    const found = new RegExp(`(?:^|;)\\s*${property}:\\s*([^;]+)`).exec(body!)
    return found ? selectors!.split(',').map((s) => [s.trim(), found[1]!.trim()] as const) : []
  })
  let value: string | undefined
  for (const element of chain) {
    let best = 0
    for (const [selector, declared] of declaring) {
      assert.match(selector, SIMPLE_SELECTOR, 'a token rule this test cannot read')
      const parts = selector.match(/:root|\.[\w-]+|\[[^\]]+\]/g)!
      if (parts.length >= best && parts.every((part) => matches(element, part))) {
        best = parts.length
        value = declared
      }
    }
  }
  return value
}

const chains = (node: Node, above: readonly Node[]): Node[][] =>
  node.children.flatMap((child) =>
    typeof child === 'string' ? [] : [[...above, child], ...chains(child, [...above, child])]
  )

test("AppFrame takes an app's own light and dark tokens from the document", async () => {
  const sheets = await Promise.all(
    ['styles.css', 'shell.css'].map((file) =>
      readFile(new URL(`../dist/${file}`, import.meta.url), 'utf8')
    )
  )
  const css = [...sheets, APP_TOKENS].join('\n')

  for (const [document, mode, wanted] of [
    ['dark', undefined, 'app-dark'],
    ['light', undefined, 'app-light'],
    ['light', 'dark', 'app-dark'],
    ['dark', 'light', 'app-light'],
  ] as const) {
    const root: Node = {
      tag: 'html',
      attrs: { 'data-ds-surface': 'app', 'data-ds-theme': 'archway', 'data-ds-mode': document },
      children: [],
    }
    const page = await render({ defaultOpen: 'apps', ...(mode ? { mode } : {}) })
    const got = new Set(chains(page, [root]).map((chain) => tokenAt(css, chain, '--ds-ground')))

    assert.deepEqual([...got], [wanted], `document ${document}, mode ${mode ?? 'left out'}`)
  }
})

test('AppFrame has one main, a skip link to it, and marks only the current page', async () => {
  const page = await render()

  const [main, ...others] = tags(page, 'main')
  assert.equal(others.length, 0)
  assert.match(text(main!), /Page body/)
  assert.equal(named(tags(page, 'a'), 'Skip to main content').attrs.href, `#${main!.attrs.id}`)

  const current = all(page, (node) => node.attrs['aria-current'] === 'page')
  assert.deepEqual(current.map(name), ['Inbox 14'])
})

/* Commerce's menu, where an entry has pages of its own. */
const SHOP_MENU = (currentId: string) => ({
  kind: 'menu',
  currentId,
  groups: [
    {
      items: [
        {
          id: 'orders',
          label: 'Orders',
          href: '/orders',
          count: 5,
          pages: [
            { id: 'drafts', label: 'Drafts', href: '/drafts', count: 2 },
            { id: 'returns', label: 'Returns', href: 'javascript:alert(1)' },
          ],
        },
        {
          id: 'products',
          label: 'Products',
          href: '/products',
          pages: [{ id: 'collections', label: 'Collections', href: '/collections' }],
        },
      ],
    },
  ],
})

test('a menu entry lists its pages below it while it or one of them is open', async () => {
  for (const [currentId, wanted, current] of [
    ['orders', ['Orders 5', 'Drafts 2', 'Returns', 'Products'], 'Orders 5'],
    ['drafts', ['Orders 5', 'Drafts 2', 'Returns', 'Products'], 'Drafts 2'],
    ['products', ['Orders 5', 'Products', 'Collections'], 'Products'],
    ['elsewhere', ['Orders 5', 'Products'], undefined],
  ] as const) {
    const menu = named(tags(await render({ nav: SHOP_MENU(currentId) }), 'nav'), 'Help Desk')
    const links = tags(menu, 'a')

    assert.deepEqual(links.map(name), wanted, `menu on ${currentId}`)
    assert.deepEqual(
      links.filter((link) => link.attrs['aria-current']).map(name),
      current ? [current] : [],
      `current on ${currentId}`
    )
  }
})

test('the pages of a menu entry are a list inside it, and their links are made safe', async () => {
  const menu = named(tags(await render({ nav: SHOP_MENU('orders') }), 'nav'), 'Help Desk')
  const [orders] = tags(menu, 'li')
  const [pages] = tags(orders!, 'ul')

  assert.deepEqual(tags(pages!, 'a').map(name), ['Drafts 2', 'Returns'])
  assert.equal(named(tags(pages!, 'a'), 'Returns').attrs.href, '#')
})

test('menu and tab counts distinguish zero, loading and an omitted count', async () => {
  const pages = [
    { id: 'all', label: 'All', href: '/', count: 0, showZero: true },
    { id: 'open', label: 'Waiting', href: '/open', count: 7, countLoading: true },
    { id: 'first', label: 'First load', href: '/first', countLoading: true },
    { id: 'closed', label: 'Closed', href: '/closed', count: 0 },
    { id: 'other', label: 'Other', href: '/other', showZero: true },
  ]
  const page = await render({
    nav: { kind: 'menu', currentId: 'all', groups: [{ items: pages }] },
    tabs: { currentId: 'all', pages },
  })
  for (const label of ['Help Desk', 'Inbox pages']) {
    const nav = named(tags(page, 'nav'), label)
    assert.deepEqual(tags(nav, 'a').map(name), [
      'All 0',
      'Waiting, count loading',
      'First load, count loading',
      'Closed',
      'Other',
    ])
    assert.equal(classed(nav, 'aui-frame-count').length, 3)
    for (const link of tags(nav, 'a').slice(1, 3)) assert.deepEqual(drawn(link), ['…'])
  }
})

test('tabs are a row of links in the page, before its content, named after the title', async () => {
  const page = await render({
    title: 'Reviews',
    tabs: {
      currentId: 'requests',
      pages: [
        { id: 'overview', label: 'Overview', href: '/' },
        { id: 'requests', label: 'Requests', href: '/requests', count: 3 },
        { id: 'widgets', label: 'Widgets', href: 'javascript:alert(1)' },
      ],
    },
  })
  const [main] = tags(page, 'main')
  const tabs = named(tags(main!, 'nav'), 'Reviews pages')
  const links = tags(tabs, 'a')

  assert.equal(main!.children[0], classed(page, 'aui-frame__heading')[0])
  assert.equal(main!.children[1], tabs)
  assert.deepEqual(links.map(name), ['Overview', 'Requests 3', 'Widgets'])
  assert.deepEqual(
    links.map((link) => link.attrs['aria-current']),
    [undefined, 'page', undefined]
  )
  assert.equal(links[2]!.attrs.href, '#')
})

test('a list beside a page is named by its label, or else by its link back', async () => {
  const list = { kind: 'list', back: { label: 'Back to store', href: '/' }, children: null }
  for (const [nav, wanted] of [
    [list, 'Back to store'],
    [{ ...list, label: 'Settings' }, 'Settings'],
  ] as const) {
    const column = named(tags(await render({ nav }), 'nav'), wanted)
    assert.equal(name(tags(column, 'a')[0]!), 'Back to store')
  }
})

test('without tabs, or with none to show, the page has no second menu', async () => {
  for (const tabs of [undefined, { pages: [] }]) {
    const [main] = tags(await render({ tabs }), 'main')
    assert.equal(tags(main!, 'nav').length, 0)
  }
})

test('the frame makes links safe before handing them to the app router', async () => {
  const unsafe = 'javascript:alert(1)'
  const props = {
    ...answered({
      otherOrgs: [OTHER_ORG],
      apps: [{ ...APPS[1], url: unsafe }, APPS[0]],
      links: {
        ...LINKS,
        home: 'data:text/html,x',
        orgSettings: '//evil.example',
        invite: unsafe,
        newOrg: unsafe,
        turnOnApp: unsafe,
        addStore: unsafe,
      },
    }),
    onSwitchOrg: () => {},
    LinkComponent: (props: Record<string, unknown>) => h('a', { ...props, 'data-custom': true }),
  }
  const check = (page: Node, names: (string | RegExp)[]) => {
    const links = tags(page, 'a')
    for (const wanted of names) {
      const { attrs } = named(links, wanted)
      assert.equal(attrs['data-custom'], 'true')
      assert.equal(attrs.href, '#', String(wanted))
    }
  }
  const list = { kind: 'list', back: { label: 'Inbox', href: unsafe }, children: null }
  const page = await render({ ...props, nav: list, defaultOpen: 'apps' })
  check(tags(page, 'header')[0]!, ['Help Desk', 'Fieldwork Group'])
  check(page, ['Inbox'])
  check(role(page, 'dialog')[0]!, [/^Help Desk/, 'Console home', 'Turn on an app'])
  check(await render({ ...props, defaultOpen: 'org' }), [
    'Organization settings',
    'Invite people',
    'New organization',
  ])
  check(await render({ ...props, store: STORE_MENU, defaultOpen: 'store' }), ['Add a store'])
  check(
    await render({ ...props, appHome: unsafe, approvals: { href: unsafe }, defaultOpen: 'menu' }),
    ['Help Desk', 'Approvals']
  )
})

test('AppFrame turns an unsafe menu link into # before an app link component gets it', async () => {
  const page = await render({
    nav: {
      kind: 'menu',
      groups: [{ items: [{ id: 'a', label: 'Script', href: 'javascript:alert(1)' }] }],
      settings: { id: 's', label: 'Menu settings', href: '//evil.example' },
    },
    LinkComponent: (props: Record<string, unknown>) => h('a', props),
  })

  for (const wanted of ['Script', 'Menu settings'])
    assert.equal(named(tags(page, 'a'), wanted).attrs.href, '#', wanted)
})

test('the standalone menu carries the attention total and marks the current app', async () => {
  const page = await menu({ appSlug: 'helpdesk' })
  named(tags(page, 'button'), 'Fieldwork Group')
  const items = role(page, 'menuitem')
  assert.equal(named(items, /^Attention/).attrs.href, '/attention')
  assert.equal(name(named(items, /^Attention/)), 'Attention 7')
  assert.match(name(named(items, /^Commerce/)), /5 need attention$/)
  assert.equal(named(items, /^Help Desk/).attrs['aria-current'], 'true')

  const quiet = await menu(answered({ attention: NOTHING_WAITS }))
  assert.equal(name(named(role(quiet, 'menuitem'), /^Attention/)), 'Attention All clear')
})

const WITHOUT_ANSWER = ['loading', 'unavailable', 'none'] as const

test('without an answer, AppFrame draws what the app knows and nothing it does not', async () => {
  for (const console of WITHOUT_ANSWER) {
    const page = await render({
      console,
      store: { kind: 'fixed', name: 'Fieldwork Goods', host: 'archway' },
      actions: { primary: { label: 'Reply', onSelect: () => {} } },
      assistant: { name: 'Assistant' },
      defaultOpen: 'apps',
    })

    assert.equal(name(tags(page, 'h1')[0]!), 'Inbox')
    assert.match(text(page), /Help Desk/)
    assert.match(text(page), /Fieldwork Goods/)
    named(tags(page, 'a'), 'Inbox 14')
    named(tags(page, 'button'), 'Reply')
    assert.equal(named(tags(page, 'a'), 'Help Desk').attrs.href, '/inbox')

    assert.doesNotMatch(text(page), /Fieldwork Group|Attention|Stores|\b0\b/)
    assert.equal(role(page, 'dialog').length, 0)
    assert.ok(!tags(page, 'button').some((button) => name(button).startsWith('Change ')))
    assert.ok(!tags(page, 'a').some((link) => name(link) === 'Home' || link.attrs.href === '#'))
  }
})

const classed = (page: Node, value: string) =>
  all(page, (node) => (node.attrs.class ?? '').split(' ').includes(value))

test('the bar keeps each home link separate from its change button, before the app navigation', async () => {
  const page = await render({
    ...answered({ otherOrgs: [OTHER_ORG] }),
    onSwitchOrg: () => {},
    store: { ...STORE_MENU, chosen: GOODS, summary: '2 open orders' },
    appHome: '/inbox',
  })
  const [bar, ...others] = tags(page, 'header')
  assert.equal(others.length, 0)
  assert.deepEqual(
    all(page, (node) => ['header', 'nav', 'h1', 'main'].includes(node.tag)).map((node) => node.tag),
    ['header', 'nav', 'main', 'h1']
  )
  assert.deepEqual(
    tags(bar!, 'a').map((node) => [name(node), node.attrs.href]),
    [
      ['Fieldwork Group', '/home'],
      ['Help Desk', '/inbox'],
    ]
  )
  for (const link of tags(bar!, 'a')) assert.equal(tags(link, 'button').length, 0)
  assert.deepEqual(tags(bar!, 'button').map(name), [
    'Open menu',
    'Change organization',
    'Change app',
    'Change store',
  ])
  for (const button of tags(bar!, 'button')) {
    assert.equal(button.attrs['aria-haspopup'], 'dialog')
    assert.equal(button.attrs['aria-expanded'], 'false')
  }
  assert.match(name(bar!), /Fieldwork Group Help Desk Fieldwork Goods 2 open orders/)
  assert.equal(named(tags(await render(), 'a'), 'Help Desk').attrs.href, '/help')
})

test('a change requires another destination and a way to choose it', async () => {
  const only = answered({ apps: [APPS[1]] })
  for (const props of [
    { ...only, defaultOpen: 'apps' },

    {
      defaultOpen: 'store',
      store: { kind: 'menu', chosen: GOODS, onChoose: () => {} },
      ...answered({ apps: [APPS[1]], stores: [STORES[0], STORES[2]] }),
    },
  ]) {
    const page = await render(props)
    assert.equal(role(page, 'dialog').length, 0)
    assert.deepEqual(tags(page, 'button').map(name), ['Open menu', 'Organization menu'])
  }
})

test('the organization menu keeps granted links when switching is unavailable', async () => {
  for (const props of [
    { ...answered({}), onSwitchOrg: () => {} },
    answered({ otherOrgs: [OTHER_ORG] }),
  ]) {
    const page = await render({ ...props, defaultOpen: 'org' })
    const panel = role(page, 'dialog')[0]!
    named(tags(panel, 'h2'), 'Organization menu')
    assert.deepEqual(
      tags(panel, 'a').map((link) => link.attrs.href),
      ['/home', '/attention', '/stores', '/org', '/people', '/me']
    )
    assert.equal(tags(panel, 'input').length, 0)
  }
})

test('the phone menu offers the same scopes, pages and approvals', async () => {
  const page = await render({
    ...answered({ otherOrgs: [OTHER_ORG] }),
    onSwitchOrg: () => {},
    defaultOpen: 'menu',
    store: STORE_MENU,
    approvals: { href: '/approvals', count: 3 },
  })
  assert.equal(named(tags(page, 'button'), 'Open menu').attrs['aria-expanded'], 'true')
  const panel = role(page, 'dialog')[0]!
  named(tags(panel, 'h2'), 'Menu')
  assert.deepEqual(tags(panel, 'button').map(name), [
    'Close',
    'Change organization',
    'Change app',
    'Change store',
  ])
  assert.deepEqual(
    tags(panel, 'a').map((link) => link.attrs.href),
    ['/home', '/help', '/inbox', '/closed', '/approvals']
  )
  named(tags(panel, 'a'), 'Approvals 3')
  const independent = await render({
    console: 'none',
    defaultOpen: 'menu',
    approvals: { href: '/approvals', count: 0 },
  })
  named(tags(independent, 'a'), 'Approvals')
})

test('Console loading, failure and independent mode have distinct names and recovery actions', async () => {
  for (const [console, label] of [
    ['loading', 'Loading organization Help Desk'],
    ['unavailable', 'Organization unavailable Help Desk'],
    ['none', 'Help Desk'],
  ] as const) {
    const page = await render({ console, onRetryConsole: () => {} })
    const notice = role(page, 'status')
    assert.equal(name(tags(page, 'header')[0]!), label)
    if (console === 'unavailable') {
      assert.match(text(notice[0]!), /Console is not answering/)
      named(tags(notice[0]!, 'button'), 'Try again')
    } else {
      assert.equal(notice.length, 0)
    }
  }
  const failed = await render({ console: 'unavailable' })
  assert.ok(!tags(failed, 'button').some((node) => name(node) === 'Try again'))
})

/* The failure notice can precede the page body inside the same main element. */
test('the page sits at the same place in the frame whatever Console says', async () => {
  const path = async (console: unknown) => {
    const page = await render({ console })
    const chain = chains(page, []).find((nodes) => nodes.at(-1)!.tag === 'main')!
    assert.match(text(chain.at(-1)!), /Page body/)
    return chain.map((node, depth) => {
      const siblings = depth ? chain[depth - 1]!.children : page.children
      return `${node.tag}@${siblings.indexOf(node)}`
    })
  }

  const answered = await path(ANSWER)
  for (const console of WITHOUT_ANSWER) assert.deepEqual(await path(console), answered)
})

test('before the store list arrives, the app choice holds the place and is no control', async () => {
  const held = async (store: Record<string, unknown>) => {
    const page = await render({ console: 'loading', store, defaultOpen: 'store' })
    assert.equal(role(page, 'dialog').length, 0)
    assert.ok(!tags(page, 'button').some((button) => name(button) === 'Change store'))
    const [header] = tags(page, 'header')
    return text(header!).replace(/\s+/g, ' ')
  }

  assert.match(await held(STORE_MENU), /All stores/)
  assert.match(await held({ ...STORE_MENU, chosen: GOODS }), /Fieldwork Goods/)
  assert.match(
    await held({ ...STORE_MENU, chosen: { kind: 'none' }, none: undefined }),
    /Choose a store/
  )
})

test('a chosen store Console does not list keeps the name the app gave', async () => {
  const store = { ...STORE_MENU, chosen: ATELIER }

  for (const stores of [ANSWER.stores, []]) {
    const page = await render({ ...answered({ stores }), store, defaultOpen: 'store' })
    const checked = tags(page, 'button').filter((choice) => choice.attrs['aria-current'] === 'true')

    named(tags(page, 'button'), 'Change store')
    assert.deepEqual(checked.map(name), ['Fieldwork Atelier Shopify'])
    assert.match(text(tags(page, 'header')[0]!), /Fieldwork Atelier/)
    assert.doesNotMatch(text(page), /Choose a store|No stores/)
  }
})

test('a detail page names the store but offers no change, even in the phone menu', async () => {
  const back = { label: 'Inbox', href: '/inbox' }
  for (const parent of [{ back }, { nav: { kind: 'list', back, children: null } }]) {
    for (const defaultOpen of ['store', 'menu']) {
      const page = await render({ ...parent, defaultOpen, store: { ...STORE_MENU, chosen: GOODS } })
      assert.match(text(tags(page, 'header')[0]!), /Fieldwork Goods/)
      assert.ok(!tags(page, 'button').some((button) => name(button) === 'Change store'))
      assert.equal(role(page, 'dialog').length, defaultOpen === 'menu' ? 1 : 0)
    }
  }
})

test('an independent app can offer its own stores without an organization or app switch', async () => {
  const page = await render({
    console: 'none',
    organizationName: 'Fieldwork Group',
    defaultOpen: 'store',
    store: { kind: 'menu', stores: STORES, chosen: GOODS, onChoose: () => {} },
  })
  const header = tags(page, 'header')[0]!
  assert.equal(name(header), 'Fieldwork Group Help Desk Fieldwork Goods')
  assert.deepEqual(tags(header, 'a').map(name), ['Help Desk'])
  assert.deepEqual(tags(header, 'button').map(name), ['Open menu', 'Change store'])
  const panel = role(page, 'dialog')[0]!
  assert.equal(named(tags(panel, 'button'), 'Kiln & Co Commerce').attrs.disabled, undefined)
  assert.doesNotMatch(text(panel), /All stores|Without a store|Add a store/)
})

test('a fixed store is named by the app, whether or not Console lists it', async () => {
  const store = { kind: 'fixed', name: 'kiln-and-co.example.com', host: 'shopify' }

  for (const console of [...WITHOUT_ANSWER, ANSWER]) {
    const page = await render({ console, store, defaultOpen: 'store' })
    assert.match(text(page), /kiln-and-co\.example\.com/)
    assert.equal(role(page, 'dialog').length, 0)
    assert.ok(!tags(page, 'button').some((button) => name(button) === 'Change store'))
  }
})

const ACCOUNT = {
  name: 'Nora Reyes',
  items: [
    { label: 'Help', href: '/help' },
    { label: 'Sign out', onSelect: () => {} },
  ],
}

test('the account menu names the person, then My settings once Console answers, then app entries', async () => {
  const page = await render({ account: ACCOUNT, defaultOpen: 'account' })
  const [menu] = role(page, 'menu')

  assert.match(text(menu!), /^\s*Nora Reyes/)
  assert.deepEqual(role(menu!, 'menuitem').map(name), ['My settings', 'Help', 'Sign out'])
  assert.equal(named(role(menu!, 'menuitem'), 'My settings').attrs.href, '/me')

  const waiting = await render({ console: 'loading', account: ACCOUNT, defaultOpen: 'account' })
  assert.deepEqual(role(waiting, 'menuitem').map(name), ['Help', 'Sign out'])

  const unsafe = { ...ACCOUNT, items: [{ label: 'Script', href: 'javascript:alert(1)' }] }
  const refused = await render({ account: unsafe, defaultOpen: 'account' })
  assert.equal(named(role(refused, 'menuitem'), 'Script').attrs.href, '#')
})

test('account links are made safe before an app link component sees them', async () => {
  const given: string[] = []
  await render({
    ...answered({ links: { ...LINKS, mySettings: 'javascript:alert(1)' } }),
    account: {
      name: 'Nora Reyes',
      items: [
        { label: 'Script', href: 'javascript:alert(2)' },
        { label: 'Elsewhere', href: '//evil.example' },
      ],
    },
    defaultOpen: 'account',
    /* A router link may use the address it is handed, so it must already be safe. */
    LinkComponent: (props: Record<string, unknown>) => {
      if (props.role === 'menuitem') given.push(String(props.href))
      return h('a', props)
    },
  })

  assert.deepEqual(given, ['#', '#', '#'])
})

test('the account initials are the last control in the header, on a detail page too', async () => {
  for (const back of [undefined, { label: 'Inbox', href: '/inbox' }]) {
    const page = await render({ account: ACCOUNT, back, assistant: { name: 'Assistant' } })
    const [header] = tags(page, 'header')
    const controls = all(header!, (node) => node.tag === 'button' || node.tag === 'a')

    assert.equal(name(controls.at(-1)!), 'Account, Nora Reyes')
    assert.equal(name(controls.at(-2)!), 'Assistant')
  }
})

test('an account with nothing to open shows who is signed in and is not a menu', async () => {
  const page = await render({ console: 'none', account: { name: 'Nora Reyes', items: [] } })

  assert.ok(!tags(page, 'button').some((button) => /Nora Reyes/.test(name(button))))
  named(role(page, 'img'), 'Nora Reyes')
})

test('a theme can be changed from the account even when the app supplies no links', async () => {
  const account = {
    name: ACCOUNT.name,
    email: 'nora@example.com',
    items: [],
    theme: { value: 'auto', onChange: () => {} },
  }
  const page = await render({ console: 'none', account, defaultOpen: 'account' })
  const panel = named(role(page, 'menu'), 'Account, Nora Reyes')
  assert.match(text(panel), /nora@example\.com/)
  assert.deepEqual(
    role(panel, 'menuitemradio').map((item) => [name(item), item.attrs['aria-checked']]),
    [
      ['Light', 'false'],
      ['Dark', 'false'],
      ['Auto', 'true'],
    ]
  )
})

test('the account menu shows my settings, the theme and then the entries of the app', async () => {
  const account = {
    name: ACCOUNT.name,
    items: [
      { label: 'Keyboard shortcuts', icon: 'grid', shortcut: '?', onSelect: () => {} },
      { label: 'Sign out', icon: 'arrow', href: '/sign-out' },
      { label: 'My accounts', icon: 'chain', personal: true, href: '/accounts' },
    ],
    theme: { value: 'light', onChange: () => {} },
  }
  const page = await render({ ...answered({}), account, defaultOpen: 'account' })
  const panel = named(role(page, 'menu'), 'Account, Nora Reyes')
  assert.match(
    text(panel),
    /My settings.*My accounts.*Light.*Dark.*Auto.*Keyboard shortcuts.*Sign out/s
  )
  named(role(panel, 'group'), 'Theme')
  assert.equal(role(panel, 'separator').length, 1)
  named(role(panel, 'menuitem'), 'Keyboard shortcuts')
})

test('app-owned search keeps its shortcut and one button before the assistant', async () => {
  const page = await render({
    search: { label: 'Jump to', shortcut: 'Ctrl K', onOpen: () => assert.fail() },
    assistant: { name: 'Assistant' },
    account: ACCOUNT,
    defaultOpen: 'search',
  })
  const buttons = tags(tags(page, 'header')[0]!, 'button')
  assert.deepEqual(buttons.map(name).slice(-3), ['Jump to', 'Assistant', 'Account, Nora Reyes'])
  const trigger = named(buttons, 'Jump to')
  assert.ok(drawn(trigger).includes('Ctrl K'))
  assert.equal(trigger.attrs['aria-keyshortcuts'], 'Meta+K Control+K')
  assert.equal(role(page, 'dialog').length, 0)
  assert.equal(tags(await render(), 'kbd').length, 0)
})

test('frame search starts in the current app and waits for the browser to request results', async () => {
  const search = {
    label: 'Search Help Desk',
    initialQuery: 'receipt',
    onSearch: () => assert.fail(),
  }
  const readOnly = await render({ defaultOpen: 'search', search, assistant: { name: 'Assistant' } })
  assert.equal(role(readOnly, 'option').length, 0)
  const page = await render({
    defaultOpen: 'search',
    search,
    assistant: { name: 'Assistant', ask: { placeholder: 'Ask', onAsk: () => assert.fail() } },
  })
  const panel = named(role(page, 'dialog'), search.label)
  assert.equal(panel.attrs['aria-modal'], 'true')
  named(tags(panel, 'button'), 'Close search')
  const input = named(role(panel, 'combobox'), search.label)
  assert.equal(input.attrs.value, search.initialQuery)
  const results = named(role(panel, 'listbox'), 'Search results')
  assert.equal(input.attrs['aria-controls'], results.attrs.id)
  assert.equal(results.attrs['aria-busy'], 'true')
  named(role(panel, 'status'), 'Searching…')
  assert.deepEqual(
    role(panel, 'tab').map((tab) => [name(tab), tab.attrs['aria-selected']]),
    [
      ['Help Desk', 'true'],
      ['Everywhere', 'false'],
    ]
  )
  assert.deepEqual(role(results, 'option').map(name), ['Ask the assistant about “receipt”'])
  assert.equal(
    all(
      results,
      (node) => node.attrs.class === 'aui-frame-agent' && node.attrs['aria-hidden'] === 'true'
    ).length,
    1
  )
  const withoutAssistant = await render({ defaultOpen: 'search', search })
  assert.equal(role(withoutAssistant, 'option').length, 0)
  const noHandler = await render({ search: { label: 'Find' } })
  assert.ok(!tags(noHandler, 'button').some((button) => name(button) === 'Find'))
})

test('the title and page actions stay outside the bar', async () => {
  const page = await render({
    search: { label: 'Jump to', onOpen: () => {} },
    actions: { primary: { label: 'Reply', onSelect: () => {} } },
    account: ACCOUNT,
  })
  const [box] = classed(page, 'aui-frame__page')

  assert.equal(tags(tags(page, 'header')[0]!, 'h1').length, 0)
  assert.equal(tags(box!, 'h1').length, 1)
  const inBox = tags(box!, 'button').map(name)
  assert.ok(inBox.includes('Reply'))
  assert.ok(!inBox.includes('Jump to') && !inBox.includes('Account, Nora Reyes'))
})

test('the heading renders only the actions an app supplies', async () => {
  for (const actions of [
    undefined,
    {},
    { content: false },
    { content: '' },
    { content: [null, false] },
  ]) {
    assert.equal(classed(await render({ actions }), 'aui-frame__actions').length, 0)
  }
  const page = await render({ actions: { primary: { label: 'Reply', onSelect: () => {} } } })
  assert.equal(classed(page, 'aui-frame__actions').length, 1)
})

test('the title row puts the parent before the title and ends with one primary action', async () => {
  const page = await render({
    back: { label: 'All mail', href: '/mail' },
    actions: {
      secondary: [{ label: 'Forward', href: '//evil.example' }],
      primary: { label: 'Reply', onSelect: () => {} },
    },
  })
  const row = classed(page, 'aui-frame__page')[0]!
  assert.deepEqual(all(row, (n) => ['a', 'button', 'h1'].includes(n.tag)).map(name), [
    'All mail',
    'Inbox',
    'Forward',
    'Reply',
  ])
  assert.equal(named(tags(row, 'a'), 'All mail').attrs.href, '/mail')
  assert.equal(named(tags(row, 'a'), 'Forward').attrs.href, '#')
  assert.deepEqual(classed(row, 'aui-frame-button--primary').map(name), ['Reply'])
})

test('settings replace the app menu and lead back to the app', async () => {
  const settings = { id: 'settings', label: 'Help Desk settings', href: '/settings' }
  const groups = [
    ...BASE.nav.groups,
    { label: 'Manage', items: [{ id: 'team', label: 'Team', href: '/team' }] },
  ]
  const page = await render({ nav: { ...BASE.nav, groups, settings } })
  const nav = named(tags(page, 'nav'), 'Help Desk')
  assert.deepEqual(tags(nav, 'a').map(name), ['Inbox 14', 'Closed', 'Team', 'Help Desk settings'])
  assert.deepEqual(role(nav, 'group').map(name), ['Manage Team'])
  const back = { label: 'Back to Help Desk', href: '//evil.example' }
  const preferences = await render({
    nav: {
      kind: 'menu',
      back,
      settings,
      groups: [{ items: [{ id: 'edit', label: 'Edit replies', href: '/edit' }] }],
    },
  })
  const links = tags(named(tags(preferences, 'nav'), 'Help Desk'), 'a')
  assert.deepEqual(links.map(name), ['Back to Help Desk', 'Edit replies'])
  assert.equal(links[0]!.attrs.href, '#')
})

test('the panel says once that nothing was counted', async () => {
  const incomplete = APPS.map((app) => app.slug)
  const open = async (props: Record<string, unknown>) =>
    role(await menu(answered(props)), 'menuitem')
  const unread = (items: readonly Node[]) => items.filter((item) => /Not read$/.test(name(item)))

  const none = await open({ attention: { total: 0, byApp: {}, incomplete } })
  assert.equal(name(named(none, /^Attention/)), 'Attention No counts yet')
  assert.equal(unread(none).length, 0)

  /* One app read, even in part or with nothing open, keeps the mark beside each of the others. */
  const part = await open({ attention: { total: 2, byApp: { helpdesk: 2 }, incomplete } })
  assert.equal(name(named(part, /^Attention/)), 'Attention at least 2')
  assert.equal(unread(part).length, APPS.length - 1)

  const one = await open({
    attention: { total: 0, byApp: {}, incomplete: incomplete.slice(1) },
  })
  assert.equal(name(named(one, /^Attention/)), 'Attention')
  assert.equal(unread(one).length, APPS.length - 1)

  const clear = await open({ attention: { total: 0, byApp: {}, incomplete: [] } })
  assert.equal(name(named(clear, /^Attention/)), 'Attention All clear')
})

test('the Attention icon signals a warning only while something waits', async () => {
  const waiting = async (total: number, incomplete: readonly string[]) => {
    const attention = { total, byApp: total ? { helpdesk: total } : {}, incomplete }
    const page = await menu(answered({ attention }))
    return named(role(page, 'menuitem'), /^Attention/).attrs['data-waiting']
  }

  assert.equal(await waiting(2, []), 'true')
  assert.equal(await waiting(2, ['flows']), 'true')
  assert.equal(await waiting(0, []), undefined)
  assert.equal(await waiting(0, ['flows']), undefined)
})

test('Console adds its own entries after Stores in the standalone menu', async () => {
  const defaults = role(await menu(), 'menuitem').map(name)
  const page = await menu({
    places: [
      { label: 'Turn on an app', href: '/apps', icon: 'grid' },
      { label: 'Unsafe', href: 'javascript:alert(1)', icon: 'clock' },
    ],
  })
  const items = role(page, 'menuitem')
  assert.deepEqual(
    items.map(name).filter((item) => !/^(Turn on|Unsafe)/.test(item)),
    defaults
  )
  const after = items.map(name).findIndex((item) => item.startsWith('Stores')) + 1
  assert.equal(name(items[after]!), 'Turn on an app')
  assert.equal(named(items, 'Unsafe').attrs.href, '#')
  assert.equal(named(tags(page, 'button'), 'Fieldwork Group').attrs['aria-haspopup'], 'menu')
})

/* The menu on a button of its own, open. */
async function menu(over: Record<string, unknown> = {}): Promise<Node> {
  const { ArchwayMenu } = await import('../dist/frame.js')
  return parse(
    renderToStaticMarkup(
      h(
        ArchwayMenu as unknown as (props: Record<string, unknown>) => null,
        { console: ANSWER, appSlug: null, onSwitchOrg: () => {}, defaultOpen: true, ...over },
        h('button', { type: 'button' }, 'Fieldwork Group')
      )
    )
  )
}
const items = (page: Node) => role(page, 'menuitem')
const APPS_UNREAD = {
  text: 'Could not load your apps.',
  action: { label: 'Try loading apps again', onSelect: () => {} },
}
const NOTHING_WAITS = { total: 0, byApp: {}, incomplete: [] }

test('the menu says what it does not have, in a line that is there to be announced', async () => {
  assert.equal(name(role(await menu(), 'status')[0]!), '')
  const reading = await menu({ notice: { text: 'Loading your apps...' } })
  assert.equal(name(role(reading, 'status')[0]!), 'Loading your apps...')
  assert.ok(!items(reading).some((item) => /^Try/.test(name(item))))

  const failed = await menu({ notice: APPS_UNREAD })
  const listed = items(failed).map(name)
  assert.equal(name(role(failed, 'status')[0]!), 'Could not load your apps.')
  /* The action comes under the apps and before Home. */
  const at = listed.indexOf('Try loading apps again')
  assert.ok(at > listed.findIndex((item) => item.startsWith('Commerce')))
  assert.equal(listed[at + 1], 'Home')
})

test("choosing the notice's action runs it and keeps the menu open", async () => {
  const { ArchwayMenu } = await import('../dist/frame.js')
  let run = 0
  let kept = 0
  const action = { label: 'Try loading apps again', onSelect: () => (run += 1) }
  type Element = { readonly props?: Record<string, unknown> }
  const find = (node: unknown): Element | undefined => {
    if (Array.isArray(node)) return node.map(find).find(Boolean)
    const props = (node as Element | null)?.props
    if (!props) return undefined
    return props.children === action.label ? (node as Element) : find(props.children)
  }
  const tree = (ArchwayMenu as unknown as (props: Record<string, unknown>) => unknown)({
    console: ANSWER,
    appSlug: null,
    notice: { text: 'Could not load your apps.', action },
    children: h('button'),
  })
  const onSelect = find(tree)!.props!.onSelect as (event: { preventDefault: () => void }) => void
  onSelect({ preventDefault: () => (kept += 1) })
  assert.deepEqual([run, kept], [1, 1])
})

test('while the action runs, its row stays, cannot be chosen again and keeps the menu open', async () => {
  const { ArchwayMenu } = await import('../dist/frame.js')
  let run = 0
  let kept = 0
  const action = { label: 'Try loading apps again', onSelect: () => (run += 1), disabled: true }
  const notice = { text: 'Loading your apps...', action }

  const row = named(items(await menu({ notice })), action.label)
  assert.equal(row.attrs['aria-disabled'], 'true')
  /* A row that Radix disables loses the keyboard's focus to another row. */
  assert.equal(row.attrs['data-disabled'], undefined)

  type Element = { readonly props?: Record<string, unknown> }
  const find = (node: unknown): Element | undefined => {
    if (Array.isArray(node)) return node.map(find).find(Boolean)
    const props = (node as Element | null)?.props
    if (!props) return undefined
    return props.children === action.label ? (node as Element) : find(props.children)
  }
  const tree = (ArchwayMenu as unknown as (props: Record<string, unknown>) => unknown)({
    console: ANSWER,
    appSlug: null,
    notice,
    children: h('button'),
  })
  const onSelect = find(tree)!.props!.onSelect as (event: { preventDefault: () => void }) => void
  onSelect({ preventDefault: () => (kept += 1) })
  assert.deepEqual([run, kept], [0, 1])
})

test('the words are announced from outside the menu, which holds nothing but its own', async () => {
  const announces = (node: Node) =>
    node.attrs.role === 'status' || node.attrs['aria-live'] !== undefined

  for (const notice of [undefined, { text: 'Loading your apps...' }, APPS_UNREAD]) {
    const page = await menu({ notice })
    /* A live region inside role="menu" is a child that a menu may not have. */
    assert.deepEqual(all(role(page, 'menu')[0]!, announces), [])
    const [said] = all(page, announces)
    /* Radix hides the rest of the page from a screen reader, sparing only what has aria-live. */
    assert.equal(said!.attrs['aria-live'], 'polite')
    assert.equal(name(said!), notice?.text ?? '')
  }
  /* Without a notice the menu has nothing for one. */
  assert.deepEqual(classed(await menu(), 'aui-frame-panel__notice'), [])
  assert.deepEqual(
    classed(await menu({ notice: APPS_UNREAD }), 'aui-frame-panel__notice').map(name),
    ['Could not load your apps.']
  )
  /* Closed, it says nothing, so that opening the menu says it. */
  const closed = await menu({ notice: APPS_UNREAD, defaultOpen: false })
  assert.equal(name(all(closed, announces)[0]!), '')
})

test('with a notice, a count of no stores is left out', async () => {
  const stores = (page: Node) => name(named(items(page), /^Stores/))
  assert.equal(stores(await menu(answered({ stores: [] }))), 'Stores 0')
  assert.equal(stores(await menu({ ...answered({ stores: [] }), notice: APPS_UNREAD })), 'Stores')
  assert.equal(stores(await menu({ notice: APPS_UNREAD })), 'Stores 3')
})

test('while busy the apps and Switch cannot be chosen, and every row stays', async () => {
  const other = answered({ otherOrgs: [{ id: 'org_2', name: 'Kiln', role: '' }] })
  const idle = await menu(other)
  const busy = await menu({ ...other, busy: true })
  assert.deepEqual(items(busy).map(name), items(idle).map(name))

  const off = items(busy).filter((item) => item.attrs['aria-disabled'] === 'true')
  assert.deepEqual(
    off.map((item) => name(item).split(' ')[0]),
    ['Switch', 'Commerce', 'Help', 'Connections', 'Automations']
  )
  /* No app is a link, so none can be followed. */
  assert.ok(off.every((item) => item.tag === 'div' && item.attrs.href === undefined))
  assert.equal(
    named(items(busy), /^Help Desk/).attrs.class,
    named(items(idle), /^Help Desk/).attrs.class
  )
  assert.equal(named(items(busy), 'Home').attrs.href, '/home')
  assert.ok(!items(idle).some((item) => item.attrs['aria-disabled'] === 'true'))
})

test('with no app and nothing waiting there is no Attention row', async () => {
  const attention = async (over: Record<string, unknown>) =>
    items(await menu(answered(over))).filter((item) => name(item).startsWith('Attention')).length
  assert.equal(await attention({ apps: [], attention: NOTHING_WAITS }), 0)
  assert.equal(await attention({ apps: [] }), 1)
  assert.equal(await attention({ attention: NOTHING_WAITS }), 1)
})

test('an empty role draws no line', async () => {
  const roles = (page: Node) =>
    all(page, (node) => (node.attrs.class ?? '').split(' ').includes('aui-frame-panel__role'))
  assert.deepEqual(roles(await menu()).map(name), ['owner'])
  assert.deepEqual(roles(await menu(answered({ org: { ...ORG, role: '' } }))), [])
})

test('a place that opens in a new tab says so', async () => {
  const page = await menu({
    places: [
      { label: 'Activity log', href: 'https://ledger.example.com', icon: 'clock', newTab: true },
      { label: 'Early access', href: '/leads', icon: 'star' },
    ],
  })
  const log = named(items(page), 'Activity log (opens in a new tab)')
  assert.equal(log.attrs.target, '_blank')
  assert.equal(log.attrs.rel, 'noopener noreferrer')
  assert.equal(tags(log, 'svg').length, 2)
  const early = named(items(page), 'Early access')
  assert.equal(early.attrs.target, undefined)
  assert.equal(tags(early, 'svg').length, 1)
})

test('only the address the caller names is marked as the current page', async () => {
  const places = [{ label: 'Turn on an app', href: '/apps', icon: 'grid' }]
  const marked = async (currentHref?: string) =>
    items(await menu({ places, currentHref }))
      .filter((item) => item.attrs['aria-current'] === 'page')
      .map((item) => item.attrs.href)
  assert.deepEqual(await marked(), [])
  assert.deepEqual(await marked('/elsewhere'), [])
  for (const href of ['/home', '/stores', '/apps', '/people', '/org', '/me'])
    assert.deepEqual(await marked(href), [href])
  /* The Attention row shares its address with Home in Console, and is not a page of its own. */
  assert.deepEqual(await marked('/attention'), [])
})

test('the panel says which counts may be too low', async () => {
  const attention = {
    total: 7,
    byApp: { helpdesk: 2, commerce: 5 },
    incomplete: ['helpdesk', 'flows'],
  }
  const items = role(await menu(answered({ attention })), 'menuitem')
  const total = named(items, /^Attention/)

  assert.equal(name(total), 'Attention at least 7')
  assert.ok(drawn(total).includes('7+'))
  assert.match(name(named(items, /^Help Desk/)), /at least 2 need attention$/)
  assert.ok(drawn(named(items, /^Help Desk/)).includes('2+'))
  assert.match(name(named(items, /^Automations/)), /Not read$/)
  const quiet = await menu({ ...answered({ attention }), hideUnreadText: true })
  assert.doesNotMatch(name(named(role(quiet, 'menuitem'), /^Automations/)), /Not read/)
  assert.match(name(named(role(quiet, 'menuitem'), /^Help Desk/)), /at least 2/)
  assert.match(name(named(items, /^Commerce/)), /5 need attention$/)
  assert.doesNotMatch(name(named(items, /^Commerce/)), /at least|Not read/)
  assert.doesNotMatch(name(named(items, /^Connections/)), /Not read/)
})

test('the panel lists Sell, Engage, Data, Run, then the organization links', async () => {
  const page = await menu()
  const panel = role(page, 'menu')[0]!

  assert.deepEqual(
    role(panel, 'group').map((group) => group.attrs['aria-label']),
    ['Sell', 'Engage', 'Data', 'Run']
  )
  const names = role(panel, 'menuitem').map(name)
  assert.deepEqual(
    names.slice(-5).map((value) => value.replace(/ \d+$/, '')),
    ['Home', 'Stores', 'People', 'Fieldwork Group settings', 'My settings']
  )

  const member = await menu(answered({ links: { ...LINKS, orgSettings: null } }))
  assert.ok(!role(member, 'menuitem').some((item) => name(item).endsWith('Group settings')))
})

test('the panel links to Stores for everyone but a person who has none and may not add one', async () => {
  const hasStores = async (over: Record<string, unknown>) =>
    role(await menu(answered(over)), 'menuitem').some((item) => name(item).startsWith('Stores'))
  const none = { stores: [], apps: ANSWER.apps.map((app) => ({ ...app, storeIds: [] })) }
  const member = { links: { ...LINKS, orgSettings: null } }

  assert.equal(await hasStores({}), true)
  assert.equal(await hasStores(none), true)
  assert.equal(await hasStores(member), true)
  assert.equal(await hasStores({ ...none, ...member }), false)
})

test('the panel counts stores only beside an app that is on for some of them', async () => {
  const all = ANSWER.stores.map((store) => store.id)
  const shown = async (storeIds: readonly string[]) => {
    const apps = ANSWER.apps.map((app) => (app.slug === 'flows' ? { ...app, storeIds } : app))
    const items = role(await menu(answered({ apps })), 'menuitem')
    return name(named(items, /^Automations/)).match(/\d+ stores?/)?.[0] ?? null
  }

  assert.equal(await shown(all.slice(0, 1)), '1 store')
  assert.equal(await shown(all.slice(0, 2)), '2 stores')
  assert.equal(await shown(all), null)
  assert.equal(await shown([]), null)
})

test('the panel links to People only for a person who may see it', async () => {
  const page = await menu()
  assert.equal(named(role(page, 'menuitem'), 'People').attrs.href, '/people')

  const hidden = await menu(answered({ links: { ...LINKS, people: null } }))
  assert.ok(!role(hidden, 'menuitem').some((item) => name(item) === 'People'))
})

test('the app picker groups apps, marks the active one and never infers activation from visible stores', async () => {
  const attention = { ...ANSWER.attention, incomplete: ['helpdesk', 'flows'] }
  const page = await render({ ...answered({ attention }), defaultOpen: 'apps' })
  const panel = role(page, 'dialog')[0]!
  assert.equal(named(tags(page, 'button'), 'Change app').attrs['aria-expanded'], 'true')
  named(tags(panel, 'h2'), 'Change app')
  named(tags(panel, 'input'), 'Find an app')
  assert.deepEqual(role(panel, 'group').map(name), ['Sell', 'Engage', 'Data', 'Run'])
  const links = tags(panel, 'a')
  assert.deepEqual(links.map(name), [
    'Commerce 5 need attention',
    'Help Desk at least 2 need attention',
    'Connections',
    'Automations Not read',
    'Console home',
  ])
  assert.equal(named(links, 'Console home').attrs.href, LINKS.home)
  assert.deepEqual(
    links.filter((link) => link.attrs['aria-current'] === 'true').map((link) => link.attrs.href),
    ['/help']
  )
  const home = await render({ defaultOpen: 'apps', appSlug: null, appName: 'Console' })
  assert.equal(named(tags(home, 'a'), 'Console').attrs.href, LINKS.home)
  const panelLinks = tags(role(home, 'dialog')[0]!, 'a')
  assert.ok(panelLinks.every((link) => !link.attrs['aria-current']))
})

test('the organization picker shows roles and adds a finder above seven organizations', async () => {
  for (const count of [7, 8]) {
    const otherOrgs = Array.from({ length: count - 1 }, (_, i) => ({
      ...OTHER_ORG,
      id: String(i),
      name: 'Atelier ' + i,
    }))
    const page = await render({
      ...answered({ otherOrgs }),
      onSwitchOrg: () => {},
      defaultOpen: 'org',
    })
    const panel = role(page, 'dialog')[0]!
    named(tags(panel, 'h2'), 'Change organization')
    assert.deepEqual(tags(panel, 'input').map(name), count > 7 ? ['Find an organization'] : [])
    const buttons = tags(panel, 'button')
    assert.equal(named(buttons, 'Fieldwork Group owner').attrs['aria-current'], 'true')
    assert.equal(named(buttons, 'Atelier 0 member').attrs['aria-current'], undefined)
    assert.deepEqual(
      tags(panel, 'a').map((node) => node.attrs.href),
      ['/home', '/attention', '/stores', '/org', '/people', '/me']
    )
  }
})

test('each picker exposes only the management links provided for this person', async () => {
  const allowed = {
    ...LINKS,
    invite: '/invite',
    newOrg: '/create',
    turnOnApp: '/apps',
    addStore: '/add',
  }
  const restricted = { ...LINKS, people: null, orgSettings: null }
  const destinations = async (defaultOpen: string, links: Record<string, unknown>) => {
    const page = await render({
      ...answered({ otherOrgs: [OTHER_ORG], links }),
      onSwitchOrg: () => {},
      defaultOpen,
      store: STORE_MENU,
    })
    return tags(role(page, 'dialog')[0]!, 'a').map((node) => node.attrs.href)
  }
  assert.deepEqual(await destinations('org', allowed), [
    '/home',
    '/attention',
    '/stores',
    '/org',
    '/people',
    '/invite',
    '/create',
    '/me',
  ])
  assert.deepEqual(await destinations('org', restricted), ['/home', '/attention', '/stores', '/me'])
  assert.equal((await destinations('apps', allowed)).at(-1), '/apps')
  assert.equal((await destinations('apps', restricted)).at(-1), '/home')
  assert.deepEqual(await destinations('store', allowed), ['/add'])
  assert.deepEqual(await destinations('store', restricted), [])

  const single = await render({
    ...answered({ apps: [APPS[1]], links: allowed }),
    defaultOpen: 'apps',
  })
  assert.equal(named(tags(single, 'a'), 'Turn on an app').attrs.href, '/apps')
})

test('only a different available store can prompt the app to keep a draft', async () => {
  const draft = { message: 'Save this reply as a draft before leaving.', save: () => assert.fail() }
  const store = {
    ...STORE_MENU,
    chosen: GOODS,
    draft,
    onChoose: () => assert.fail(),
    confirmId: 'wholesale',
  }
  const page = await render({ store })
  const panel = role(page, 'dialog')[0]!
  named(tags(panel, 'h2'), 'Change to Fieldwork Wholesale?')
  named(tags(panel, 'p'), draft.message)
  assert.deepEqual(tags(panel, 'button').map(name), ['Stay here', 'Keep draft and change'])
  assert.match(text(tags(page, 'header')[0]!), /Fieldwork Goods/)
  for (const overrides of [
    { confirmId: 'goods' },
    { confirmId: 'kiln' },
    { confirmId: 'missing' },
    { draft: undefined },
  ]) {
    const unchanged = await render({ store: { ...store, ...overrides } })
    assert.equal(role(unchanged, 'dialog').length, 0)
  }
})

function storeChoices(page: Node) {
  const panel = role(page, 'dialog')[0]!
  named(tags(panel, 'h2'), 'Change store')
  named(tags(panel, 'input'), 'Find a store')
  return tags(panel, 'button').filter((button) => name(button) !== 'Close')
}

test('the store menu lists all, without a store, then stores, and an off store is disabled', async () => {
  const page = await render({ defaultOpen: 'store', store: STORE_MENU })
  const choices = storeChoices(page)

  assert.deepEqual(choices.map(name), [
    'All stores 2 on',
    'Without a store',
    'Fieldwork Goods Commerce',
    'Fieldwork Wholesale Shopify',
    'Kiln & Co Commerce Off',
  ])
  assert.deepEqual(
    choices.map((choice) => choice.attrs.disabled !== undefined),
    [false, false, false, false, true]
  )
  assert.equal(choices[0]!.attrs['aria-current'], 'true')
  named(tags(page, 'button'), 'Change store')
})

test('the store menu counts no stores for a person who sees none', async () => {
  const apps = ANSWER.apps.map((app) => ({ ...app, storeIds: [] }))
  const page = await render({
    defaultOpen: 'store',
    ...answered({ stores: [], apps }),
    store: STORE_MENU,
  })

  assert.deepEqual(storeChoices(page).map(name), ['All stores', 'Without a store'])
})

test('a store menu with nothing to offer says there are no stores', async () => {
  const page = await render({
    ...answered({ stores: [] }),
    store: { kind: 'menu', chosen: { kind: 'none' }, onChoose: () => {} },
  })

  assert.ok(!tags(page, 'button').some((button) => name(button) === 'Change store'))
  /* In the box the switch had, so the header keeps its height and search stays where it was. */
  const [box] = classed(page, 'aui-frame__store')
  assert.match(text(box!), /No stores/)
})

test('long names stay whole in the accessible name', async () => {
  const long = 'Fieldwork Wholesale and Export Trading Company of the Northern Regions'
  const page = await render({
    ...answered({
      org: { ...ORG, name: long },
      stores: [{ id: 'goods', name: `${long} Store`, host: 'archway' }],
    }),
    store: { ...STORE_MENU, chosen: { ...GOODS, name: `${long} Store` } },
  })

  const bar = tags(page, 'header')[0]!
  named(tags(bar, 'a'), long)
  assert.equal(name(classed(bar, 'aui-frame__store')[0]!), `${long} Store`)
})

test('the assistant button says whether its panel is open and points at it', async () => {
  const assistant = {
    name: 'Assistant',
    context: 'Looking at Inbox',
    ask: { placeholder: 'Ask a question', onAsk: () => {} },
  }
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
  named(tags(dialog!, 'button'), 'Ask')
  const badges = all(opened, (node) => node.attrs.class === 'aui-frame-agent')
  assert.deepEqual(
    badges.map((node) => node.attrs['data-size']),
    ['18', '20']
  )
  assert.ok(badges.every((node) => node.attrs['aria-hidden'] === 'true'))
})

const NOW = '2026-03-04T10:00:00Z'
const ago = (minutes: number) => new Date(Date.parse(NOW) - minutes * 60_000).toISOString()
const AGENT = { kind: 'agent', id: 'agent_1', name: 'Assistant' }
const HOSTED = [{ ...APPS[1], url: 'https://help.example.com/studio' }]
const item = (over: Record<string, unknown>) => ({
  id: 'one',
  app: 'helpdesk',
  storeId: 'goods',
  title: 'Parcel stuck in customs',
  since: ago(98),
  link: '/tickets/1',
  kind: 'problem',
  ...over,
})

async function list(props: Record<string, unknown>): Promise<Node> {
  const frame = await import('../dist/frame.js')
  const List = frame.AttentionList as unknown as (props: Record<string, unknown>) => null
  return parse(
    renderToStaticMarkup(
      h(List, {
        items: [],
        suggestions: [],
        incomplete: [],
        total: 0,
        apps: HOSTED,
        stores: STORES,
        now: NOW,
        ...props,
      })
    )
  )
}

const SUGGESTION = item({
  id: 'two',
  kind: 'suggestion',
  title: 'Bowls are arriving chipped',
  actionId: 'action_1',
  from: AGENT,
})
const rowTitles = (page: Node) => tags(page, 'li').map((row) => name(tags(row, 'p')[0]!))

test('AttentionList shows the total it is given and labels a suggestion', async () => {
  const page = await list({ total: 1, items: [item({})], suggestions: [SUGGESTION] })

  assert.equal(name(tags(page, 'h2')[0]!), 'Attention 1')
  assert.equal(tags(page, 'li').length, 1)
  assert.match(name(tags(page, 'h3')[0]!), /Bowls are arriving chipped/)
  assert.match(text(page), /Suggestion/)
  assert.doesNotMatch(text(tags(page, 'li')[0]!), /Suggestion/)

  const offered = await list({ suggestions: [SUGGESTION] })
  assert.equal(name(tags(offered, 'h2')[0]!), 'Attention')
  assert.equal(tags(offered, 'li').length, 0)
  assert.doesNotMatch(text(offered), /Nothing needs/)
})

test('AttentionList shows every item when apps and kinds share an id', async () => {
  const items = [
    item({ id: 'order_7', kind: 'due', due: ago(-14), title: 'Order 7 is due' }),
    item({
      id: 'order_7',
      kind: 'request',
      actionId: 'action_7',
      from: AGENT,
      title: 'Order 7 waits for approval',
    }),
    item({ id: 'order_7', app: 'commerce', title: 'Order 7 has a problem' }),
  ]

  const plain = await list({ total: 3, apps: APPS, items })
  assert.deepEqual(rowTitles(plain), [
    'Order 7 is due',
    'Order 7 waits for approval',
    'Order 7 has a problem',
  ])

  const lead = { app: 'helpdesk', kind: 'request', id: 'order_7' }
  const led = await list({ total: 3, apps: APPS, items, lead })
  assert.equal(name(tags(led, 'h3')[0]!), 'Order 7 waits for approval')
  assert.deepEqual(rowTitles(led), ['Order 7 is due', 'Order 7 has a problem'])
})

test('AttentionList leads with the first item that matches lead and keeps the rest', async () => {
  const lead = { app: 'helpdesk', kind: 'problem', id: 'one' }
  const items = [item({ title: 'First' }), item({ title: 'Second' })]
  const page = await list({ total: 2, items, lead })

  assert.equal(name(tags(page, 'h3')[0]!), 'First')
  assert.deepEqual(rowTitles(page), ['Second'])
})

test('AttentionList gives each link the title of its own item', async () => {
  const page = await list({ total: 1, items: [item({})], suggestions: [SUGGESTION] })
  const described = tags(page, 'a').map((link) =>
    name(all(page, (node) => node.attrs.id === link.attrs['aria-describedby'])[0]!)
  )

  assert.deepEqual(described, ['Bowls are arriving chipped', 'Parcel stuck in customs'])
})

test('AttentionList with a total and nothing listed does not say all is well', async () => {
  const page = await list({ total: 5 })

  assert.equal(name(tags(page, 'h2')[0]!), 'Attention 5')
  assert.doesNotMatch(text(page), /Nothing needs/)
})

test('AttentionList with nothing waiting has no number', async () => {
  const page = await list({})

  assert.equal(name(tags(page, 'h2')[0]!), 'Attention')
  assert.match(text(page), /Nothing needs your attention/)
})

test('AttentionList says the total may be too low and names the apps it could not read', async () => {
  const one = await list({ total: 7, items: [item({})], incomplete: ['helpdesk'] })
  const heading = tags(one, 'h2')[0]!

  assert.equal(name(heading), 'Attention at least 7')
  assert.ok(drawn(heading).includes('7+'))
  assert.match(text(one), /Help Desk could not be read in full\. There may be more\./)

  const two = await list({ apps: APPS, incomplete: ['helpdesk', 'commerce'] })
  assert.match(text(two), /Help Desk and Commerce could not be read in full\./)
})

test('AttentionList with nothing listed and an app unread does not say all is well', async () => {
  const page = await list({ incomplete: ['helpdesk'] })

  assert.equal(name(tags(page, 'h2')[0]!), 'Attention')
  assert.match(text(page), /There may be more\./)
  assert.doesNotMatch(text(page), /Nothing needs/)
})

test('AttentionList opens each item inside its app, and unsafe links become #', async () => {
  const page = await list({
    total: 4,
    items: [
      item({ id: 'a', actionLabel: 'Open ticket' }),
      item({ id: 'b', link: '//evil.example/x', actionLabel: 'Network path' }),
      item({ id: 'c', link: 'javascript:alert(1)', actionLabel: 'Script' }),
      item({ id: 'd', app: 'unknown', actionLabel: 'No app' }),
    ],
  })
  const links = tags(page, 'a')

  assert.equal(named(links, 'Open ticket').attrs.href, 'https://help.example.com/studio/tickets/1')
  for (const unsafe of ['Network path', 'Script', 'No app'])
    assert.equal(named(links, unsafe).attrs.href, '#', unsafe)

  const title = all(page, (node) => node.attrs.id === links[0]!.attrs['aria-describedby'])[0]!
  assert.equal(name(title), 'Parcel stuck in customs')
})

test('AttentionList keeps the path of the app address and refuses a link that leaves it', async () => {
  const href = async (url: string, link: string) => {
    const page = await list({ apps: [{ ...APPS[1], url }], items: [item({ link })] })
    return tags(page, 'a')[0]!.attrs.href
  }
  const studio = 'https://a.example/studio'

  assert.equal(await href(studio, '/tickets/1'), `${studio}/tickets/1`)
  assert.equal(await href(`${studio}/`, '/tickets/1?tab=2'), `${studio}/tickets/1?tab=2`)
  assert.equal(await href('https://a.example', '/tickets/1'), 'https://a.example/tickets/1')
  assert.equal(await href('/studio', '/tickets/1'), '/studio/tickets/1')
  assert.equal(await href('/', '/tickets/1'), '/tickets/1')

  for (const link of [
    '/..',
    '/../admin',
    '/../studio-old/tickets/1',
    '/%2e%2e/admin',
    '/tickets/.%2E/../admin',
  ])
    assert.equal(await href(studio, link), '#', link)
  for (const url of [`${studio}?mode=dark`, `${studio}#top`])
    assert.equal(await href(url, '/tickets/1'), '#', url)
})

test('AttentionList says how long, how soon, which store and from whom', async () => {
  const page = await list({
    total: 3,
    items: [
      item({ id: 'a', kind: 'due', due: ago(-14) }),
      item({ id: 'b', kind: 'due', due: ago(2 * 24 * 60), since: ago(120) }),
      item({ id: 'c', kind: 'request', storeId: null, actionId: 'x', from: AGENT, since: ago(9) }),
    ],
  })
  const rows = tags(page, 'li').map((row) => text(row).replace(/\s+/g, ' '))

  assert.match(rows[0]!, /Due in 14 min.*Store Fieldwork Goods.*Waiting 1 h 38 min/)
  assert.match(rows[1]!, /Overdue 2 days.*Waiting 2 h/)
  assert.match(rows[2]!, /From Assistant.*Waiting 9 min/)
  assert.doesNotMatch(rows[2]!, /Store/)
  assert.equal(named(tags(page, 'span'), 'Due in 14 min').attrs['data-tone'], 'warning')
  assert.equal(named(tags(page, 'span'), 'Overdue 2 days').attrs['data-tone'], 'danger')
})

test('the default and named ink presets keep actions and app icons neutral in both modes', async () => {
  const css = await readFile(new URL('../dist/styles.css', import.meta.url), 'utf8')
  for (const mode of ['light', 'dark']) {
    for (const preset of ['', 'ink', 'teal']) {
      const root: Node = {
        tag: 'html',
        attrs: { 'data-ds-mode': mode, 'data-ds-preset': preset },
        children: [],
      }
      for (const token of ['accent', 'brand', 'app-glyph']) {
        assert.equal(tokenAt(css, [root], '--ds-' + token), 'var(--ds-foreground)')
      }
      assert.equal(tokenAt(css, [root], '--ds-on-ink'), mode === 'dark' ? '#09090b' : '#ffffff')
    }
  }
  const source = await readFile(new URL('../src/frame.tsx', import.meta.url), 'utf8')
  const [, list] = /APP_GLYPHS[^{]*\{([^}]*)\}/.exec(source)!
  const slugs = [...list!.matchAll(/^\s*'?([\w-]+)'?:/gm)].map((match) => match[1]!)
  for (const slug of [...slugs, 'other']) {
    assert.ok(css.includes(`--ds-app-${slug}: var(--ds-subtle);`), slug)
  }
})

test('The shared assistant badge keeps its letter and has a name on its own', async () => {
  const frame = await import('../dist/frame.js')
  const ui = await import('../dist/ui.js')
  assert.equal(frame.AssistantBadge, ui.AssistantBadge)
  const standalone = renderToStaticMarkup(h(frame.AssistantBadge, { size: 24 }))
  assert.match(standalone, /role="img" aria-label="Assistant"/)
  assert.match(standalone, />A</)
  const besideText = renderToStaticMarkup(h(frame.AssistantBadge, { decorative: true }))
  assert.match(besideText, /aria-hidden="true"/)
  assert.doesNotMatch(besideText, /role=|aria-label=/)
})

test('The chosen store keeps its own initials in the menu and on fixed pages', async () => {
  for (const choice of [GOODS, ATELIER]) {
    const expected = choice === GOODS ? 'FG' : 'FA'
    for (const store of [
      { ...STORE_MENU, chosen: choice },
      { ...choice, kind: 'fixed' },
    ]) {
      const page = await render({ store })
      const icons = all(
        page,
        (node) => node.attrs.class === 'aui-store-icon' && node.attrs['data-kind'] === choice.host
      )
      assert.equal(icons.length, 1)
      assert.equal(icons[0]?.children.join(''), expected)
      assert.equal(icons[0]?.attrs['aria-hidden'], 'true')
    }
  }
})

test('AppIcon and StoreIcon are decorative beside a name and labelled on their own', async () => {
  const frame = await import('../dist/frame.js')

  assert.match(renderToStaticMarkup(h(frame.AppIcon, { slug: 'reviews' })), /aria-hidden="true"/)
  assert.match(
    renderToStaticMarkup(h(frame.AppIcon, { slug: 'reviews', label: 'Reviews' })),
    /role="img" aria-label="Reviews"/
  )
  assert.match(renderToStaticMarkup(h(frame.AppIcon, { slug: 'notes', label: 'Notes' })), />N</)

  const org = renderToStaticMarkup(
    h(frame.StoreIcon, { kind: 'organization', name: 'Fieldwork Group' })
  )
  assert.match(org, />FG</)
  assert.match(
    renderToStaticMarkup(h(frame.StoreIcon, { kind: 'shopify', label: 'Shopify store' })),
    /aria-label="Shopify store"/
  )
})

test('shell.css suppresses visual focus outline on programmatically focused headings and main', async () => {
  const css = await readFile(new URL('../dist/shell.css', import.meta.url), 'utf8')
  assert.match(
    css,
    /\[class\*='aui-frame'\]:focus-visible\s*\{[^}]*outline:\s*2px solid var\(--ds-accent\)/
  )
  assert.match(
    css,
    /:is\(h1,\s*h2,\s*h3,\s*\.aui-frame__title,\s*\.aui-frame__main\)\[tabindex='-1'\]:is\(:focus,\s*:focus-visible\)\s*\{[^}]*outline:\s*none;/
  )
})

test('search shows supplied scope counts only for their query', async () => {
  for (const query of ['tea', 'other', '']) {
    const page = await render({
      defaultOpen: 'search',
      search: {
        label: 'Find',
        initialQuery: query,
        onSearch: () => [],
        scopeCounts: { query: 'tea', app: 0, everywhere: 12 },
      },
    })
    const tabs = role(page, 'tab')
    assert.deepEqual(tabs.map(drawn), query === 'tea' ? [[' 0'], [' 12']] : [[], []])
  }
})

test('local search omits the scope switcher and leaves the results labelled', async () => {
  const page = await render({
    defaultOpen: 'search',
    search: { label: 'Find', onSearchApp: () => assert.fail() },
  })
  const panel = named(role(page, 'dialog'), 'Find')
  assert.equal(role(panel, 'tab').length, 0)
  assert.equal(role(panel, 'tabpanel').length, 0)
  named(role(panel, 'listbox'), 'Search results')
})

test('menu counts include thousands separators without an app link adapter', async () => {
  const page = await render({
    nav: {
      kind: 'menu',
      currentId: 'orders',
      groups: [{ items: [{ id: 'orders', label: 'Orders', href: '/orders', count: 1312 }] }],
    },
  })
  named(tags(page, 'a'), 'Orders 1,312')
})

test('Frame notice, disabled store and descriptive menu counts', async () => {
  const page = await render({
    ...answered({ stores: [{ ...STORES[0], disabledReason: 'Paused' }] }),
    store: STORE_MENU,
    defaultOpen: 'store',
    nav: {
      ...BASE.nav,
      groups: [{ items: [{ ...BASE.nav.groups[0].items[0], countLabel: '14 open items' }] }],
    },
    notice: { text: 'Some apps could not be loaded', action: { label: 'Retry', onSelect() {} } },
  })
  assert.match(text(page), /Some apps could not be loaded/)
  named(tags(page, 'button'), 'Retry')
  assert.ok(tags(page, 'button').some((b) => 'disabled' in b.attrs && name(b).includes('Paused')))
  assert.ok(
    tags(page, 'span').some(
      (n) => n.attrs.title === '14 open items' && text(n).includes('14 open items')
    )
  )
  const apps = await render({
    ...answered({ attention: { total: 0, byApp: {}, incomplete: ['helpdesk'] } }),
    defaultOpen: 'apps',
    hideUnreadText: true,
  })
  assert.doesNotMatch(text(apps), /Not read/)
})

test('Edit, access and currency icons match the menu stroke and view box', async () => {
  const items = ['pencil', 'lock', 'dollar'].map((icon) => ({
    id: icon,
    icon,
    label: icon,
    href: '/' + icon,
  }))
  const page = await render({ nav: { ...BASE.nav, groups: [{ items }] } })
  const paths = new Set()
  for (const item of items) {
    const link = tags(page, 'a').find((a) => a.attrs.href === item.href)!
    const svg = tags(link, 'svg')[0]!
    assert.equal(svg.attrs.viewBox, '0 0 16 16')
    assert.equal(svg.attrs['stroke-width'], '1.5')
    paths.add(tags(svg, 'path')[0]!.attrs.d)
  }
  assert.equal(paths.size, 3)
})
