/* global window, document */
import assert from 'node:assert/strict'

export async function accountSwap(page, width, input) {
  await page.setViewportSize({ width, height: 844 })
  await page.goto('/inbox?console=late&hold=1&swap=1')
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
  await menu.getByRole('menuitem', { name: 'Billing' }).waitFor()
  assert.equal(await menu.getByRole('menuitem', { name: 'Help' }).count(), 0)
  await page.keyboard.press('Escape')
}
