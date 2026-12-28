/* global document */

/*
 * What a server render cannot show, checked in the browser you open this in: an answer that arrives
 * late keeps the page in place. A failure adds a notice without remounting the page. Each case loads an
 * example page in a frame of the given size and then lets the answer arrive. Then come an entry's
 * own pages and tabs with long names, in large text too, and last the menu on its own button: what
 * it says, what it fills and where it leaves the keyboard.
 */

import { organizationLinks, appState, pickerEnter, phoneAlignment } from './choice-checks.mjs'
import {
  layout,
  bareMenu,
  modal,
  inlineSearch,
  landmarks,
  canvasInsets,
  phoneCanvas,
  nonModalSearch,
} from './layout-checks.mjs'

const PAGES = [
  '/inbox',
  '/routes',
  '/inbox/ticket',
  '/review',
  '/routes/route',
  '/orders',
  '/reviews',
  '/home',
]
/* Pages with a store menu, and what else can change the header on arrival. */
const STORE_PAGES = ['/inbox', '/routes', '/routes/route']
const ALSO = ['&stores=none', '&unlisted=1', '&bare=1']
const WIDE = [1280, 800]
const PHONE = [390, 664]
/* 768 is the narrowest window with the left column, where the header has least room. */
const SIZES = [WIDE, [768, 900], PHONE, [320, 640]]

const PLACES = {
  'header height': ['.aui-frame__bar', 3],
  organization: ['.aui-frame__bar .aui-frame__org'],
  'app name vertical position': ['.aui-frame__bar .aui-frame__apps', 1],
  'first rail entry': ['.aui-frame__column a'],
  title: ['.aui-frame__title'],
  search: ['.aui-frame__search'],
  assistant: ['.aui-frame__assistant-button'],
  account: ['.aui-frame__person'],
}

const frame = document.getElementById('frame')
const report = document.getElementById('report')
const failures = []
let cases = 0

const pause = (ms = 50) => new Promise((done) => setTimeout(done, ms))

async function until(found, what) {
  for (let tries = 0; tries < 200; tries += 1) {
    const value = found()
    if (value) return value
    await pause(25)
  }
  throw new Error(`never saw ${what}`)
}

async function load(address, [width, height], text) {
  frame.width = width
  frame.height = height
  await new Promise((done) => {
    frame.onload = done
    frame.src = address
  })
  const page = frame.contentDocument
  page.documentElement.style.fontSize = `${text}%`
  await page.fonts.ready
  /* React marks the elements it has taken over. */
  await until(() => {
    const main = page.querySelector('main')
    return main && Object.keys(main).some((key) => key.startsWith('__react'))
  }, 'the page come alive')
  await pause()
  return page
}

async function answer() {
  const view = frame.contentWindow
  view.dispatchEvent(new view.Event('ex:answer'))
  const root = view.document.querySelector('.aui-frame')
  if (root) await until(() => root.dataset.console !== 'loading', 'the console answer')
  else await pause(150)
}

function places(page) {
  return Object.entries(PLACES).map(([name, [selector, side]]) => {
    const box = page.querySelector(selector)?.getBoundingClientRect()
    if (!box || box.width <= 1) return `${name} absent`
    /* At high zoom, a notice can scroll the page to keep the focused field visible. */
    const x = name === 'search' ? box.right : box.x
    const y = box.y + (name === 'title' ? page.defaultView.scrollY : 0)
    const sides = [x, y, box.width, box.height].map(Math.round)
    return `${name} ${side === undefined ? sides.slice(0, 2) : sides[side]}`
  })
}

const rows = (page) =>
  [...page.querySelectorAll('[role="menu"] [role="menuitem"]')].map((row) => row.textContent)

function press(element, key) {
  const view = element.ownerDocument.defaultView
  element.dispatchEvent(new view.KeyboardEvent('keydown', { key, bubbles: true }))
}

function expect(label, what, passed, detail = '') {
  if (!passed) failures.push(`${label}: ${what} ${detail}`.trim())
}

