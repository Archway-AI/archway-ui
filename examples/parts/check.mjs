/* global document, location */
// A disposable, same-origin frame exercises the built components and real browser focus.
const log = document.querySelector('pre')
let stage
let doc
let checks = 0
const find = (selector) => doc.querySelector(selector)
const all = (selector) => Array.from(doc.querySelectorAll(selector))
const button = (text) => all('button').find((item) => item.textContent.trim() === text)
const tick = () =>
  new Promise((resolve) =>
    document.defaultView.requestAnimationFrame(() =>
      document.defaultView.requestAnimationFrame(resolve)
    )
  )
function expect(value, label) {
  if (!value) throw new Error(stage.src + ' ' + label)
  checks++
}
async function wait(condition, label) {
  const until = Date.now() + 3000
  while (!condition() && Date.now() < until) await tick()
  expect(condition(), label)
}
async function click(target) {
  const node = typeof target === 'string' ? button(target) : target
  if (!node) throw new Error('Missing ' + target)
  node.focus()
  node.click()
  await tick()
}
async function load(path, width = 1440, zoom = 100, mode = 'light') {
  stage?.remove()
  stage = document.createElement('iframe')
  stage.width = width
  stage.height = 844
  stage.src = path + (path.includes('?') ? '&' : '?') + 'mode=' + mode
  const loaded = new Promise((resolve) => (stage.onload = resolve))
  document.body.append(stage)
  await loaded
  doc = stage.contentDocument
  doc.documentElement.style.fontSize = zoom + '%'
  await doc.fonts.ready
  await tick()
  expect(find('main h1'), 'Page heading')
}
function press(key) {
  const event = new stage.contentWindow.KeyboardEvent('keydown', {
    key,
    bubbles: true,
    cancelable: true,
  })
  doc.activeElement.dispatchEvent(event)
}
async function orders() {
  await load('/orders')
  const rows = () => all('[data-row-id]')
  expect(
    rows().length === 10 && rows()[0].getBoundingClientRect().height === 52,
    'Ten single-line rows'
  )
  await click(find('[aria-label="Select order 20461"]'))
  const selection = () => find('[data-slot="table-selection"]')
  expect(selection()?.textContent.startsWith('1 selected'), 'Selection actions')
  await click('Order')
  expect(rows()[0].dataset.rowId === '20402' && find('th[aria-sort="ascending"]'), 'Ascending')
  await click('Order')
  expect(rows()[0].dataset.rowId === '20461' && find('th[aria-sort="descending"]'), 'Descending')
  await click('Show more')
  expect(
    rows().length === 20 && selection()?.textContent.startsWith('1 selected'),
    'Appending preserves selection'
  )
  await click('To pack')
  expect(
    !selection() &&
      find('[aria-label="Select order 20461"]').getAttribute('aria-checked') === 'false',
    'Changing page clears surviving IDs'
  )
  await click(find('[aria-label="Select all rows"]'))
  expect(selection()?.textContent.startsWith('3 selected'), 'All on this page')
  await click('Clear selection')
  expect(
    doc.activeElement === find('[aria-label="Select all rows"]'),
    'Return from selection actions'
  )
  await load('/orders?state=simple', 390)
  const first = () => find('[data-row-id="20461"] [data-slot="checkbox"]')
  await click(first())
  await click('Next')
  expect(
    !first() && find('[role="status"]').textContent === '1 selected',
    'Controlled IDs survive pagination'
  )
  const selectPage = find('[aria-label="Select all rows"]')
  await click(selectPage)
  expect(find('[role="status"]').textContent === '6 selected', 'Header adds this page only')
  await click(selectPage)
  await click('Previous')
  expect(
    first().getAttribute('aria-checked') === 'true' &&
      find('[role="status"]').textContent === '1 selected',
    'Removing a page leaves the other page selected'
  )
  await load('/orders?state=failed', 390)
  await click('Try again')
  expect(rows().length === 10, 'Retry')
}
async function routeControls(host) {
  await load(host ? '/host' : '/route')
  const heading = () => find('main h1').textContent
  const width = find('main').offsetWidth
  const trigger = find('.aui-frame__search')
  await click(trigger)
  expect(!find('[role="tablist"]') && find('[role="combobox"]'), 'App-only search')
  await click(find('[aria-label="Close search"]'))
  expect(doc.activeElement === trigger, 'Return to the search trigger')
  await click('Details')
  expect(heading() === (host ? 'Orders' : 'Order 12'), 'Host or route heading')
  if (!host) {
    expect(
      find('.aui-frame__back').textContent === 'Orders' && !find('.aui-frame-button--primary'),
      'Replace parent and actions'
    )
  }
  const filter = button('Filter')
  await click(filter)
  expect(find('.aui-side-panel').matches('[aria-modal="true"]') === host, 'Filter modality')
  if (!host) {
    expect(find('main').offsetWidth < width, 'Nested panel resizes its frame')
    const style = stage.contentWindow.getComputedStyle(button('Return'))
    expect(
      style.borderColor !== 'rgba(0, 0, 0, 0)' && style.backgroundColor !== style.borderColor,
      'Outline the page action'
    )
  }
  await click('Done')
  expect(
    doc.activeElement === filter && find('main').offsetWidth === width,
    'Return to the filter and restore width'
  )
  await click(find('[aria-label="Remove Archived"]'))
  expect(!find('[aria-label="Applied filters"]'), 'Remove a filter')
  await click('Next')
  expect(
    button('Next').disabled &&
      find('nav[aria-label="Pagination"]').textContent.includes('11–12 of 12'),
    'Last server page'
  )
  await click('Previous')
  expect(button('Previous').disabled, 'First server page')
  await click(find('summary'))
  expect(find('details').open, 'Open details')
  await click('Return')
  expect(
    heading() === 'Orders' && !find('.aui-frame__back') && !button('Return'),
    'Restore original heading and parent'
  )
  if (!host)
    expect(find('.aui-frame-button--primary')?.textContent === 'Create', 'Restore original action')
}

