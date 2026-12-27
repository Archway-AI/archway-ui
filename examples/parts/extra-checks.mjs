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
        const toast = page.getByRole('status')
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
}
