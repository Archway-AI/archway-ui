/* global document, getComputedStyle */
import assert from 'node:assert/strict'

const phone = { width: 390, height: 844 }
const button = (page, name) => page.getByRole('button', { name, exact: true })

async function open(page, path = '/panel-cases', trigger = 'Open order') {
  await page.goto(path)
  await button(page, trigger).click()
  await page.locator('.aui-side-panel').waitFor()
}

export async function panelChecks(check) {
  await check('Page primary action can stay filled beside a panel', async (page) => {
    for (const keep of [false, true]) {
      await page.goto('/panel-cases' + (keep ? '?keepPrimary' : ''))
      const action = page.locator('.aui-frame-button--primary')
      const color = () => action.evaluate((el) => getComputedStyle(el).backgroundColor)
      const filled = await color()
      for (const trigger of ['Open order', 'Assistant']) {
        await button(page, trigger).click()
        const panel = page.getByRole('dialog')
        await panel.waitFor()
        assert.equal((await color()) === filled, keep, trigger)
        await page.keyboard.press('Escape')
        await panel.waitFor({ state: 'hidden' })
        assert.equal(await color(), filled)
      }
    }
  })
  await check('The panel subtitle describes the record on desktop and phone', async (page) => {
    for (const width of [1440, 390]) {
      await page.setViewportSize({ width, height: 844 })
      await open(page)
      const dialog = page.getByRole('dialog', { name: 'Loading', exact: true })
      const title = dialog.getByRole('heading', { name: 'Loading', exact: true })
      const subtitle = dialog.getByText('Purchased yesterday', { exact: true })
      await title.waitFor()
      assert.ok(await subtitle.isVisible())
      assert.equal(await dialog.getAttribute('aria-describedby'), await subtitle.getAttribute('id'))
      const head = await title.boundingBox()
      const line = await subtitle.boundingBox()
      assert.ok(line.y >= head.y + head.height && line.x === head.x)
      assert.ok(line.x + line.width <= width)
    }
  })
  for (const [name, path, trigger] of [
    ['Phone', '/panel-cases', 'Open order'],
    ['Filter', '/panel-cases', 'Filter'],
    ['Unframed', '/panel-host', 'Open order'],
  ]) {
    await check(name + ' panel accepts a selection by pointer', async (page) => {
      if (path === '/panel-cases') await page.setViewportSize(phone)
      await open(page, path, trigger)
      const field = page.getByRole('combobox', { name: 'Order status' })
      await field.click()
      await page.locator('[role="option"]').filter({ hasText: 'Paid' }).click()
      assert.equal(await field.innerText(), 'Paid')
    })
  }

  await check('Phone panel accepts a selection by keyboard', async (page) => {
    await page.setViewportSize(phone)
    await open(page)
    const field = page.getByRole('combobox', { name: 'Order status' })
    await field.press('Enter')
    await page.locator('[role="option"]:focus').waitFor()
    await page.keyboard.press('ArrowDown')
    await page.locator('[role="option"]:focus').filter({ hasText: 'Paid' }).waitFor()
    await page.keyboard.press('Enter')
    assert.equal(await field.innerText(), 'Paid')
  })

  await check('Tab stays inside the phone panel and Escape returns to its opener', async (page) => {
    await page.setViewportSize(phone)
    await open(page)
    await page.getByRole('link', { name: 'All orders', exact: true }).press('Tab')
    await page.locator('.aui-side-panel button:focus').waitFor()
    await page.keyboard.press('Escape')
    await page.locator('button:focus').filter({ hasText: 'Open order' }).waitFor()
  })

  await check('Filter covers and restores the same record', async (page) => {
    await open(page)
    const first = page.locator('.aui-side-panel').first()
    await page.getByLabel('Note', { exact: true }).fill('Draft')
    await button(page, 'Filter').click()
    await button(page, 'Done').click()
    await button(page, 'Done').waitFor({ state: 'hidden' })
    assert.equal(await first.getByLabel('Note', { exact: true }).inputValue(), 'Draft')
  })

  await check('Unsaved panel changes allow Stay and Leave', async (page) => {
    await page.setViewportSize(phone)
    await open(page)
    await page.getByLabel('Note', { exact: true }).fill('Keep this')
    const link = page.getByRole('link', { name: 'All orders', exact: true })
    await link.click()
    await button(page, 'Stay').click()
    assert.equal(await page.getByLabel('Note', { exact: true }).inputValue(), 'Keep this')
    await link.click()
    await button(page, 'Leave').click()
    await page.waitForURL('**/orders')
  })

  await check('Resolving a panel title keeps list focus', async (page) => {
    await open(page)
    await page.getByRole('heading', { name: 'Loading' }).waitFor()
    const search = page.getByLabel('Find orders')
    await search.fill('Eve')
    await page.getByRole('heading', { name: 'Order 1284' }).waitFor()
    assert.ok(await search.evaluate((node) => node === document.activeElement))
  })

  await check('Cancelling an attachment keeps the panel open', async (page) => {
    await open(page)
    await page.getByLabel('Attachment').dispatchEvent('cancel', { bubbles: true })
    await page.getByLabel('Attachment').waitFor()
  })

  await check('Hidden menu leaves the full bar and room for the panel', async (page) => {
    await page.goto('/panel-cases')
    await page.addStyleTag({
      content:
        '[id="root"] > .aui-frame {grid-template-columns: minmax(0,1fr)} .aui-frame__column {display:none} .aui-frame > :is(.aui-frame__main,.aui-frame__bar) {grid-column:1}',
    })
    await button(page, 'Open order').click()
    const panel = await page.locator('.aui-side-panel').boundingBox()
    const bar = await page.locator('.aui-frame__bar').boundingBox()
    const main = await page.locator('.aui-frame__main').boundingBox()
    assert.equal(bar.width, 1440)
    assert.equal(main.x, 0)
    assert.ok(
      panel.width >= 320 && main.width + panel.width === bar.width && main.width === panel.x
    )
  })

  await check('Resizing keeps focus and the caret in the panel field', async (page) => {
    await open(page)
    const note = page.getByLabel('Note', { exact: true })
    await note.fill('AB')
    await note.press('ArrowLeft')
    await page.setViewportSize(phone)
    await button(page, 'Back').waitFor()
    await page.keyboard.type('x')
    assert.equal(await note.inputValue(), 'AxB')
    await page.setViewportSize({ width: 1440, height: 900 })
    await page.locator('.aui-side-panel[open]').waitFor()
    await page.keyboard.type('y')
    assert.equal(await note.inputValue(), 'AxyB')
  })

  await check('Resizing an open panel preserves local field state', async (page) => {
    await open(page)
    const field = page.getByRole('combobox', { name: 'Order status' })
    await field.click()
    await page.getByRole('option', { name: 'Paid' }).click()
    await page.setViewportSize(phone)
    await button(page, 'Back').waitFor()
    assert.equal(await field.innerText(), 'Paid')
    await page.setViewportSize({ width: 1440, height: 900 })
    await page
      .locator('.aui-side-panel__heading button')
      .getByText('Back')
      .waitFor({ state: 'hidden' })
    assert.equal(await field.innerText(), 'Paid')
  })

  await check('Closing from the app leaves focus in the search field', async (page) => {
    await open(page)
    const field = page.getByLabel('Find orders')
    await field.fill('close')
    await page.locator('.aui-side-panel').waitFor({ state: 'detached' })
    await page.keyboard.press('Space')
    assert.equal(await field.inputValue(), 'close ')
  })

  await check(
    'The phone panel removes the page behind it from focus and the accessibility tree',
    async (page) => {
      await page.setViewportSize(phone)
      await open(page)
      await button(page, 'Back').waitFor()
      assert.equal(await button(page, 'Open order').count(), 0)
      assert.equal(await page.getByRole('link', { name: 'New order' }).count(), 0)
      const search = page.locator('input[aria-label="Find orders"]')
      assert.ok(await search.evaluate((node) => !!node.closest('[inert]')))
      await search.evaluate((node) => node.focus())
      assert.ok(
        await page.getByRole('dialog').evaluate((node) => node.contains(document.activeElement))
      )
      await page.keyboard.press('Escape')
      await button(page, 'Open order').waitFor()
      await search.focus()
      assert.ok(await search.evaluate((node) => node === document.activeElement))
    }
  )
}