async function panel(width) {
  await load('/receipts', width)
  const trigger = (id) => find('[data-row-id="' + id + '"] [data-slot="table-open"]')
  const close = () => find('.aui-side-panel button')
  const phone = width < 768
  await click(trigger(1284))
  expect(
    doc.activeElement === close() &&
      find('.aui-side-panel').matches('[aria-modal="true"]') === phone,
    'Focus inside and correct modality'
  )
  if (phone) {
    expect(
      close().innerText === 'Back' && find('.aui-side-panel').offsetWidth === width,
      'Full screen'
    )
    await click(close())
  } else {
    expect(
      find('main').getBoundingClientRect().right <=
        find('.aui-side-panel').getBoundingClientRect().left,
      'List stays beside details'
    )
    expect(find('[data-row-id]').getBoundingClientRect().height === 60, 'Two-line rows')
    await click(trigger(1283))
    expect(
      find('.aui-side-panel h2').textContent === 'Receipt 1283' && doc.activeElement === close(),
      'Choose another record'
    )
    press('Escape')
    await tick()
  }
  expect(
    !find('.aui-side-panel') && doc.activeElement === trigger(phone ? 1284 : 1283),
    'Focus returns to the invoking record'
  )
}
async function changes() {
  await load('/changes')
  await click('Discard')
  expect(
    !find('#holiday').value && button('Review changes').disabled,
    'Discard restores saved text'
  )
  const text = find('#holiday')
  text.focus()
  const setter = Object.getOwnPropertyDescriptor(
    stage.contentWindow.HTMLTextAreaElement.prototype,
    'value'
  ).set
  setter.call(text, 'Monday')
  text.dispatchEvent(new stage.contentWindow.Event('input', { bubbles: true }))
  await tick()
  const unload = () =>
    stage.contentWindow.dispatchEvent(
      new stage.contentWindow.Event('beforeunload', { cancelable: true })
    )
  expect(!unload(), 'Dirty text guards unload')
  await click(find('a[href="/inbox"]'))
  expect(button('Stay') && button('Leave'), 'Dirty text guards navigation')
  await click('Stay')
  await click('Review changes')
  expect(
    find('table[aria-label="Changes"] tbody').textContent.includes('Monday'),
    'Edited value in review'
  )
  await click('Cancel')
  expect(text.value === 'Monday' && !button('Review changes').disabled, 'Cancel retains edits')
  await click('Review changes')
  await click('Apply changes')
  await wait(() => !find('[role="dialog"]'), 'Save closes review')
  expect(
    unload() && text.value === 'Monday' && button('Discard').disabled,
    'Saved text becomes baseline'
  )
  await load('/changes?fail=1')
  await click('Review changes')
  await click('Apply changes')
  await wait(() => find('[role="dialog"] [role="alert"]'), 'Save failure keeps review open')
  await click('Cancel')
  await click(find('a[href="/inbox"]'))
  button('Leave').click()
  await wait(() => stage.contentWindow.location.pathname === '/inbox', 'Leave after confirming')
}
async function values() {
  for (const [route, count] of [
    ['/bars', 12],
    ['/line', 24],
    ['/share', 5],
  ]) {
    await load(route, 390)
    const rows = all('[data-slot="chart"] tbody tr')
    const points = all('[data-slot="chart-point"]')
    expect(
      find('caption').textContent && rows.length === count && points.length === count,
      'Every point has a row'
    )
    expect(
      rows.every(
        (row, i) =>
          points[i].getAttribute('aria-label') ===
          Array.from(row.cells, (cell) => cell.textContent).join(', ')
      ),
      'Table values match'
    )
    points[0].focus()
    await wait(() => find('[role="tooltip"]'), 'Focus shows the value')
    press('ArrowRight')
    await wait(
      () =>
        doc.activeElement === points[1] &&
        find('[role="tooltip"]')?.textContent === points[1].getAttribute('aria-label'),
      'Arrow shows next value'
    )
    press('End')
    expect(doc.activeElement === points.at(-1), 'Last point')
  }
  await load('/code')
  await click('Show key')
  await wait(() => button('Copy key'), 'Key ready')
  await click('Done')
  await click('Key hidden')
  expect(
    !find('[role="dialog"]') && !doc.body.textContent.includes('example_8F3d6a9c42b7'),
    'Dismissed key stays hidden'
  )
}
async function layout() {
  const issues = []
  const routes = [
    '/orders',
    '/orders?state=simple',
    '/orders?state=selected',
    '/orders?state=empty',
    '/orders?state=failed',
    '/orders?state=nothing',
    '/orders?state=loading',
    '/controls',
    '/states',
    '/receipts?open=1',
    '/tabs',
    '/facts',
    '/settings',
    '/fields',
    '/radio',
    '/changes?review=1',
    '/steps',
    '/history',
    '/code?open=1',
    '/bars',
    '/line',
    '/share',
    '/sign-in',
    '/question',
  ]
  for (const [width, zoom, mode] of [
    [320, 100, 'light'],
    [320, 200, 'light'],
    [390, 200, 'dark'],
    [390, 100, 'dark'],
    [768, 100, 'light'],
    [1088, 100, 'dark'],
    [1440, 100, 'light'],
    [1440, 200, 'dark'],
  ]) {
    log.textContent = 'Checking ' + width + ' px, ' + zoom + '%, ' + mode
    for (const path of routes) {
      await load(path, width, zoom, mode)
      const boxes = all(
        'html, main, dialog[open], [role="dialog"],[data-slot="data-table"],[data-slot="card"],[data-slot="button"],[data-slot="select-trigger"],.aui-side-panel__body,.aui-chart'
      )
      const clipped = boxes.filter((node) => node.scrollWidth > node.clientWidth + 1)
      if (clipped.length)
        issues.push([
          path,
          width,
          zoom,
          ...clipped.map(
            (node) =>
              (node.dataset.slot || node.tagName) + ' +' + (node.scrollWidth - node.clientWidth)
          ),
        ])
      else checks++
    }
  }
  expect(!issues.length, 'Overflow ' + JSON.stringify(issues))
}
try {
  if (!location.search.includes('layout')) {
    await routeControls(false)
    await routeControls(true)
    await orders()
    await panel(1440)
    await panel(390)
    await changes()
    await values()
  }
  if (!location.search.includes('behavior')) await layout()
  stage.remove()
  log.textContent = 'Passed ' + checks + ' checks'
  document.title = 'Passed'
} catch (error) {
  log.textContent = 'Failed after ' + checks + ' checks. ' + error.message + '\n' + error.stack
  document.title = 'Failed'
}