async function arrival(path, size, text, kind, query = '') {
  const label = `${path} ${size[0]} at ${text}%, ${kind}${query}`
  const page = await load(`${path}?console=${kind}&hold=1${query}`, size, text)
  const note = page.querySelector('.ex-note')
  note.value = 'kept'
  note.focus()
  const before = places(page)
  const content = () =>
    [...page.querySelector('main').children].slice(1, 3).map((child) => {
      const { x, y, width } = child.getBoundingClientRect()
      return [x, y, width].map(Math.round).join(' ')
    })
  const above = content()

  await answer()

  const state = page.querySelector('.aui-frame').dataset.console
  expect(label, 'the answer arrived', state === (kind === 'late' ? 'ready' : 'unavailable'), state)
  const mounts = page.getElementById('ex-mounts').textContent
  expect(label, 'the page mounts once', mounts.includes(' 1 time'), mounts)
  expect(label, 'the page is the same element', page.querySelector('.ex-note') === note)
  expect(label, 'what was typed stays', note.value === 'kept')
  expect(label, 'focus stays', page.activeElement === note)
  const after = places(page)
  before.forEach((place, index) => {
    expect(label, 'holds its place', place === after[index], `${place} became ${after[index]}`)
  })
  /* Home shows its list only once there is an answer. */
  if (kind === 'failed')
    expect(label, 'failure notice', Boolean(page.querySelector('.aui-frame__notice')))
  else if (path !== '/home')
    expect(label, 'the content holds its place', String(above) === String(content()))
}

async function opensNothing(menu, size) {
  const label = `open=${menu} ${size[0]}`
  const page = await load(`/inbox?console=late&hold=1&open=${menu}`, size, 100)
  const open = () => page.querySelectorAll('[role="menu"],[role="dialog"]').length
  const before = open()
  await answer()
  expect(label, 'no menu opens or shuts on arrival', open() === before, `${before} to ${open()}`)
}

async function accountRows(size) {
  const label = `account menu ${size[0]}`
  const page = await load('/inbox?console=late&hold=1', size, 100)
  const trigger = page.querySelector('button.aui-frame__person')
  const open = async () => {
    trigger.focus()
    press(trigger, 'Enter')
    await until(() => rows(page).length, 'the account menu')
  }

  await open()
  const held = rows(page)
  await answer()
  expect(label, 'an open menu keeps its rows', String(rows(page)) === String(held), `${rows(page)}`)

  press(page.querySelector('[role="menu"]'), 'Escape')
  await until(() => !page.querySelector('[role="menu"]'), 'the menu close')
  await open()
  expect(label, 'the next one has My settings', rows(page)[0] === 'My settings', `${rows(page)}`)
}

/* A row that gets other words while the menu is open stays where it is. */
async function accountNews(size) {
  const label = `account news ${size[0]}`
  const page = await load('/inbox?console=late&hold=1&news=1', size, 100)
  const trigger = page.querySelector('button.aui-frame__person')
  trigger.focus()
  press(trigger, 'Enter')
  await until(() => rows(page).length, 'the account menu')
  const held = rows(page)
  const row = [...page.querySelectorAll('[role="menuitem"]')][held.indexOf('Notifications')]
  row.focus()
  await answer()
  const wanted = held.map((text) => (text === 'Notifications' ? 'Notifications, 3 new' : text))
  await until(() => rows(page).includes('Notifications, 3 new'), 'the new words')
  expect(label, 'only the words change', String(rows(page)) === String(wanted), `${rows(page)}`)
  expect(label, 'the row keeps the focus', page.activeElement === row)
}

const left = (element) => Math.round(element.getBoundingClientRect().x)

async function entryPages(size, text) {
  const label = `menu ${size[0]} at ${text}%`
  const page = await load('/orders', size, text)
  const { panel } = await pick(page, 'menu')
  const entry = panel.querySelector('.aui-frame__item .aui-frame-menu__label')
  const inner = panel.querySelector('.aui-frame__item-page .aui-frame-menu__label')
  expect(
    label,
    'subpage under the entry',
    Math.abs(left(entry) - left(inner)) <= 1,
    `${left(entry)} and ${left(inner)}`
  )
}

