/* global document */
import assert from 'node:assert/strict'

const button = (page, name) => page.getByRole('button', { name, exact: true })

async function showKey(page, path = '/code') {
  await page.goto(path)
  await button(page, 'Show key').click()
}

export async function formChecks(check) {
  await check('Retry a failed key load', async (page) => {
    await showKey(page, '/form-cases')
    await page.getByRole('alert').waitFor()
    await button(page, 'Try again').click()
    await button(page, 'Copy key').waitFor()
  })

  await check('Closing a failed load keeps the key available', async (page) => {
    await showKey(page, '/form-cases')
    await page.getByRole('alert').waitFor()
    await page.keyboard.press('Escape')
    await button(page, 'Show key').click()
    await button(page, 'Copy key').waitFor()
  })

  for (const action of ['Escape', 'Outside click', 'Close button']) {
    await check(action + ' asks before hiding an uncopied key', async (page) => {
      await showKey(page)
      await button(page, 'Copy key').waitFor()
      if (action === 'Escape') await page.keyboard.press('Escape')
      if (action === 'Outside click')
        await page.locator('[data-slot="dialog-overlay"]').click({ position: { x: 12, y: 12 } })
      if (action === 'Close button') await button(page, 'Close').click()
      await page.getByRole('heading', { name: 'Close without copying?' }).waitFor()
      await button(page, 'Keep open').click()
      await button(page, 'Copy key').waitFor()
      await page.keyboard.press('Escape')
      await button(page, 'Close without copying').click()
      await button(page, 'Key hidden').waitFor()
      assert.equal(await page.getByRole('dialog').count(), 0)
    })
  }

  await check('Only a successful copy skips confirmation', async (page) => {
    await showKey(page)
    await page.evaluate(() => {
      let failed = false
      Object.defineProperty(navigator, 'clipboard', {
        value: {
          async writeText() {
            if (!failed) {
              failed = true
              throw new Error('Example copy failed')
            }
          },
        },
      })
    })
    await button(page, 'Copy key').click()
    await page.getByRole('alert').waitFor()
    await page.keyboard.press('Escape')
    await button(page, 'Keep open').click()
    await button(page, 'Copy key').click()
    await button(page, 'Copied').waitFor()
    await page.keyboard.press('Escape')
    await button(page, 'Key hidden').waitFor()
  })

  await check('Discard returns focus to the changes group', async (page) => {
    await page.goto('/changes')
    await button(page, 'Discard').press('Enter')
    assert.ok(await button(page, 'Discard').isDisabled())
    const group = page.getByRole('group', { name: 'Changes', exact: true })
    assert.ok(await group.evaluate((element) => element === document.activeElement))
  })

  await check(
    'Links and controlled tabs share the leave dialog without reloading',
    async (page) => {
      await page.goto('/guard-cases')
      const draft = page.getByLabel('Draft')
      await draft.fill('Some edits')
      const tab = page.getByRole('tab', { name: 'History' })
      await page.getByRole('tab', { name: 'Note' }).press('ArrowRight')
      await page.waitForFunction(() => document.activeElement?.textContent === 'History')
      await page.keyboard.press('Enter')
      await page.getByText('Your note will be lost.').waitFor()
      await button(page, 'Stay here').press('Enter')
      assert.equal(await draft.inputValue(), 'Some edits')
      await tab.click()
      await button(page, 'Leave').click()
      assert.equal(await tab.getAttribute('aria-selected'), 'true')
      await draft.fill('Other edits')
      await page.getByRole('link', { name: 'All records' }).click()
      await button(page, 'Leave').click()
      await page.waitForURL('**/records?view=list#latest')
      assert.equal(await tab.getAttribute('aria-selected'), 'true')
      assert.equal(await draft.inputValue(), '')
    }
  )
  await check(
    'Back resumes the same history entry and closing a dirty page is guarded',
    async (page) => {
      await page.goto('/guard-cases')
      await page.evaluate(() => globalThis.history.pushState({ step: 2 }, '', '?second'))
      const draft = page.getByLabel('Draft')
      await draft.fill('Note')
      const unloading = () =>
        page.evaluate(
          () => !globalThis.dispatchEvent(new Event('beforeunload', { cancelable: true }))
        )
      assert.ok(await unloading())
      await page.evaluate(() => globalThis.history.back())
      await button(page, 'Stay here').click()
      assert.ok(page.url().endsWith('?second'))
      assert.equal(await draft.inputValue(), 'Note')
      await page.evaluate(() => globalThis.history.back())
      await button(page, 'Leave').click()
      await page.waitForURL('**/guard-cases')
      assert.equal(await draft.inputValue(), '')
      assert.ok(!(await unloading()))
      await page.evaluate(() => globalThis.history.forward())
      await page.waitForURL('**/guard-cases?second')
      assert.equal(await page.evaluate(() => globalThis.history.state.step), 2)
    }
  )
}
