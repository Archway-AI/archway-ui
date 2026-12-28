/* global window, document */
import assert from 'node:assert/strict'

export async function accountSwap(page, width, input, repeated = false) {
  await page.setViewportSize({ width, height: 844 })
  await page.goto('/inbox?console=late&hold=1&swap=1' + (repeated ? '&twins=1' : ''))
  const trigger = page.getByRole('button', { name: /^Account,/ })
  if (input === 'keyboard') await trigger.press('Enter')
  else await trigger.click()
  const menu = page.getByRole('menu', { name: /^Account,/ })
  const help = menu.getByRole('menuitem', { name: 'Help' })
  await help.waitFor()
  await page.evaluate(() => document.fonts.ready)
  if (input === 'keyboard') {
    await page.keyboard.press('End')
    await page.waitForFunction(() => document.activeElement.textContent === 'Sign out')
    await page.keyboard.press('ArrowUp')
    await page.waitForFunction(() => document.activeElement.textContent === 'Help')
  } else await help.hover()
  const box = await help.boundingBox()
  await page.evaluate(() => window.dispatchEvent(new Event('ex:answer')))
  await page.locator('.aui-frame:not([data-console="loading"])').waitFor()
  const labels = await menu.getByRole('menuitem').allTextContents()
  if (input === 'keyboard') await page.keyboard.press('Enter')
  else await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2)
  assert.equal(
    await page.getByRole('status').filter({ hasText: 'Opened' }).innerText(),
    'Opened Help'
  )
  assert.deepEqual(labels, ['Notifications', 'Help', 'Sign out'])
  await trigger.click()
  if (repeated) {
    const renamed = menu.getByRole('menuitem', { name: 'Open', exact: true })
    await renamed.first().waitFor()
    assert.equal(await renamed.count(), 2)
  } else await menu.getByRole('menuitem', { name: 'Billing' }).waitFor()
  assert.equal(await menu.getByRole('menuitem', { name: 'Help' }).count(), 0)
  await page.keyboard.press('Escape')
}

/* Two entries with one name: each row runs the action it opened with, also after an update. */
export async function accountTwins(page, width) {
  await page.setViewportSize({ width, height: 844 })
  for (const updated of [false, true]) {
    for (const [place, name] of ['first', 'second'].entries()) {
      await page.goto('/inbox?console=late&hold=1&twins=1')
      await page.getByRole('button', { name: /^Account,/ }).click()
      const rows = page.getByRole('menuitem', { name: 'Open', exact: true })
      await rows.first().waitFor()
      if (updated) {
        await page.evaluate(() => window.dispatchEvent(new Event('ex:answer')))
        await page.locator('.aui-frame:not([data-console="loading"])').waitFor()
      }
      assert.equal(await rows.count(), 2)
      await rows.nth(place).click()
      assert.equal(
        await page.getByRole('status').filter({ hasText: 'Opened' }).innerText(),
        'Opened ' + name
      )
    }
  }
}