async function longTabs(size, text) {
  const label = `long tabs ${size[0]} at ${text}%`
  const page = await load('/reviews?names=long', size, text)
  const row = page.querySelector('.aui-frame__page-tabs')
  const current = row.querySelector('[aria-current]')
  const wide = page.documentElement.scrollWidth - size[0]
  expect(label, 'the page is no wider than the window', wide <= 0, `${wide} px`)
  expect(label, 'the current tab shows its start', left(current) >= left(row), `${left(current)}`)
}

const shown = (element) => element.getClientRects().length > 0
const hidden = (element) => element.closest('[aria-hidden="true"]') !== null

/* The menu on its own button, opened with the keyboard. */
async function ownMenu(query = '', size = WIDE) {
  const page = await load(`/menu${query}`, size, 100)
  const button = page.querySelector('header button')
  button.focus()
  press(button, 'Enter')
  const menu = await until(() => page.querySelector('[role="menu"]'), 'the menu')
  await until(() => menu.contains(page.activeElement), 'the keyboard in the menu')
  const said = () => page.querySelector('[role="status"]').textContent
  const told = () => page.getElementById('ex-menu').textContent
  return { page, menu, said, told }
}

async function announces(size) {
  const label = `menu ${size[0]}`
  const { page, menu, said, told } = await ownMenu('', size)
  await until(() => hidden(page.getElementById('ex-menu')), 'the rest of the page be hidden')
  const status = page.querySelector('[role="status"]')
  expect(label, 'the words are announced', !hidden(status), 'under aria-hidden')
  expect(label, 'the announced words', said() === 'Could not load your apps.', said())
  expect(
    label,
    'the menu holds no live region',
    !menu.querySelector('[role="status"], [aria-live]')
  )
  expect(label, 'the app is told it opened', told().includes('is open'), told())
  const { height } = menu.getBoundingClientRect()
  if (size === PHONE)
    expect(label, 'the menu fills the window', height > size[1] * 0.75, `${height} px`)
  press(menu, 'Escape')
  await until(() => !page.querySelector('[role="menu"]'), 'the menu close')
  expect(label, 'the app is told it closed', told().includes('is closed'), told())
}

async function itsOwnMode() {
  const { menu } = await ownMenu('?theme=dark')
  const fill = menu.ownerDocument.defaultView.getComputedStyle(menu).backgroundColor
  const light = fill
    .match(/[\d.]+/g)
    .slice(0, 3)
    .map(Number)
  expect('menu in its own mode', 'the menu is dark on a light page', Math.max(...light) < 128, fill)
}

async function triesAgain(then) {
  const label = `menu, trying again ends ${then}`
  const { page, menu, said, told } = await ownMenu(`?then=${then}`)
  const row = () => menu.querySelector('.aui-frame-panel__retry')
  const first = row()
  first.focus()
  press(first, 'Enter')
  await until(() => said() === 'Loading your apps...', 'the read')
  expect(label, 'the row stays', row() === first)
  expect(label, 'the row keeps the keyboard', page.activeElement === first)
  expect(label, 'the row cannot be chosen', first.getAttribute('aria-disabled') === 'true')
  press(first, 'Enter')
  await pause()
  expect(label, 'one read at a time', told().includes('Tried 1 times'), told())
  await answer()

  if (then === 'failed') {
    expect(label, 'a second failure is announced', said() === 'Could not load your apps.', said())
    expect(label, 'the row can be chosen again', !first.hasAttribute('aria-disabled'))
    expect(label, 'the row still has the keyboard', page.activeElement === first)
    press(first, 'Escape')
    await until(() => !page.querySelector('[role="menu"]'), 'the menu close')
    const button = page.querySelector('header button')
    await until(() => page.activeElement === button, 'the keyboard back on the button')
    press(button, 'Enter')
    const next = await until(() => page.querySelector('[role="menu"]'), 'the menu again')
    await until(() => next.contains(page.activeElement), 'the keyboard in it')
    await pause(100)
    const top = [...next.querySelectorAll('[role="menuitem"]')].find(shown)
    const at = page.activeElement.textContent.slice(0, 40)
    expect(label, 'opened again, it starts at the first row', page.activeElement === top, at)
    return
  }
  await until(() => !row(), 'the row go')
  await pause(100)
  const at = () => page.activeElement.textContent.slice(0, 40)
  expect(label, 'the keyboard is on the menu itself', page.activeElement === menu, at())
  press(page.activeElement, 'Enter')
  await pause(100)
  const menus = page.querySelectorAll('[role="menu"]').length
  expect(label, 'Enter chooses nothing', menus === 1 && page.activeElement === menu, at())
  press(menu, 'ArrowDown')
  await until(() => page.activeElement !== menu, 'the arrow move the keyboard')
  const top = [...menu.querySelectorAll('[role="menuitem"]')].find(shown)
  expect(label, 'the arrow reaches the first row', page.activeElement === top, at())
}

