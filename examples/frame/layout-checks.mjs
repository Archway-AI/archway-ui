/* The caller supplies a fresh, hydrated example page for each check. */
const wide = [1440, 900]
const pause = () => new Promise((resolve) => setTimeout(resolve, 25))

async function until(read, label) {
  for (let i = 0; i < 100; i++) {
    const found = read()
    if (found) return found
    await pause()
  }
  throw new Error('Did not see ' + label)
}

function press(target, key, modifiers = {}) {
  const view = target.ownerDocument.defaultView
  target.dispatchEvent(
    new view.KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...modifiers })
  )
}

export async function canvasInsets(load) {
  const errors = []
  for (const [width, height] of [wide, [390, 844]]) {
    const page = await load('/canvas?view=edit', [width, height], 100)
    const main = page.querySelector('main').getBoundingClientRect()
    const title = page.querySelector('h1').getBoundingClientRect()
    const action = page.querySelector('.aui-frame-button--primary').getBoundingClientRect()
    const inset = width === 390 ? 16 : 28
    const left = title.left - main.left
    const right = main.right - action.right
    if (left !== inset || right !== inset)
      errors.push(
        width + ' px title and action insets: ' + left + ', ' + right + ' (expected ' + inset + ')'
      )
  }
  if (errors.length) throw new Error(errors.join('. '))
}

export async function phoneCanvas(load) {
  const errors = []
  for (const view of ['edit', 'read']) {
    const page = await load('/canvas?state=detail&view=' + view, [390, 844], 100)
    const main = page.querySelector('main')
    const rect = (sel) => page.querySelector(sel).getBoundingClientRect()
    const bottom = rect('.aui-frame__page').bottom
    const start = rect('.ex-canvas').top
    const style = page.createElement('style')
    style.textContent =
      '.aui-frame[data-page=detail]:has(.aui-frame__actions) main {padding-bottom:10rem}'
    page.head.append(style)
    const canvas = rect('.ex-canvas')
    const reserve = view === 'edit' ? 160 : 0
    if (rect('.aui-frame__back').left !== 16)
      errors.push('Back at ' + rect('.aui-frame__back').left)
    if (main.querySelector('.aui-frame__actions:empty')) errors.push(view + ' empty actions')
    if (start !== bottom || canvas.top !== start || canvas.bottom !== 844 - reserve)
      errors.push(
        `${view} title ends at ${bottom}, canvas starts at ${start} then ${canvas.top}, ends at ${canvas.bottom}`
      )
  }
  if (errors.length) throw new Error(errors.join('. '))
}

export async function nonModalSearch(load) {
  const errors = []
  for (const [open, selector] of [
    ['popover', '[data-slot=popover-content] button'],
    ['panel', 'dialog[open]:not(:modal) button'],
  ]) {
    const page = await load('/inbox?state=' + open, wide, 100)
    const control = await until(() => page.querySelector(selector), open)
    control.focus()
    press(control, 'k', { metaKey: true })
    await pause()
    if (!page.activeElement.matches('dialog:modal .aui-frame-search__input')) errors.push(open)
  }
  if (errors.length) throw new Error('Command K blocked over ' + errors.join(', '))
}

export async function layout(load) {
  const canvas = await load('/canvas', wide, 100)
  const area = canvas.querySelector('.ex-canvas').getBoundingClientRect()
  const title = canvas.querySelector('.aui-frame__page').getBoundingClientRect()
  const expected = canvas.defaultView.innerHeight - title.bottom
  const editor = await load('/editor', wide, 100)
  const width = editor.documentElement.clientWidth
  const main = editor.querySelector('main').getBoundingClientRect()
  const bar = editor.querySelector('.aui-frame__bar').getBoundingClientRect()
  const field = editor.querySelector('.ex-editor textarea').getBoundingClientRect()
  const errors = []
  const heading = editor.querySelector('.aui-frame__page').getBoundingClientRect()
  const toolbar = editor.querySelector('.ex-editor').getBoundingClientRect()
  if (toolbar.top < heading.bottom)
    errors.push('Editor toolbar starts ' + (heading.bottom - toolbar.top) + ' px inside title')
  if (
    expected < 600 ||
    Math.abs(area.height - expected) > 1 ||
    Math.abs(area.top - title.bottom) > 1
  )
    errors.push('Canvas height ' + area.height + ', expected ' + expected + ' below the title')
  if (
    bar.x !== 0 ||
    main.x !== 0 ||
    bar.width !== width ||
    main.width !== width ||
    field.width < width - 60
  )
    errors.push(
      'Editor x ' +
        main.x +
        ', widths of main, bar and field ' +
        [main.width, bar.width, field.width].join(', ') +
        ' in ' +
        width
    )
  if (errors.length) throw new Error(errors.join('. '))
}

