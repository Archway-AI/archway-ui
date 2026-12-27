import assert from 'node:assert/strict'

const phone = { width: 390, height: 844 }

export async function tableChecks(check) {
  await check('Select all is unchecked and disabled while placeholders load', async (page) => {
    await page.goto('/table-cases')
    const box = page.getByRole('checkbox', { name: 'Select all rows' })
    await box.click()
    assert.ok(await box.isChecked())
    await page.getByRole('button', { name: 'Start reload' }).click()
    assert.ok(await box.isDisabled())
    assert.equal(await box.getAttribute('aria-checked'), 'false')
    await page.getByRole('button', { name: 'Finish reload' }).click()
    assert.ok((await box.isEnabled()) && (await box.isChecked()))
  })

  await check('Keyboard focus follows a removed row through the last customer', async (page) => {
    await page.goto('/table-cases?keys')
    const group = page.getByRole('group', { name: 'Customers' })
    const remove = page.getByRole('button', { name: 'Remove first customer' })
    await group.locator('tbody tr').first().focus()
    for (const name of ['Ruth', 'Eve']) {
      await remove.evaluate((button) => button.click())
      assert.equal(await group.locator('tr:focus').getAttribute('data-row-id'), name)
    }
    await remove.evaluate((button) => button.click())
    assert.ok(await group.evaluate((node) => node.matches(':focus')))
    await page.goto('/table-cases?keys')
    await group.locator('tbody tr').first().focus()
    await remove.press('Enter')
    assert.ok(await remove.evaluate((node) => node.matches(':focus')))
  })

  await check('A slow reorder announces the move after the saved order arrives', async (page) => {
    await page.goto('/table-cases?slow')
    const move = page.getByRole('button', { name: 'Move Print down' })
    const status = page.getByRole('status').filter({ hasText: 'Print moved to position 2 of 2.' })
    await move.press('Enter')
    const finish = page.getByRole('button', { name: 'Finish saving' })
    assert.ok(await finish.isEnabled())
    assert.equal(await status.count(), 0)
    await finish.evaluate((button) => button.click())
    await status.waitFor()
    assert.ok(await move.evaluate((node) => node.matches(':focus')))
    await page.getByRole('button', { name: 'Move Print up' }).press('Enter')
    await finish.press('Enter')
    await page.getByRole('status').filter({ hasText: 'Print moved to position 1 of 2.' }).waitFor()
    assert.ok(await finish.evaluate((node) => node.matches(':focus')))
  })

  await check('Phone edits keep the server sort and restore focus', async (page) => {
    await page.setViewportSize(phone)
    await page.goto('/table-cases')
    const table = page.getByRole('table', { name: 'Notes' })
    assert.equal(
      await table.getByRole('columnheader', { name: 'Date' }).getAttribute('aria-sort'),
      'descending'
    )
    const edit = table.getByRole('button', { name: /^Edit Note/ })
    await edit.press('Enter')
    const field = table.getByRole('textbox')
    await field.fill('')
    await field.press('Enter')
    await table.getByRole('alert').waitFor()
    await field.fill('Final')
    await table.getByText('Save').press('Enter')
    assert.equal(await edit.innerText(), 'Final')
    assert.ok(await edit.evaluate((node) => node.matches(':focus')))
    await edit.press('Enter')
    await table.getByText('Cancel').press('Enter')
    assert.ok(await edit.evaluate((node) => node.matches(':focus')))
  })
  await check('Narrow table headings match the exposed cells', async (page) => {
    await page.setViewportSize(phone)
    await page.goto('/orders')
    const table = page.getByRole('table', { name: 'Orders' })
    const header = await table.locator('thead').ariaSnapshot()
    const row = await table.locator('tbody tr').first().ariaSnapshot()
    const headings = [...header.matchAll(/- columnheader "([^"]+)"/g)].map(([, name]) => name)
    assert.equal(headings.length, (row.match(/- cell\b/g) ?? []).length, header + '\n' + row)
    assert.deepEqual(headings, ['Select all rows', 'Order', 'Customer', 'Next step', 'Total'])
    assert.match(row, /cell "Mara Lindqvist"/)
  })

  await check(
    'Row focus is visible after keyboard navigation but not a cell click',
    async (page) => {
      await page.goto('/table-cases')
      const ring = (name) =>
        page
          .locator('[data-row-id="' + name + '"]')
          .evaluate((node) => node.ownerDocument.defaultView.getComputedStyle(node).outlineStyle)
      await page.getByRole('cell', { name: 'Maya', exact: true }).click()
      await page.keyboard.press('a')
      assert.equal(await ring('Maya'), 'none')
      await page.getByRole('button', { name: 'Show more' }).press('Enter')
      assert.equal(await ring('Eve'), 'solid')
      await page.getByRole('cell', { name: 'Eve', exact: true }).click()
      await page.keyboard.press('a')
      assert.equal(await ring('Eve'), 'none')
    }
  )

  await check('Focus follows the last Show more to the new row', async (page) => {
    await page.goto('/table-cases')
    await page.getByRole('button', { name: 'Show more' }).press('Enter')
    const added = page.locator('[data-row-id="Eve"]')
    await added.waitFor()
    assert.ok(await added.evaluate((row) => row.contains(row.ownerDocument.activeElement)))
  })

  await check('Try again returns focus to the table', async (page) => {
    await page.goto('/orders?state=failed')
    await page.getByRole('button', { name: 'Try again' }).press('Enter')
    const table = page.getByRole('table', { name: 'Orders' })
    await table.waitFor()
    assert.ok(await table.evaluate((node) => node.contains(node.ownerDocument.activeElement)))
  })

  await check('Reloading a page keeps its local selection', async (page) => {
    await page.goto('/table-cases')
    const choice = page.getByRole('checkbox', { name: 'Select Maya' })
    await choice.click()
    await page.getByRole('button', { name: 'Start reload' }).click()
    await page.getByRole('button', { name: 'Finish reload' }).click()
    assert.ok(await choice.isChecked())
  })

  await check('Local partial sorting names its scope in the table head', async (page) => {
    await page.goto('/orders')
    const note = page.getByText('Sorts the loaded rows', { exact: true })
    assert.ok(await note.isVisible())
    await page.getByRole('button', { name: 'To pack', exact: true }).click()
    assert.equal(await note.count(), 0)
  })

  await check('The app can sort the full result before returning a page', async (page) => {
    await page.goto('/table-cases')
    const sort = page.getByRole('button', { name: 'Customer', exact: true })
    await sort.click()
    const first = page.getByRole('table', { name: 'Customers' }).locator('tbody tr').first()
    assert.equal(await first.getAttribute('data-row-id'), 'Eve')
    await sort.click()
    assert.equal(await first.getAttribute('data-row-id'), 'Ruth')
    assert.equal(await page.getByText('Sorts the loaded rows').count(), 0)
  })

  await check('Phone Select all text sits beside the box and toggles the page', async (page) => {
    await page.setViewportSize(phone)
    await page.goto('/orders?state=simple')
    const label = page.getByText('Select all', { exact: true })
    const box = page.getByRole('checkbox', { name: 'Select all rows' })
    const text = await label.boundingBox()
    const rect = await box.boundingBox()
    assert.ok(
      text && rect && text.x >= rect.x + rect.width && Math.abs(text.y - rect.y) < rect.height
    )
    await label.click()
    assert.ok(await box.isChecked())
    assert.equal(await page.locator('tbody [aria-checked=true]').count(), 5)
    await label.click()
    assert.equal(await page.locator('tbody [aria-checked=true]').count(), 0)
  })

  await check('Row names come from the cell and page links inherit the router', async (page) => {
    await page.goto('/table-cases')
    for (const [name, path] of [
      ['Library', '/library/83'],
      ['Browse items', '/items'],
      [/View details/, '/item'],
    ]) {
      const link = page.getByRole('link', { name })
      await link.press('Enter')
      assert.equal(new URL(page.url()).pathname, path)
      assert.ok(await page.getByRole('table', { name: 'Destinations' }).isVisible())
    }
  })

  for (const width of [1440, 390])
    await check('Rows reveal children or details and keep totals at ' + width, async (page) => {
      await page.setViewportSize({ width, height: 844 })
      await page.goto('/table-cases')
      const table = page.getByRole('table', { name: 'Sales' })
      const arrow = table.getByRole('button', { name: 'Online' })
      await arrow.focus()
      const y = (await arrow.boundingBox()).y
      await arrow.press('Enter')
      assert.equal(await arrow.getAttribute('aria-expanded'), 'true')
      assert.ok(await table.getByText('Search', { exact: true }).isVisible())
      assert.equal((await arrow.boundingBox()).y, y)
      await arrow.press('Space')
      assert.equal(await table.locator('[data-child]').count(), 0)
      await table.getByRole('button', { name: 'In store' }).press('Space')
      assert.ok(await table.getByText('All items collected').isVisible())
      assert.ok(await table.getByText('Total for these rows').isVisible())
      assert.ok(await table.getByText('20', { exact: true }).isVisible())
    })

  await check('Two row actions fit together and remain reachable on phones', async (page) => {
    await page.goto('/table-cases')
    const actions = page
      .getByRole('table', { name: 'Sales' })
      .locator('td[data-phone=actions]')
      .first()
    for (const width of [1440, 390]) {
      await page.setViewportSize({ width, height: 844 })
      const [a, b] = await actions.locator('button').evaluateAll((buttons) =>
        buttons.map((button) => {
          const range = button.ownerDocument.createRange()
          range.selectNodeContents(button)
          const { x, y, right } = button.getBoundingClientRect()
          return { x, y, right, lines: range.getClientRects().length }
        })
      )
      assert.ok(a.lines === 1 && b.lines === 1 && a.x >= 0 && b.right <= width)
      if (width === 1440) assert.ok(a.y === b.y && a.right < b.x)
      else {
        await page.evaluate(() => {
          globalThis.document.documentElement.style.zoom = '125%'
        })
        const name = page.getByText('Online', { exact: true })
        const lines = await name.evaluate((node) => {
          const range = node.ownerDocument.createRange()
          range.selectNodeContents(node)
          return range.getClientRects().length
        })
        assert.equal(lines, 1)
        const first = await name.boundingBox()
        assert.ok(first.y + first.height <= (await actions.boundingBox()).y)
      }
      await actions.getByText('Edit item').click()
      await actions.getByText('Save copy').press('Enter')
      assert.ok(await page.getByRole('button', { name: 'Edit Note, Saved' }).isVisible())
    }
  })

  await check(
    'Loading keeps the header, row count and surrounding controls in place',
    async (page) => {
      for (const width of [1440, 390]) {
        await page.setViewportSize({ width, height: 844 })
        await page.goto('/table-cases')
        await page.evaluate(() => globalThis.document.fonts.ready)
        const table = page.getByRole('table', { name: 'Customers' })
        const before = await table.boundingBox()
        const start = page.getByText('Start reload')
        const top = (await start.boundingBox()).y
        await start.click()
        assert.ok(await table.getByText('Customer', { exact: true }).isVisible())
        assert.equal(await table.locator('tbody tr').count(), 2)
        assert.equal(await table.locator('tbody td').count(), 4)
        assert.equal(await table.getAttribute('aria-busy'), 'true')
        assert.equal((await table.boundingBox()).height, before.height)
        assert.equal((await page.getByText('Finish reload').boundingBox()).y, top)
      }
    }
  )

  await check(
    'Row shortcuts move, select once and open without handling keys in controls',
    async (page) => {
      await page.goto('/table-cases?keys')
      const table = page.getByRole('table', { name: 'Customers' })
      const row = table.locator('tbody tr').first()
      await row.focus()
      for (const [key, id] of [
        ['j', 'Ruth'],
        ['ArrowUp', 'Maya'],
        ['ArrowDown', 'Ruth'],
        ['k', 'Maya'],
      ]) {
        await page.keyboard.press(key)
        assert.equal(await table.locator('tr:focus').getAttribute('data-row-id'), id)
      }
      await page.keyboard.press('x')
      const status = page.getByRole('status').filter({ hasText: '1 selected' })
      assert.equal(await status.count(), 1)
      await page.keyboard.press('Enter')
      assert.ok(await page.getByRole('button', { name: 'Edit Note, Maya' }).isVisible())
      await row.getByRole('checkbox').press('x')
      assert.ok(await row.getByRole('checkbox').isChecked())
      assert.equal(
        await page.getByRole('table', { name: 'Sales' }).locator('tr[tabindex]').count(),
        0
      )
    }
  )

  await check('Extra phone cells name the column and stack on their own lines', async (page) => {
    await page.setViewportSize(phone)
    await page.goto('/table-cases?editing')
    const row = page.locator('tbody tr').first()
    const extra = row.locator('td[data-phone=extra]')
    const upper = await extra.first().boundingBox()
    const lower = await extra.last().boundingBox()
    assert.ok(upper.y + upper.height <= lower.y)
    assert.ok(upper.width > (await row.boundingBox()).width * 0.75)
    assert.ok(await extra.first().getByText('Instruction', { exact: true }).isVisible())
    assert.match(await extra.first().ariaSnapshot(), /Instruction/)
  })
  await check('An empty inline edit has a clean name and accepts custom words', async (page) => {
    await page.goto('/table-cases?editing')
    const edit = page.getByRole('button', { name: 'Change Alias', exact: true }).first()
    await edit.click()
    await page.getByRole('button', { name: 'Apply', exact: true }).click()
    await page.getByRole('alert').getByText('Try another name.').waitFor()
    await page.getByRole('button', { name: 'Keep', exact: true }).click()
    assert.ok(await edit.evaluate((node) => node.matches(':focus')))
  })
  await check('Composing Enter and key code 229 do not send an edit', async (page) => {
    await page.goto('/table-cases?editing')
    await page.getByRole('button', { name: 'Edit Note, Print' }).click()
    const field = page.getByRole('textbox', { name: 'Note' })
    for (const options of [{ isComposing: true }, { keyCode: 229 }]) {
      await field.dispatchEvent('keydown', { key: 'Enter', ...options })
      assert.equal(await field.isEditable(), true)
    }
    await page.getByText('Save requests 0').waitFor()
  })
  await check(
    'Rapid Save clicks submit once and Escape waits for an in-flight save',
    async (page) => {
      await page.goto('/table-cases?editing')
      await page.getByRole('button', { name: 'Edit Note, Print' }).click()
      await page.getByRole('button', { name: 'Save', exact: true }).evaluate((node) => {
        node.click()
        node.click()
      })
      await page.keyboard.press('Escape')
      const field = page.getByRole('textbox', { name: 'Note' })
      assert.ok(await field.evaluate((node) => node.readOnly && node.matches(':focus')))
      assert.ok(await page.getByText('Save requests 1').isVisible())
    }
  )
  await check('When saving removes the focused row the table receives focus', async (page) => {
    await page.goto('/table-cases?editing')
    await page.getByRole('button', { name: 'Edit Note, Print' }).click()
    await page.getByRole('textbox', { name: 'Note' }).press('Enter')
    await page.getByRole('button', { name: 'Finish saving' }).evaluate((node) => node.click())
    await page.getByRole('textbox', { name: 'Note' }).waitFor({ state: 'detached' })
    assert.ok(
      await page.getByRole('table', { name: 'Tasks' }).evaluate((node) => node.matches(':focus'))
    )
  })

  await check('The app can reserve the width of its action column', async (page) => {
    await page.goto('/table-cases')
    const table = page.getByRole('table', { name: 'Sales' })
    await table.evaluate((node) => node.style.setProperty('--aui-table-actions-width', '219px'))
    assert.equal((await table.locator('td[data-phone=actions]').first().boundingBox()).width, 219)
  })
}