async function organizations() {
  const label = 'menu, other organizations'
  const { page, menu } = await ownMenu()
  const trigger = menu.querySelector('.aui-frame-panel__switch')
  trigger.focus()
  press(trigger, 'ArrowRight')
  const inner = await until(() => page.querySelectorAll('[role="menu"]')[1], 'the organizations')
  await until(() => inner.contains(page.activeElement), 'the keyboard among them')
  for (const key of 'lim') press(page.activeElement, key)
  await pause(200)
  const found = page.activeElement.textContent
  expect(label, 'typing a name finds it', found.includes('Lima Goods'), found)

  const view = frame.contentWindow
  view.dispatchEvent(new view.Event('ex:busy'))
  await pause(150)
  const rows = [...inner.querySelectorAll('[role="menuitem"]')]
  const free = rows.filter((row) => row.getAttribute('aria-disabled') !== 'true')
  expect(
    label,
    'none can be chosen during a change',
    !free.length,
    `${free.length} of ${rows.length}`
  )
}

const picker = '.aui-frame-picker'
const bar = '.aui-frame__bar'
const trigger = (kind) =>
  kind === 'menu' ? '.aui-frame__phone-menu' : `${bar} [data-part="${kind}"] .aui-frame__change`
async function click(page, selector) {
  const button = await until(() => page.querySelector(selector), selector)
  button.focus()
  button.click()
  await pause()
  return button
}
async function pick(page, kind) {
  const button = await click(page, trigger(kind))
  const panel = await until(() => page.querySelector(`[data-picker="${kind}"]`), kind)
  expect(
    kind,
    'panel named and focused',
    panel.getAttribute('aria-labelledby') && panel.contains(page.activeElement)
  )
  return { button, panel }
}
async function dismiss(page, button) {
  press(page.activeElement, 'Escape')
  await until(
    () => !page.querySelector(picker) && page.activeElement === button,
    'focus back on ' + button.className
  )
}
function typeInto(input, text) {
  const view = input.ownerDocument.defaultView
  const proto = input.tagName === 'TEXTAREA' ? view.HTMLTextAreaElement : view.HTMLInputElement
  Object.getOwnPropertyDescriptor(proto.prototype, 'value').set.call(input, text)
  input.dispatchEvent(new view.Event('input', { bubbles: true }))
}
async function geometry(size) {
  const selectors = [
    '.aui-frame__org',
    '.aui-frame__apps',
    '.aui-frame__store',
    '.aui-frame__search',
    '.aui-frame__assistant-button',
    '.aui-frame__person',
  ]
  let baseline
  for (const app of ['helpdesk', 'commerce', 'reviews', 'subscriptions', 'action-ledger']) {
    const page = await load('/studio/' + app, size, 100)
    const slots = selectors.map((s) => {
      const el = page.querySelector(bar + ' ' + s)
      const { x, y, width, height } = el.getBoundingClientRect()
      if (size !== PHONE || s !== '.aui-frame__org')
        expect(app, s + ' is visible', width > 0 && height > 0)
      return [x, y, width, height].map(Math.round)
    })
    const label = page.querySelector(bar + ' .aui-frame__apps .aui-frame-menu__label')
    expect(app, 'full app name', label.scrollWidth <= label.clientWidth)
    // The app name sets the position of its arrow and the following store.
    // Everything else stays anchored as the app changes.
    const anchors =
      size === PHONE
        ? slots
        : [slots[0], slots[1].slice(0, 2), slots[2].slice(1), ...slots.slice(3)]
    baseline ??= JSON.stringify(anchors)
    expect(
      app,
      'same bar anchors',
      baseline === JSON.stringify(anchors),
      JSON.stringify(anchors) + ' expected ' + baseline
    )
    const rect = (s) => page.querySelector(s).getBoundingClientRect()
    const rail = rect('.aui-frame__column')
    expect(app, 'bar fills viewport', rect(bar).width === size[0])
    if (size !== PHONE) {
      expect(
        app,
        'bar, menu and title',
        rect(bar).height === 56 &&
          rail.y === 56 &&
          rail.width === 232 &&
          rect('.aui-frame__page').height === 56
      )
      expect(app, 'search width', slots[3][2] === 280)
      for (const kind of ['org', 'apps', 'store']) {
        const arrow = rect(trigger(kind))
        expect(app, kind + ' arrow', arrow.width === 24 && arrow.height === 24)
        const name = rect(bar + ' [data-part="' + kind + '"] .aui-frame-menu__label')
        expect(app, kind + ' arrow follows its name', arrow.left - name.right === 8)
      }
    }
  }
}
async function switches(size) {
  const page = await load('/inbox?orgs=many', size, 100)
  for (const kind of ['org', 'apps', 'store']) {
    const { button, panel } = await pick(page, size === PHONE ? 'menu' : kind)
    if (size === PHONE) await click(page, `${picker} [data-part="${kind}"] .aui-frame__change`)
    const field = panel.querySelector('input')
    const term = { org: 'Harbor', apps: 'Commerce', store: 'Fieldwork EU' }[kind]
    typeInto(field, term)
    await pause()
    press(field, 'ArrowDown')
    expect(
      kind,
      'filter and arrow reach ' + term,
      page.activeElement.textContent.includes(term),
      page.activeElement.textContent.slice(0, 60)
    )
    await dismiss(page, button)
  }
  const { panel } = await pick(page, 'store')
  expect(
    'store',
    'inactive store disabled',
    panel.querySelector('button:disabled')?.textContent.includes('Kiln')
  )
  press(panel.querySelector('input'), 'ArrowDown')
  press(page.activeElement, 'ArrowUp')
  expect('store', 'arrows skip disabled items', !page.activeElement.disabled)
}
async function searchKeys(size, mod) {
  const page = await load('/inbox', size, 100)
  const view = page.defaultView
  const shortcut = () =>
    page.body.dispatchEvent(
      new view.KeyboardEvent('keydown', { key: 'k', [mod]: true, bubbles: true, cancelable: true })
    )
  press(page.body, '/')
  await until(() => page.activeElement.classList.contains('ex-filter'), 'list filter')
  expect('list', 'slash leaves search closed', !page.querySelector('dialog[open]'))
  shortcut()
  const field = await until(() => page.querySelector('dialog[open] [role=combobox]'), 'search open')
  await until(() => page.activeElement === field, 'input focused')
  typeInto(field, 'moss bowl')
  const selected = () => page.querySelector('[role=option][aria-selected=true]')
  await until(() => selected()?.textContent.includes('Jon Bell'), 'first result')
  press(field, 'ArrowDown')
  await until(() => selected()?.textContent.includes('Ruth'), 'next result')
  press(field, 'ArrowUp')
  await until(() => selected()?.textContent.includes('Jon Bell'), 'previous result')
  const everywhere = await click(page, '[data-scope=everywhere]')
  expect('search', 'scope changed', everywhere.getAttribute('aria-selected') === 'true')
  press(field, 'Escape')
  await until(() => !page.querySelector('dialog.aui-frame-search'), 'search unmounted')
  expect(
    'search',
    'returns focus to trigger or shortcut origin',
    page.activeElement.matches('.aui-frame__search,.ex-filter'),
    page.activeElement.className
  )
  await pause()
  shortcut()
  const input = await until(() => page.querySelector('dialog[open] input'), 'second search')
  typeInto(input, 'moss bowl')
  await until(() => selected()?.textContent.includes('Jon Bell'), 'fresh results')
  press(input, 'ArrowUp')
  await until(() => selected()?.classList.contains('aui-frame-search__ask'), 'assistant row')
  press(input, 'Enter')
  await until(
    () => page.querySelector('.aui-frame__sheet')?.textContent.includes('moss bowl'),
    'question handed off'
  )
  press(page.querySelector('.aui-frame__ask-input'), 'Escape')
  await until(() => !page.querySelector('.aui-frame__sheet'), 'assistant closes')
}
async function searchState(kind, words) {
  const page = await load('/inbox?open=search&search=' + kind, PHONE, 100)
  await until(
    () => page.querySelector('.aui-frame-search__status')?.textContent.includes(words),
    words
  )
  expect(kind, 'assistant row present', Boolean(page.querySelector('.aui-frame-search__ask')))
  if (kind === 'failed') await click(page, '.aui-frame-search__retry')
}
async function change(page, term) {
  const { panel } = await pick(page, 'store')
  const choice = [...panel.querySelectorAll('button')].find((b) => b.textContent.includes(term))
  choice.click()
  await pause()
}
async function draft(failed) {
  const page = await load('/inbox?draft=1' + (failed ? '&save=failed' : ''), WIDE, 100)
  const note = page.querySelector('.ex-reply')
  typeInto(note, 'Keep this exact reply')
  await pause()
  await change(page, 'Fieldwork EU')
  const confirm = picker + ' .aui-frame-button--primary'
  await click(page, picker + ' .aui-frame-button:not(.aui-frame-button--primary)')
  expect(
    'cancel',
    'no scope change',
    page.querySelector(bar + ' .aui-frame__store').textContent.includes('All stores')
  )
  await change(page, 'Fieldwork EU')
  await click(page, confirm)
  if (failed) {
    expect(
      'draft',
      'failed save stays put',
      Boolean(page.querySelector(picker + ' [role=alert]')) &&
        page.querySelector(bar + ' .aui-frame__store').textContent.includes('All stores')
    )
  } else {
    expect(
      'draft',
      'new store',
      page.querySelector(bar + ' .aui-frame__store').textContent.includes('Fieldwork EU')
    )
    await change(page, 'All stores')
  }
  expect(
    'draft',
    'preserved exact text',
    page.querySelector('.ex-reply')?.value === 'Keep this exact reply'
  )
}
async function storeRoute(view, target) {
  const page = await load('/inbox?view=' + view, PHONE, 100)
  await change(page, 'Fieldwork EU')
  const href = page.querySelector('.aui-frame__page-tab[aria-current]').getAttribute('href')
  expect(
    'store',
    view + ' to ' + target,
    href.includes('view=' + target) && href.includes('store=eu'),
    href
  )
}
async function barStates() {
  const alone = await load('/inbox?console=none', WIDE, 100)
  expect(
    'standalone',
    'local app and store without dead arrows',
    !alone.querySelector(trigger('apps')) &&
      !alone.querySelector(trigger('org')) &&
      !alone.querySelector(trigger('store')) &&
      alone.querySelector(bar + ' .aui-frame__store').textContent.includes('Fieldwork')
  )
  const detail = await load('/routes/route', WIDE, 100)
  expect(
    'detail',
    'plain store label',
    !detail.querySelector(trigger('store')) && !!detail.querySelector(bar + ' .aui-frame__store')
  )
  const settings = await load('/studio/reviews/settings', WIDE, 100)
  expect(
    'settings',
    'back instead of settings link',
    Boolean(settings.querySelector('.aui-frame__return')) &&
      !settings.querySelector('.aui-frame__settings')
  )
  const legacy = await load('/inbox?search=legacy', WIDE, 100)
  await click(legacy, '.aui-frame__search')
  expect('legacy', 'app dialog', Boolean(legacy.querySelector('dialog.ex-search[open]')))
  const retry = await load('/inbox?console=unavailable', WIDE, 100)
  await click(retry, '.aui-frame__notice button')
  expect(
    'retry',
    'restores switcher',
    !retry.querySelector('.aui-frame__notice') && Boolean(retry.querySelector(trigger('apps')))
  )
}

