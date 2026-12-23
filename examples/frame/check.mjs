/* global document */

/*
 * What a server render cannot show, checked in the browser you open this in: an answer that arrives
 * late, or cannot be read, remounts nothing, moves nothing and opens nothing. Each case loads an
 * example page in a frame of the given size and then lets the answer arrive. The last cases look at
 * an entry's own pages and at tabs with long names, in large text too.
 */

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
/* Pages with a store menu, and what else can change the header or the tab bar on arrival. */
const STORE_PAGES = ['/inbox', '/routes', '/routes/route']
const ALSO = ['&stores=none', '&unlisted=1', '&bare=1']
const WIDE = [1280, 800]
const PHONE = [390, 664]
/* 768 is the narrowest window with the left column, where the header has least room. */
const SIZES = [WIDE, [768, 900], PHONE, [320, 640]]

/* Where each of these starts, and how tall the header and the rail head are. */
const PLACES = {
  'header height': ['.aui-frame__bar', 3],
  'rail head height': ['.aui-frame__where', 3],
  'app name': ['.aui-frame__where-app'],
  'first rail entry': ['.aui-frame__column a'],
  title: ['.aui-frame__title'],
  search: ['.aui-frame__search'],
  account: ['.aui-frame__person'],
  'tab bar': ['.aui-frame__tabs'],
  'Approvals tab': ['.aui-frame__tabs a[href="#approvals"]'],
  'assistant tab': ['.aui-frame__tab-assistant'],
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
  await pause(150)
}

function places(page) {
  return Object.entries(PLACES).map(([name, [selector, side]]) => {
    const box = page.querySelector(selector)?.getBoundingClientRect()
    if (!box || box.width <= 1) return `${name} absent`
    /* Search fills what the words beside it leave, so it is its far end that must stay. */
    const x = name === 'search' ? box.right : box.x
    const sides = [x, box.y, box.width, box.height].map(Math.round)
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
    [...page.querySelector('main').children].slice(0, 2).map((child) => {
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
    /* On a phone, Home gives its title's place to the organization switch. */
    if (path === '/home' && size[0] < 768 && place.startsWith('title ')) return
    expect(label, 'holds its place', place === after[index], `${place} became ${after[index]}`)
  })
  /* Home shows its list only once there is an answer. */
  if (path !== '/home')
    expect(label, 'the content holds its place', String(above) === String(content()))
}

async function opensNothing(menu, size) {
  const label = `open=${menu} ${size[0]}`
  const page = await load(`/inbox?console=late&hold=1&open=${menu}`, size, 100)
  const open = () => page.querySelectorAll('[role="menu"]').length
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

const left = (element) => Math.round(element.getBoundingClientRect().x)

async function entryPages(size, text) {
  const label = `title menu ${size[0]} at ${text}%`
  const page = await load('/orders', size, text)
  press(page.querySelector('button[aria-label$=" menu"]'), 'Enter')
  await until(() => page.querySelector('.aui-frame-menu__page'), "an entry's pages")
  const [entry, inner] = [
    '.aui-frame-menu__row:not(.aui-frame-menu__page)',
    '.aui-frame-menu__page',
  ].map((row) => left(page.querySelector(`.aui-frame-title-menu ${row} .aui-frame-menu__label`)))
  expect(label, "a page starts below its entry's name", entry === inner, `${entry} and ${inner}`)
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

async function run() {
  const all = []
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
  }
  for (const text of [100, 200]) {
    for (const size of [PHONE, [320, 640]]) all.push(() => entryPages(size, text))
    for (const size of SIZES) all.push(() => longTabs(size, text))
  }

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
