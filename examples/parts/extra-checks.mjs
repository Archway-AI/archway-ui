/* global document */
import assert from 'node:assert/strict'

const button = (page, name) => page.getByRole('button', { name, exact: true })

export async function extraChecks(check) {
  await check(
    'One status announces the toast and Undo stays available on hover and focus',
    async (host) => {
      const page = await host
        .context()
        .browser()
        .newPage({ baseURL: (await host.goto('/extra-cases')).url() })
      page.setDefaultTimeout(5000)
      await page.setViewportSize({ width: 390, height: 844 })
      await page.clock.install()
      try {
        await page.goto('/extra-cases')
        await button(page, 'Archive').click()
        const undo = button(page, 'Undo')
        await undo.hover()
        const toast = page.getByRole('status').filter({ hasText: 'Order archived' })
        assert.equal(await toast.count(), 1)
        assert.equal(await toast.locator('[aria-live], [role=alert]').count(), 0)
        const box = await toast.boundingBox()
        assert.ok(box.y + box.height < (await button(page, 'Archived').boundingBox()).y)
        await page.clock.fastForward(5000)
        await undo.focus()
        await page.mouse.move(1, 1)
        await page.clock.fastForward(5000)
        await page.keyboard.press('Enter')
        await button(page, 'Archive').click()
        await undo.waitFor()
        await page.clock.fastForward(5000)
        await undo.waitFor({ state: 'detached' })
      } finally {
        await page.close()
      }
    }
  )

  await check('Hidden fields are revealed on native and supplied errors', async (page) => {
    await page.goto('/extra-cases')
    const street = page.getByLabel('Street')
    assert.ok(await street.isHidden())
    await button(page, 'Save address').press('Enter')
    await street.waitFor()
    await street.fill('West')
    await page.getByText('Delivery address').click()
    await street.waitFor({ state: 'hidden' })
    await button(page, 'Check street').click()
    await street.waitFor()
    assert.equal(await street.getAttribute('aria-invalid'), 'true')
  })

  await check('Preview keeps true widths and media queries when it scales', async (page) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await page.goto('/extra-cases')
    const frame = page.getByTitle('Shop preview')
    const items = page.frameLocator('iframe').locator('article')
    await items.first().waitFor()
    const width = () => items.first().evaluate((node) => node.ownerDocument.defaultView.innerWidth)
    assert.equal(await frame.getAttribute('sandbox'), '')
    assert.equal(await width(), 1440)
    assert.equal((await items.nth(1).boundingBox()).y, (await items.first().boundingBox()).y)
    assert.ok((await frame.boundingBox()).width <= 358)
    await button(page, 'Phone').press('Enter')
    assert.equal(await width(), 390)
    assert.ok((await items.nth(1).boundingBox()).y > (await items.first().boundingBox()).y)
    await page.setViewportSize({ width: 1440, height: 900 })
    await page.waitForFunction(
      () => document.querySelector('iframe').getBoundingClientRect().width === 390
    )
    await button(page, 'Desktop').click()
    assert.equal(await width(), 1440)
  })

  await check(
    'Range marks its interval, estimate and zero and names all three values',
    async (page) => {
      await page.goto('/extra-cases')
      const plot = page.getByRole('img', { name: 'Low -2%, middle 1%, high 4%. Zero at center.' })
      const axis = await plot.locator('.aui-range__axis').boundingBox()
      const line = await plot.locator('.aui-range__line').boundingBox()
      const marker = await plot.locator('.aui-range__point').boundingBox()
      assert.equal(line.x, axis.x + axis.width * 0.25)
      assert.equal(line.width, axis.width * 0.75)
      assert.equal(marker.x + marker.width / 2, axis.x + axis.width * 0.625)
      const zero = page.getByRole('img', { name: /Low 0, middle 0, high 0/ })
      assert.equal((await zero.locator('.aui-range__line').boundingBox()).width, 0)
      const middle = await zero.locator('.aui-range__point').boundingBox()
      const tick = await zero.locator('.aui-range__zero').boundingBox()
      assert.equal(middle.x + middle.width / 2, tick.x + tick.width / 2)
    }
  )

  await check('Moves keep focus, name the new position and work by drag', async (page) => {
    await page.goto('/extra-cases')
    const up = button(page, 'Move Products up')
    await up.press('Enter')
    const list = page.getByRole('list', { name: 'Menu' })
    const rows = list.getByRole('listitem')
    assert.equal(await rows.first().getAttribute('aria-label'), 'Products')
    assert.equal(await up.getAttribute('aria-disabled'), 'true')
    assert.ok(await up.evaluate((node) => node === document.activeElement))
    await page
      .getByRole('status')
      .filter({ hasText: 'Products moved to position 1 of 3.' })
      .waitFor()
    await page.keyboard.press('Space')
    assert.equal(await rows.first().getAttribute('aria-label'), 'Products')
    const down = button(page, 'Move Products down')
    await down.press('Space')
    assert.ok(await down.evaluate((node) => node === document.activeElement))
    await page.setViewportSize({ width: 390, height: 844 })
    await rows.first().locator('[data-slot=drag-handle]').dragTo(rows.last())
    assert.equal(await rows.last().getAttribute('aria-label'), 'Home')
    assert.ok(await rows.last().evaluate((node) => node === document.activeElement))
    await page.getByRole('status').filter({ hasText: 'Home moved to position 3 of 3.' }).waitFor()
  })

  for (const kind of ['panel', 'dialog']) {
    const open = async (page) => {
      if (kind === 'panel') await page.setViewportSize({ width: 390, height: 844 })
      await page.goto('/extra-cases?modal')
      await button(page, 'Open ' + kind).click()
      await button(page, 'Archive').press('Enter')
    }
    await check('Undo is visible and clickable above a ' + kind, async (page) => {
      await open(page)
      const undo = button(page, 'Undo')
      await undo.waitFor()
      const live = page.getByRole('status').filter({ hasText: 'Order archived' })
      assert.equal(await live.count(), 1)
      assert.equal(await live.getAttribute('aria-live'), 'polite')
      assert.ok(
        await live.evaluate(
          (n) => n.parentNode === document.body && !n.closest('[inert],[aria-hidden=true]')
        )
      )
      assert.equal(await live.locator('[aria-live], [role=status], [role=alert]').count(), 0)
      await undo.click()
      await page.getByText('Restored 1').waitFor()
      assert.ok(await page.getByRole('dialog').isVisible())
      assert.ok(await button(page, 'Archive').evaluate((n) => n.matches(':focus')))
    })
    await check(
      'Keyboard users can undo, return and close the ' + kind + ' with Escape',
      async (page) => {
        await open(page)
        const undo = button(page, 'Undo')
        const reach = async () => {
          for (let i = 0; i < 4; i++) {
            await page.keyboard.press('Tab')
            if (await undo.evaluate((n) => n.matches(':focus'))) return
          }
          assert.fail('Tab never reached Undo')
        }
        await reach()
        await page.keyboard.press('Shift+Tab')
        assert.ok(
          await page.getByRole('dialog').evaluate((n) => n.contains(document.activeElement))
        )
        await reach()
        await page.keyboard.press('Enter')
        assert.ok(await button(page, 'Archive').evaluate((n) => n.matches(':focus')))
        await page.keyboard.press('Enter')
        await reach()
        await page.keyboard.press('Escape')
        await page.getByRole('dialog').waitFor({ state: 'detached' })
        assert.ok(await undo.isVisible())
        await page.waitForFunction(() => document.activeElement?.textContent?.startsWith('Open '))
        assert.ok(await button(page, 'Open ' + kind).evaluate((n) => n.matches(':focus')))
      }
    )
  }
  await check('Undo runs only once for two synchronous activations', async (page) => {
    await page.goto('/extra-cases')
    await button(page, 'Archive').click()
    await button(page, 'Undo').evaluate((n) => {
      n.click()
      n.click()
    })
    assert.equal(await page.getByText(/^Restored/).innerText(), 'Restored 1')
  })
  await check('Undo restores keyboard focus outside a modal', async (page) => {
    await page.goto('/extra-cases')
    await button(page, 'Archive').press('Enter')
    await button(page, 'Undo').press('Enter')
    assert.ok(await button(page, 'Archive').evaluate((n) => n.matches(':focus')))
  })
  await check('A replacement toast stays paused under a stationary pointer', async (host) => {
    const page = await host
      .context()
      .browser()
      .newPage({ baseURL: (await host.goto('/extra-cases')).url() })
    try {
      await page.clock.install()
      await page.goto('/extra-cases')
      await button(page, 'Archive').click()
      const undo = button(page, 'Undo')
      await undo.hover()
      await button(page, 'Archived').evaluate((n) => n.click())
      await page.clock.fastForward(5000)
      assert.ok(await undo.isVisible())
      await page.mouse.move(0, 0)
      await page.clock.fastForward(5000)
      await undo.waitFor({ state: 'detached', timeout: 3000 })
    } finally {
      await page.close()
    }
  })
  for (const key of ['pointer', 'keyboard'])
    await check('A message that replaces a focused Undo closes, ' + key, async (host) => {
      const page = await host
        .context()
        .browser()
        .newPage({ baseURL: (await host.goto('/extra-cases')).url() })
      try {
        await page.clock.install()
        await page.goto('/extra-cases?removed-row')
        const archive = button(page, 'Archive row')
        const undo = button(page, 'Undo')
        if (key === 'pointer') {
          await archive.click()
          await undo.click()
          await page.mouse.move(0, 0)
        } else {
          await archive.press('Enter')
          await undo.press('Enter')
        }
        const restored = page.getByRole('status').filter({ hasText: 'Order restored' })
        await restored.waitFor()
        await page.clock.fastForward(5000)
        await page.getByText('Order restored').waitFor({ state: 'detached', timeout: 3000 })
      } finally {
        await page.close()
      }
    })
}