async function keyboardChoices() {
  const page = await load('/inbox?orgs=many', WIDE, 100)
  const { panel } = await pick(page, 'org')
  const field = panel.querySelector('input')
  typeInto(field, 'zzzzz')
  await pause()
  press(field, 'Enter')
  await pause()
  expect('no match', 'Enter leaves picker open', panel.isConnected)
  typeInto(field, 'Linden')
  await pause()
  press(field, 'Enter')
  await until(
    () => page.querySelector('.aui-frame__org').textContent.includes('Linden'),
    'chosen organization'
  )
  const { panel: appPanel } = await pick(page, 'apps')
  expect(
    'permissions',
    'management link omitted for a member',
    !appPanel.textContent.includes('Turn on an app')
  )
}
async function fit(size, text) {
  const page = await load('/inbox', size, text)
  const label = 'bar ' + size[0] + ' at ' + text + '%'
  const visibleParts = [
    ...page.querySelectorAll(bar + ' > .aui-frame__place, ' + bar + ' > .aui-frame__tools'),
  ].filter(shown)
  expect(
    label,
    'no sideways scroll',
    page.documentElement.scrollWidth <= size[0],
    String(page.documentElement.scrollWidth)
  )
  for (const slot of visibleParts) {
    const box = slot.getBoundingClientRect()
    expect(label, 'inside window', box.x >= 0 && box.right <= size[0], slot.className)
    const arrow = slot.querySelector('button.aui-frame__change')
    const icon = slot.querySelector('.aui-frame__name > :first-child')
    if (arrow && icon && shown(arrow) && shown(icon))
      expect(
        label,
        'arrow clears icon',
        left(arrow) >= Math.floor(icon.getBoundingClientRect().right),
        slot.className
      )
  }
}