export async function modal(load) {
  const phone = await load('/inbox?state=panel', [390, 844], 100)
  const back = await until(
    () => phone.querySelector('.aui-side-panel[aria-modal="true"] button'),
    'full-screen panel'
  )
  press(back, 'k', { metaKey: true })
  await pause()
  if (phone.querySelector('.aui-frame-search__input') || phone.activeElement !== back)
    throw new Error('Command K interrupted a modal panel')

  const page = await load('/inbox?modal=1', wide, 100)
  const input = await until(() => page.querySelector('.ex-local-modal input'), 'package dialog')
  input.focus()
  press(input, 'k', { metaKey: true })
  await pause()
  const overlap = page.querySelector('dialog[open]') || page.activeElement !== input

  const app = await load('/inbox?search=dialog', wide, 100)
  const origin = app.querySelector('.ex-origin')
  origin.focus()
  press(origin, 'k', { ctrlKey: true })
  const field = await until(() => app.querySelector('.ex-local-modal input'), 'app search dialog')
  field.focus()
  press(field, 'k', { ctrlKey: true })
  await pause()
  const count = app.querySelector('.ex-local-modal').dataset.opens
  press(field, 'Escape')
  await until(() => !app.querySelector('.ex-local-modal'), 'app search close')
  await pause()
  if (overlap || count !== '1' || app.activeElement !== origin)
    throw new Error(
      'Search over modal: ' +
        Boolean(overlap) +
        ', app search opened ' +
        count +
        ' times, focus returned: ' +
        (app.activeElement === origin)
    )
}

export async function inlineSearch(load) {
  const page = await load('/inbox?open=search&search=inline', wide, 100)
  const view = page.defaultView
  const counter = page.querySelector('.ex-search-count')
  const field = await until(() => page.querySelector('dialog[open] input'), 'search field')
  const selected = () => page.querySelector('[role="option"][aria-selected=true]')
  async function calls(expected) {
    await until(() => Number(counter.dataset.calls) >= expected, 'search call ' + expected)
    await pause()
    if (Number(counter.dataset.calls) !== expected)
      throw new Error('Expected ' + expected + ' searches, saw ' + counter.dataset.calls)
  }
  function type(value) {
    Object.getOwnPropertyDescriptor(view.HTMLInputElement.prototype, 'value').set.call(field, value)
    field.dispatchEvent(new view.Event('input', { bubbles: true }))
  }
  await calls(1)
  await until(() => selected()?.textContent.includes('Clara'), 'first result')
  press(field, 'Enter', { isComposing: false, keyCode: 229 })
  await pause()
  if (!field.isConnected || !selected()?.textContent.includes('Clara'))
    throw new Error('Search chose a result while confirming text')
  press(field, 'ArrowDown')
  await until(() => selected()?.textContent.includes('Jon'), 'second result')
  view.dispatchEvent(new view.Event('ex:refresh'))
  await until(() => counter.dataset.revision === '1', 'a parent render')
  await calls(1)
  if (!selected()?.textContent.includes('Jon'))
    throw new Error('Parent render reset the selected result')
  type('bowl')
  await calls(2)
  page.querySelector('[data-scope=everywhere]').click()
  await calls(3)
  type('retry')
  await calls(4)
  const retry = await until(() => page.querySelector('.aui-frame-search__retry'), 'retry button')
  retry.click()
  await calls(5)
  await until(() => selected()?.textContent.includes('Clara'), 'results after retry')
}

export async function landmarks(load) {
  const page = await load('/inbox', wide, 100)
  const main = page.querySelector('main')
  const skip = page.querySelector('.aui-frame__skip')
  const region = main.closest('[role="region"],section[aria-label],section[aria-labelledby]')
  if (
    page.querySelectorAll('main').length !== 1 ||
    region ||
    !main.querySelector('h1') ||
    !main.querySelector('.aui-frame__actions .aui-frame-button--primary') ||
    skip.hash !== '#' + main.id
  )
    throw new Error(
      'The skip target must be one main with the title and action, outside any named region'
    )
}

/* A menu with only links covers a phone and a zoomed page, so its title and Close stay there. */
export async function bareMenu(load) {
  for (const size of [
    [390, 844],
    [720, 450],
  ]) {
    const page = await load('/inbox?open=org&orgs=one&switch=none', size, 100)
    const close = await until(
      () => page.querySelector('[data-picker="org"] [data-close]'),
      'Close in the organization menu'
    )
    const title = page.querySelector('.aui-frame-picker__title').getBoundingClientRect()
    const style = page.defaultView.getComputedStyle(close)
    const { width, height } = close.getBoundingClientRect()
    if (title.width < 40 || title.height < 12 || style.opacity !== '1' || width < 24 || height < 24)
      throw new Error('The organization menu hides its title or Close at ' + size[0])
    close.click()
    await until(() => !page.querySelector('[data-picker="org"]'), 'closed organization menu')
  }
}
