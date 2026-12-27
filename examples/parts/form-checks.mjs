/* global document, requestAnimationFrame */
import assert from 'node:assert/strict'

const button = (page, name) => page.getByRole('button', { name, exact: true })

async function showKey(page, path = '/code') {
  await page.goto(path)
  await button(page, 'Show key').click()
}

export async function formChecks(check) {
  await guardChecks(check)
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
    await page.setViewportSize({ width: 390, height: 844 })
    const key = await page.getByRole('dialog').locator('.aui-code').boundingBox()
    const alert = await page.getByRole('alert').boundingBox()
    const copy = await button(page, 'Copy key').boundingBox()
    const done = await button(page, 'Done').boundingBox()
    assert.ok(alert.y >= key.y + key.height, 'The message stands below the key')
    assert.ok(copy.y >= alert.y + alert.height, 'The buttons stand below the message')
    assert.equal(copy.y, done.y, 'The buttons stay side by side')
    await page.keyboard.press('Escape')
    await button(page, 'Keep open').click()
    await button(page, 'Copy key').waitFor()
    assert.equal(await page.getByRole('alert').count(), 0, 'The message is announced only once')
    await button(page, 'Copy key').click()
    await button(page, 'Copied').waitFor()
    assert.equal(await page.getByRole('alert').count(), 0)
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

async function guardChecks(check) {
  for (const action of ['Link', 'Tab', 'Back']) {
    await check(action + ' asks once for all unsaved drafts', async (page) => {
      await page.goto('/guard-cases?multi')
      if (action === 'Back')
        await page.evaluate(() => globalThis.history.pushState(null, '', '?multi&more'))
      const first = page.getByLabel('Draft')
      const second = page.getByLabel('Details')
      const tab = page.getByRole('tab', { name: 'History' })
      const before = page.url()
      const ask = async () => {
        if (action === 'Link') await page.getByRole('link', { name: 'All records' }).click()
        if (action === 'Tab') await tab.press('Enter')
        if (action === 'Back') await page.evaluate(() => globalThis.history.back())
        await button(page, 'Leave').waitFor()
        assert.equal(await page.getByRole('dialog').count(), 1)
      }
      await first.fill('One')
      await second.fill('Two')
      await ask()
      await button(page, 'Stay here').click()
      assert.equal(page.url(), before)
      assert.equal(await tab.getAttribute('aria-selected'), 'false')
      assert.equal(await first.inputValue(), 'One')
      assert.equal(await second.inputValue(), 'Two')

      await ask()
      await button(page, 'Leave').click()
      assert.equal(await first.inputValue(), '')
      assert.equal(await second.inputValue(), '')
      if (action === 'Link') await page.waitForURL('**/records?view=list#latest')
      if (action === 'Tab') assert.equal(await tab.getAttribute('aria-selected'), 'true')
      if (action === 'Back') await page.waitForURL('**/guard-cases?multi')
      assert.equal(await page.getByRole('dialog').count(), 0)
    })
  }

  await check('A clean guard still checks changes in another form', async (page) => {
    await page.goto('/guard-cases?multi')
    await page.getByLabel('Details').fill('Two')
    const tab = page.getByRole('tab', { name: 'History' })
    await tab.press('Enter')
    assert.equal(await page.locator('[role="tab"][aria-selected="true"]').textContent(), 'Note')
    await button(page, 'Leave').click()
    assert.equal(await page.getByLabel('Details').inputValue(), '')
    assert.equal(await tab.getAttribute('aria-selected'), 'true')
  })

  await check('Leave returns focus to a surviving tab', async (page) => {
    await page.goto('/guard-cases')
    await page.getByLabel('Draft').fill('One')
    const tab = page.getByRole('tab', { name: 'History' })
    await tab.press('Enter')
    await button(page, 'Leave').press('Enter')
    assert.equal(await tab.getAttribute('aria-selected'), 'true')
    await page.waitForFunction(() => document.activeElement?.textContent === 'History')
  })

  await check('Back and Forward across a section leave the draft alone', async (page) => {
    await page.goto('/guard-cases')
    const draft = page.getByLabel('Draft')
    await draft.fill('Kept')
    await page.getByRole('link', { name: 'Jump to details' }).click()
    await page.waitForURL('**/guard-cases#section')
    await page.evaluate(() => globalThis.history.back())
    await page.waitForURL('**/guard-cases')
    await page.evaluate(() => globalThis.history.forward())
    await page.waitForURL('**/guard-cases#section')
    assert.equal(await page.getByRole('dialog').count(), 0)
    assert.equal(await draft.inputValue(), 'Kept')
    await draft.clear()
  })

  await check(
    'A second listener can cancel a resumed traversal without an unhandled rejection',
    async (page) => {
      await page.goto('/guard-cases')
      await page.evaluate(() => globalThis.history.pushState(null, '', '?second'))
      await page.getByLabel('Draft').fill('One')
      await page.evaluate(() => globalThis.history.back())
      await button(page, 'Leave').waitFor()
      await page.evaluate(() => {
        globalThis.addEventListener('unhandledrejection', (event) => {
          event.preventDefault()
          document.body.dataset.rejection = String(event.reason)
        })
        globalThis.navigation.addEventListener(
          'navigate',
          (event) => {
            event.preventDefault()
            document.body.dataset.cancelled = 'yes'
          },
          { once: true }
        )
      })
      await button(page, 'Leave').click()
      await page.waitForFunction(() => document.body.dataset.cancelled === 'yes')
      await page.evaluate(
        () => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)))
      )
      assert.equal(await page.locator('body').getAttribute('data-rejection'), null)
      assert.ok(page.url().endsWith('?second'))
    }
  )
}