async function clearsWhileSaving() {
  const page = await load('/inbox?draft=1&save=clears', PHONE, 100)
  const text = page.querySelector('.ex-reply').value
  await change(page, 'Fieldwork EU')
  await click(page, picker + ' .aui-frame-button--primary')
  await until(
    () => page.querySelector(bar + ' .aui-frame__store').textContent.includes('Fieldwork EU'),
    'change after save clears the draft flag'
  )
  await change(page, 'All stores')
  expect('saved', 'original draft restored', page.querySelector('.ex-reply').value === text)
}

async function providerChanges() {
  const page = await load(
    '/inbox?console=late&hold=1&open=search&search=slow&q=moss+bowl',
    WIDE,
    100
  )
  const option = '.aui-frame-search__results [role=option]:not(.aui-frame-search__ask)'
  await until(() => page.querySelector(option), 'local result')
  await answer()
  expect(
    'new search provider',
    'previous results disappear during the lookup',
    !page.querySelector(option)
  )
  await until(() => page.querySelector(option), 'new results')
  expect(
    'new search provider',
    'connected results replace local ones',
    page.querySelectorAll(option).length === 6
  )
}

async function assistantBadges(size, mode) {
  const page = await load('/inbox?open=assistant&mode=' + mode, size, 100)
  const dark = mode === 'dark'
  const ink = dark ? 'rgb(22, 22, 26)' : 'rgb(255, 255, 255)'
  const blue = dark ? 'rgb(147, 197, 253)' : 'rgb(29, 78, 216)'
  const bar = size === PHONE ? 26 : 18
  const heading = page.querySelector('.aui-frame__sheet-head')
  expect('Assistant', 'panel head height', heading.getBoundingClientRect().height === 56)
  for (const [parent, height] of [
    ['.aui-frame__assistant-button', bar],
    ['.aui-frame__sheet', 20],
    ['.ex-state', 14],
  ]) {
    const mark = page.querySelector(parent + ' .aui-frame-agent')
    const box = mark.getBoundingClientRect()
    const letter = mark.firstElementChild.getBoundingClientRect()
    const css = page.defaultView.getComputedStyle(mark)
    const width = Math.round(height * 0.92)
    expect(
      parent,
      'arch dimensions',
      box.height === height &&
        box.width === width &&
        parseFloat(css.borderTopLeftRadius) === width / 2 &&
        parseFloat(css.borderBottomLeftRadius) === Math.max(2, height * 0.12)
    )
    expect(parent, 'letter position', Math.abs(letter.top - box.top - height * 0.08) < 0.05)
    expect(parent, 'badge colors in ' + mode, css.color === ink && css.backgroundColor === blue)
  }
  const submit = page.querySelector('.aui-frame__ask-send')
  if (size === PHONE) {
    const box = submit.getBoundingClientRect()
    const center = box.left + box.width / 2
    expect(
      'Ask',
      '44px phone tap target',
      box.width >= 44 &&
        [box.top - 4.5, box.bottom + 4.5].every((y) => page.elementFromPoint(center, y) === submit)
    )
  }
  const field = page.querySelector('.aui-frame__ask-input')
  field.value = 'Example question'
  submit.click()
  await until(
    () => page.querySelector('.ex-chat').textContent.includes('Example question'),
    'Ask submits the question'
  )
  expect('Ask', 'clears the input', field.value === '')
}

