/* global document, getComputedStyle */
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
export async function uiChecks(check) {
  await check('Buttons wrap between words', async (page) => {
    await open(page)
    assert.equal(await lines(button(page, 'Reload')), 1)
    assert.equal(await lines(button(page, 'Release switch')), 2)
  })
  await check('Phone buttons split short gaps and keep a 44px target elsewhere', async (page) => {
    await page.setViewportSize(phone)
    const hits = async (target, offsets) =>
      target.evaluate((node, offsets) => {
        const rect = node.getBoundingClientRect()
        return offsets.map(
          (offset) =>
            document
              .elementFromPoint(rect.x + rect.width / 2, rect.y + 16 + offset)
              ?.closest('a,button')?.textContent
        )
      }, offsets)
    await open(page)
    const up = button(page, 'Move up')
    const down = button(page, 'Move down')
    assert.equal((await up.boundingBox()).height, 32)
    assert.deepEqual(await hits(up, [-21.5, 17, 19]), ['Move up', 'Move up', 'Move down'])
    assert.deepEqual(await hits(down, [-19, -17, 21.5]), ['Move up', 'Move down', 'Move down'])

    await down.click()
    const undo = button(page, 'Undo move')
    await undo.waitFor()
    assert.deepEqual(await hits(undo, [-19, -17, 21.5]), ['Move up', 'Undo move', 'Undo move'])

    await page.goto('/app-cases?actions')
    await page.evaluate(() => document.fonts.ready)
    const actions = page.locator('.aui-frame__actions')
    const first = actions.getByRole('link', { name: 'Export' })
    const last = button(page, 'Import')
    for (const [target, name] of [
      [first, 'Export'],
      [last, 'Import'],
    ]) {
      assert.equal((await target.boundingBox()).height, 32)
      assert.deepEqual(await hits(target, [-21.5, 21.5]), [name, name])
    }
    await actions.evaluate((node) => {
      node.style.flexDirection = 'column'
    })
    await page.waitForFunction(() => {
      const first = document.querySelector('.aui-frame__actions a')
      const rect = first.getBoundingClientRect()
      return document.elementFromPoint(rect.x + rect.width / 2, rect.bottom + 3) === first
    })
    assert.deepEqual(await hits(first, [19, 21]), ['Export', 'Import'])
    assert.deepEqual(await hits(last, [-21, -19]), ['Export', 'Import'])
  })
  await check('Phone targets leave adjacent controls and table rows available', async (page) => {
    await page.setViewportSize(phone)
    const overlaps = []
    async function checkEdges(name, offsets) {
      const target = button(page, name)
      await target.scrollIntoViewIfNeeded()
      const stolen = await target.evaluate((node, offsets) => {
        const rect = node.getBoundingClientRect()
        return offsets.filter((offset) => {
          const y = (offset < 0 ? rect.top : rect.bottom) + offset
          return node.contains(document.elementFromPoint(rect.left + rect.width / 2, y))
        })
      }, offsets)
      if (stolen.length) overlaps.push([name, stolen])
    }
    await page.goto('/panel-cases')
    await checkEdges('Open order', [-3, 3])
    await checkEdges('Filter', [4])
    await page.goto('/table-cases')
    await checkEdges('Start reload', [-4, 4])
    await page.goto('/extra-cases')
    await checkEdges('Save address', [-3])
    await checkEdges('Check street', [-3])
    await page.goto('/settings')
    await checkEdges('Cancel subscription', [-10])
    await page.goto('/ui-cases?neighbors')
    await checkEdges('Earlier', [3])
    await checkEdges('Later', [-3])
    await checkEdges('Choose day', [-4, 4])
    assert.deepEqual(overlaps, [])
  })
  await check('Small button height and phone hit area', async (page) => {
    await open(page)
    const small = button(page, 'Refresh')
    assert.equal((await small.boundingBox()).height, 28)
    await page.setViewportSize(phone)
    const hit = await small.evaluate((b) => {
      const r = b.getBoundingClientRect()
      return [-21.5, 21.5].every((offset) =>
        b.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2 + offset))
      )
    })
    assert.ok(hit)
  })
  await check('Phone tap boundaries switch off again on desktop', async (page) => {
    await open(page)
    const up = button(page, 'Move up')
    const clip = () => up.evaluate((node) => node.style.getPropertyValue('--aui-hit-clip'))
    assert.equal(await clip(), '')
    await page.setViewportSize(phone)
    const clipped = up.and(page.locator('[style*="--aui-hit-clip"]'))
    await clipped.waitFor()
    await page.setViewportSize({ width: 1440, height: 900 })
    await clipped.waitFor({ state: 'detached' })
    assert.equal(await clip(), '')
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
