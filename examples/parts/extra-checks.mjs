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
}