async function run() {
  const regressions = [
    organizationLinks,
    layout,
    phoneCanvas,
    canvasInsets,
    nonModalSearch,
    bareMenu,
    modal,
    inlineSearch,
    appState,
    pickerEnter,
    landmarks,
    phoneAlignment,
  ]
  const all = [
    () => assistantBadges(WIDE, 'light'),
    () => assistantBadges(PHONE, 'dark'),
    keyboardChoices,
    providerChanges,
    clearsWhileSaving,
    ...SIZES.flatMap((size) => [100, 200].map((text) => () => fit(size, text))),
    barStates,
    () => draft(false),
    () => draft(true),
    () => storeRoute('ready', 'ready'),
    () => storeRoute('approval', 'all'),
    () => searchState('loading', 'Searching'),
    () => searchState('empty', 'No results'),
    () => searchState('failed', 'Search failed'),
  ]
  for (const size of [WIDE, PHONE]) {
    all.push(
      () => geometry(size),
      () => switches(size),
      () => searchKeys(size, size === PHONE ? 'metaKey' : 'ctrlKey')
    )
  }
  for (const path of PAGES)
    for (const size of SIZES)
      for (const text of [100, 200])
        for (const kind of ['late', 'failed']) all.push(() => arrival(path, size, text, kind))
  for (const path of STORE_PAGES)
    for (const size of SIZES)
      for (const query of ALSO) all.push(() => arrival(path, size, 100, 'late', query))
  for (const size of [WIDE, PHONE]) {
    for (const menu of ['apps', 'store', 'account']) all.push(() => opensNothing(menu, size))
    all.push(() => accountRows(size))
    all.push(() => accountNews(size))
  }
  for (const text of [100, 200]) {
    for (const size of [PHONE, [320, 640]]) all.push(() => entryPages(size, text))
    for (const size of SIZES) all.push(() => longTabs(size, text))
  }
  for (const size of [WIDE, PHONE]) all.push(() => announces(size))
  for (const then of ['failed', 'ready']) all.push(() => triesAgain(then))
  all.push(itsOwnMode, organizations)

  if (document.location.search === '?regressions') all.length = 0
  for (const check of regressions) all.push(() => check(load))

  for (const check of all) {
    try {
      await check()
    } catch (error) {
      failures.push(`${frame.src}: ${error.message}`)
    }
    cases += 1
    report.textContent = `${cases} of ${all.length}`
  }

  document.title = failures.length ? 'failed' : 'passed'
  report.textContent = [`${document.title}: ${cases} cases`, ...failures].join('\n')
}

run()
