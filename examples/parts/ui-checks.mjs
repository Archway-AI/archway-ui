/* global document, getComputedStyle, Element, location, requestAnimationFrame, window */
import assert from 'node:assert/strict'
const phone = { width: 390, height: 844 }
const button = (page, name) => page.getByRole('button', { name, exact: true })
async function open(page) {
  await page.goto('/ui-cases')
  await button(page, 'Reload').waitFor()
  await page.evaluate(() => document.fonts.ready)
}
async function lines(locator) {
  return locator.evaluate((node) => {
    const range = document.createRange()
    range.selectNodeContents(node)
    return range.getClientRects().length
  })
}
async function checkTarget(target, margin) {
  await target.scrollIntoViewIfNeeded()
  const hits = await target.evaluate((node, margin) => {
    const rect = node.getBoundingClientRect()
    const hit = (y) => node.contains(document.elementFromPoint(rect.left + rect.width / 2, y))
    const top = rect.top - margin
    const bottom = rect.bottom + margin
    return [hit(top - 1), hit(top), hit(bottom - 1), hit(bottom)]
  }, margin)
  assert.deepEqual(hits, [false, true, true, false], await target.innerText())
}
async function checkGap(first, last, margin = 4) {
  const top = await first.boundingBox()
  const bottom = await last.boundingBox()
  assert.equal(bottom.y - top.y - top.height, 2 * margin)
  await checkTarget(first, margin)
  await checkTarget(last, margin)
}
export async function uiChecks(check) {
  await check('Buttons wrap between words', async (page) => {
    await open(page)
    assert.equal(await lines(button(page, 'Reload')), 1)
    assert.equal(await lines(button(page, 'Release switch')), 2)
  })
  await check('Phone buttons add 4px above and below, including after wrapping', async (page) => {
    await page.setViewportSize(phone)
    await page.goto('/ui-cases?neighbors')
    await page.evaluate(() => document.fonts.ready)
    const up = button(page, 'Move up')
    const down = button(page, 'Move down')
    assert.equal((await up.boundingBox()).height, 32)
    await checkGap(up, down)
    await down.click()
    await checkGap(up, button(page, 'Undo move'))
    await checkGap(button(page, 'Earlier'), button(page, 'Later'))
    const compact = button(page, 'Refresh')
    assert.equal((await compact.boundingBox()).height, 28)
    await checkTarget(compact, 4)
  })
  await check('Frame actions keep separate 44px phone targets on wrapped rows', async (page) => {
    await page.setViewportSize(phone)
    await page.goto('/app-cases?actions')
    await page.evaluate(() => document.fonts.ready)
    const actions = page.locator('.aui-frame__actions')
    const first = actions.getByRole('link', { name: 'Export' })
    const last = button(page, 'Import')
    for (const target of [first, last]) {
      assert.equal((await target.boundingBox()).height, 32)
      await checkTarget(target, 6)
    }
    await actions.evaluate((node) => {
      node.style.width = '100px'
    })
    await checkGap(first, last, 6)
  })
  await check('Phone targets leave adjacent controls and table rows available', async (page) => {
    await page.setViewportSize(phone)
    for (const [url, names] of [
      ['/panel-cases', ['Open order', 'Filter']],
      ['/table-cases', ['Start reload']],
      ['/extra-cases', ['Save address', 'Check street']],
      ['/settings', ['Cancel subscription']],
    ]) {
      await page.goto(url)
      for (const name of names) await checkTarget(button(page, name), 4)
    }
    await page.goto('/ui-cases?neighbors')
    const edit = button(page, 'Edit day')
    await checkTarget(button(page, 'Choose day'), 0)
    await checkTarget(edit, 0)
    assert.equal((await edit.boundingBox()).width, 28)
    assert.equal((await button(page, 'Go').boundingBox()).width, 28)
    assert.equal((await button(page, 'OK').boundingBox()).width, 40)
  })
  await check('A field added below a phone button receives taps immediately', async (page) => {
    await page.setViewportSize(phone)
    await page.goto('/ui-cases?neighbors')
    const go = button(page, 'Go')
    await go.click()
    const field = page.getByRole('textbox', { name: 'Destination' })
    const box = await field.boundingBox()
    const target = await go.boundingBox()
    assert.equal(box.y - target.y - target.height, 4)
    await page.mouse.click(target.x + 10, box.y + 1)
    assert.ok(await field.evaluate((node) => node === document.activeElement))
  })
  await check('Phone touch areas switch off again on desktop', async (page) => {
    await open(page)
    const up = button(page, 'Move up')
    await checkTarget(up, 0)
    await page.setViewportSize(phone)
    await checkTarget(up, 4)
    await page.setViewportSize({ width: 1440, height: 900 })
    await checkTarget(up, 0)
  })
  await check('Button rows need no layout reads on mount or resize', async (page) => {
    await page.addInitScript(() => {
      if (location.pathname !== '/button-rows') return
      const measure = Element.prototype.getBoundingClientRect
      window.reads = 0
      Element.prototype.getBoundingClientRect = function () {
        window.reads++
        return measure.call(this)
      }
    })
    for (const rows of [1, 100, 500]) {
      await page.setViewportSize(phone)
      await page.goto('/button-rows?rows=' + rows)
      assert.equal(await page.locator('main button').count(), 2 * rows)
      for (const width of [390, 360]) {
        await page.setViewportSize({ ...phone, width })
        const reads = await page.evaluate(async () => {
          await new Promise((resolve) =>
            requestAnimationFrame(() => requestAnimationFrame(resolve))
          )
          return window.reads
        })
        assert.equal(reads, 0, `Measured button layout in ${rows} rows at ${width}px`)
      }
    }
  })
  await check('An icon without a label still reserves a full phone target', async (page) => {
    await page.setViewportSize(phone)
    await open(page)
    const width = await button(page, 'Edit').evaluate((node) => {
      node.removeAttribute('aria-label')
      return node.getBoundingClientRect().width
    })
    assert.ok(width >= 44, String(width))
  })
  await check('Neighboring icon buttons keep separate phone touch targets', async (page) => {
    await page.setViewportSize(phone)
    await open(page)
    const edit = button(page, 'Edit')
    const remove = button(page, 'Delete')
    const left = await edit.boundingBox()
    const right = await remove.boundingBox()
    const hit = (x) =>
      page.evaluate(
        ([x, y]) => document.elementFromPoint(x, y)?.closest('button')?.getAttribute('aria-label'),
        [x, left.y + left.height / 2]
      )
    assert.equal(await hit(left.x + left.width - 1), 'Edit')
    assert.equal(await hit(right.x + 1), 'Delete')
    for (const [box, name] of [
      [left, 'Edit'],
      [right, 'Delete'],
    ]) {
      assert.equal(box.height, 28)
      for (const offset of [-21.5, 21.5])
        assert.equal(await hit(box.x + box.width / 2 + offset), name)
    }
  })
  await check('Host dialog outlines the primary action until it closes', async (page) => {
    await open(page)
    const action = page.locator('.aui-frame-button--primary')
    const fill = () => action.evaluate((node) => getComputedStyle(node).backgroundColor)
    const original = await fill()
    await button(page, 'Review order').click()
    const dialog = page.getByRole('dialog', { name: 'Order details' })
    await dialog.waitFor()
    assert.notEqual(await fill(), original)
    await page.keyboard.press('Escape')
    await dialog.waitFor({ state: 'hidden' })
    assert.equal(await fill(), original)
  })
  await check('Dialog table preserves short words', async (page) => {
    await page.setViewportSize(phone)
    await open(page)
    await button(page, 'Inspect status').click()
    for (const word of ['Received', 'Processing'])
      assert.equal(await lines(page.getByRole('columnheader', { name: word })), 1)
  })
  await check('Bad measurements leave finite chart bars', async (page) => {
    await open(page)
    const bars = await page
      .locator('.aui-chart__bar')
      .evaluateAll((nodes) => nodes.map((n) => n.offsetHeight))
    assert.deepEqual(bars, [75, 150])
    const missing = page.getByRole('button', { name: '1, No data' })
    assert.ok(await missing.isVisible())
    assert.equal(await missing.locator('.aui-chart__bar').count(), 0)
  })
  await check('Select trigger describes its setting', async (page) => {
    await open(page)
    assert.equal(
      await page.getByRole('combobox', { name: 'Region' }).getAttribute('aria-describedby'),
      'hint'
    )
  })
  await check('Filter chip radius', async (page) => {
    await open(page)
    assert.equal(
      await page
        .locator('[data-slot=filter-chips] button')
        .evaluate((n) => getComputedStyle(n).borderRadius),
      '6px'
    )
  })
  await check('Removing filters keeps keyboard focus', async (page) => {
    await open(page)
    for (const [label, next] of [
      ['North', 'Remove East'],
      ['East', 'Filter'],
    ]) {
      await button(page, 'Remove ' + label).press('Enter')
      await button(page, 'Remove ' + label).waitFor({ state: 'detached' })
      assert.ok(await button(page, next).evaluate((n) => n === document.activeElement))
    }
  })
  await check('Only a dialog or panel outlines the page action', async (page) => {
    await open(page)
    const fill = () =>
      page
        .locator('.aui-frame-button--primary')
        .evaluate((n) => getComputedStyle(n).backgroundColor)
    const original = await fill()
    await button(page, 'Options').click()
    await page.locator('[data-slot=popover-content]').waitFor()
    assert.equal(await fill(), original)
    await page.keyboard.press('Escape')
    await button(page, 'Inspect status').click()
    await page.locator('[data-slot=dialog-content]').waitFor()
    assert.notEqual(await fill(), original)
  })
  await check('Store logo with initials on error', async (page) => {
    await page.route('**/store-logo.svg', (r) =>
      r.fulfill({
        contentType: 'image/svg+xml',
        body: '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16"><circle cx="8" cy="8" r="7"/></svg>',
      })
    )
    await open(page)
    const icons = page.locator('main .aui-store-icon')
    assert.ok(
      await icons
        .first()
        .locator('img')
        .evaluate((img) => img.complete && img.naturalWidth > 0)
    )
    assert.equal(await icons.last().innerText(), 'EB')
    assert.equal(await icons.last().locator('img').count(), 0)
  })
  await check('Card title and rows share their left edge', async (page) => {
    await open(page)
    const offsets = await page.locator('main [data-slot=card-content]').evaluateAll((bodies) =>
      bodies.flatMap((body) => {
        const title = body.parentElement
          .querySelector('[data-slot=card-title]')
          .getBoundingClientRect()
        return Array.from(
          body.children,
          (row) =>
            (row.matches('[data-slot]')
              ? row.firstElementChild
              : row
            ).firstElementChild.getBoundingClientRect().left - title.left
        )
      })
    )
    assert.deepEqual(offsets, [0, 0, 0])
  })
  await check('Divider covers main at both widths', async (page) => {
    await open(page)
    for (const size of [{ width: 1440, height: 900 }, phone]) {
      await page.setViewportSize(size)
      const line = await page.locator('.aui-frame__heading').evaluate((n) => {
        const title = n.getBoundingClientRect(),
          main = n.closest('main').getBoundingClientRect()
        return (
          title.left === main.left &&
          title.right === main.right &&
          getComputedStyle(n).boxShadow.includes('0px -1px')
        )
      })
      assert.ok(line)
    }
  })
  await check('Search field has one frame and forced color focus', async (page) => {
    await open(page)
    await page.keyboard.press('Control+k')
    const field = page.locator('.aui-frame-search__input:focus')
    const edges = () =>
      field.evaluate((n) => {
        const s = getComputedStyle(n)
        return [s.borderWidth, s.outlineStyle, s.outlineWidth]
      })
    assert.deepEqual((await edges()).slice(0, 2), ['0px', 'none'])
    await page.emulateMedia({ forcedColors: 'active' })
    assert.deepEqual(await edges(), ['0px', 'solid', '2px'])
    await page.emulateMedia({ forcedColors: 'none' })
  })
}
