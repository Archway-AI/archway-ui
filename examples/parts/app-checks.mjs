/* global document, getComputedStyle */
import assert from 'node:assert/strict'

const button = (page, name) => page.getByRole('button', { name, exact: true })
async function load(page, query = '') {
  await page.goto('/app-cases' + query)
  await page.evaluate(() => document.fonts.ready)
}

export async function appChecks(check) {
  await check('A labelled partial count keeps its lower bound', async (page) => {
    await load(page, '?partial')
    const link = page.getByRole('link', { name: /^All reviews/ })
    assert.equal(await link.locator('[aria-hidden=true]').innerText(), '14+')
    assert.match(await link.ariaSnapshot(), /All reviews at least 14 open items/)
    assert.ok(await link.getByTitle('at least 14 open items').isVisible())
  })

  await check('App and Console notices can be retried separately', async (page) => {
    await load(page, '?notices')
    const unavailable = page.getByText('Console is not answering.')
    const reviews = page.getByText('Reviews could not load.')
    assert.ok(await unavailable.isVisible())
    assert.ok(await reviews.isVisible())
    await button(page, 'Retry reviews').click()
    assert.ok(await reviews.isHidden())
    assert.ok(await unavailable.isVisible())
    await button(page, 'Try again').click()
    assert.ok(await unavailable.isHidden())
  })

  await check('Search shows the local scope without inventing a switch', async (page) => {
    for (const width of [1440, 390]) {
      await page.setViewportSize({ width, height: 844 })
      await page.goto('/group-search?scope')
      await button(page, 'Find').click()
      const dialog = page.getByRole('dialog')
      const scope = dialog.locator('.aui-frame-search__scope')
      await dialog.getByRole('option', { name: 'New order' }).waitFor()
      assert.equal(await scope.count(), 1)
      assert.equal(await scope.innerText(), 'Orders')
      assert.equal(await dialog.getByRole('tab').count(), 0)
      await dialog.getByRole('combobox').fill('order')
      await dialog.getByRole('status').filter({ hasText: 'Recent Searching' }).waitFor()
      await dialog.getByRole('option', { name: 'Customer' }).waitFor()
      assert.equal(await scope.innerText(), 'Orders 3+')
      await page.keyboard.press('Enter')
      await page.getByText('Customer', { exact: true }).waitFor()
    }
  })
  await check('Search keeps successful groups usable while others wait or fail', async (page) => {
    await page.goto('/group-search')
    await page.getByRole('button', { name: 'Find' }).click()
    await page.getByRole('option', { name: 'Open order' }).waitFor()
    const box = page.getByRole('listbox')
    assert.equal(await box.locator('[role=heading],[role=status]').count(), 0)
    assert.equal(await box.getByRole('group', { name: 'Orders' }).getByRole('option').count(), 2)
    await page.getByRole('status').filter({ hasText: 'People Could not load' }).waitFor()
    await page.getByRole('status').filter({ hasText: 'Recent Searching' }).waitFor()
    await page.keyboard.press('Enter')
    await page.getByRole('dialog').waitFor({ state: 'hidden' })
  })
  await check('Bar spaces names and arrows evenly', async (page) => {
    for (const arrows of ['org', 'none', 'all']) {
      await load(page, '?arrows=' + arrows)
      const parts = await page.locator('.aui-frame__bar > .aui-frame__place').evaluateAll((nodes) =>
        nodes.map((node) => {
          const icon = node.querySelector('.aui-frame__name').firstElementChild
          const name = node.querySelector('.aui-frame-menu__label').getBoundingClientRect()
          const change = node.querySelector('button')?.getBoundingClientRect()
          return {
            start: icon.getBoundingClientRect().left,
            end: change?.right ?? name.right,
            arrowGap: change ? change.left - name.right : null,
          }
        })
      )
      assert.deepEqual(
        parts.map((p) => p.arrowGap),
        arrows === 'all' ? [8, 8, 8] : arrows === 'none' ? [null, null, null] : [8, null, null]
      )
      assert.deepEqual(
        parts.slice(1).map((p, i) => p.start - parts[i].end),
        [29, 29]
      )
    }
  })

  await check('Organization uses spare room before shortening its name', async (page) => {
    await load(page)
    const name = page.locator('.aui-frame__bar [data-part=org] .aui-frame-menu__label')
    const fits = () => name.evaluate((n) => n.scrollWidth <= n.clientWidth)
    assert.ok(await fits())
    await load(page, '?arrows=all&org=' + encodeURIComponent('Example organization '.repeat(15)))
    await page.setViewportSize({ width: 768, height: 844 })
    assert.equal(await fits(), false)
    for (const part of ['apps', 'store']) {
      const label = page.locator('.aui-frame__bar [data-part=' + part + '] .aui-frame-menu__label')
      assert.ok(await label.evaluate((n) => n.clientWidth > 0 && n.scrollWidth <= n.clientWidth))
    }
    const boxes = await page
      .locator('.aui-frame__bar > :is(.aui-frame__place,.aui-frame__tools)')
      .evaluateAll((nodes) =>
        nodes.map((node) => {
          const last = node.querySelector('.aui-frame__change') ?? node
          return [node.getBoundingClientRect().left, last.getBoundingClientRect().right]
        })
      )
    assert.ok(boxes.every(([left, right], i) => right <= 768 && (!i || boxes[i - 1][1] < left)))
  })

  await check(
    'A table beside a panel keeps up to four chosen columns down to 460 px',
    async (page) => {
      const headings = page.getByRole('columnheader')
      const row = page.locator('tbody tr').first()
      const layout = () => row.evaluate((n) => getComputedStyle(n).display)
      const columns = ['Rating', 'Review', 'Customer', 'Date']
      for (const query of ['', '?plain', '?card']) {
        await page.setViewportSize({ width: 1440, height: 900 })
        await load(page, query)
        assert.equal(await headings.count(), query === '?plain' ? 4 : 6)
        await button(page, 'Easy to use').click()
        await page.locator('dialog[open]').waitFor()
        const table = page.locator('[data-slot=data-table]')
        const outside = page.viewportSize().width - (await table.boundingBox()).width
        for (const width of [500, 460, 459]) {
          await page.setViewportSize({ width: width + outside, height: 850 })
          assert.equal((await table.boundingBox()).width, width)
          assert.equal(await layout(), width >= 460 ? 'table-row' : 'grid')
          assert.deepEqual(await headings.allTextContents(), columns)
          assert.deepEqual(await page.getByRole('cell').allTextContents(), [
            '5',
            'Easy to use',
            'Mara',
            '18 Dec',
          ])
          if (width >= 460) {
            const edges = await headings.evaluateAll((nodes) =>
              nodes.map((n) => n.getBoundingClientRect().left)
            )
            assert.deepEqual(
              await page
                .getByRole('cell')
                .evaluateAll((nodes) => nodes.map((n) => n.getBoundingClientRect().left)),
              edges
            )
          }
        }
        await page.setViewportSize({ width: 1440, height: 900 })
        await button(page, 'Close').click()
        assert.equal(await headings.count(), query === '?plain' ? 4 : 6)
      }
    }
  )

  await check('One badge stays with the title on desktop and phone', async (page) => {
    await load(page)
    const checkPair = async (title, label) => {
      const heading = page.getByRole('heading', { level: 1, name: title, exact: true })
      const badge = page.locator('.aui-frame__page [data-slot=badge]')
      assert.deepEqual(await badge.allTextContents(), [label])
      const a = await heading.boundingBox(),
        b = await badge.boundingBox()
      assert.ok(b.height <= a.height)
      assert.ok(b.x >= a.x + a.width && b.y < a.y + a.height && b.y + b.height > a.y)
      assert.ok(b.x + b.width <= page.viewportSize().width)
    }
    for (const width of [1440, 390, 320]) {
      await page.setViewportSize({ width, height: 844 })
      await checkPair('Reviews', 'Sample data')
      await button(page, 'Import').click()
      await checkPair('Import', 'Preview')
      await button(page, 'Cancel').click()
      await checkPair('Reviews', 'Sample data')
    }
  })

  await check('Account status names the dot and app menu actions update it', async (page) => {
    await load(page)
    const avatar = page.locator('.aui-frame__person')
    const dot = avatar.locator('[data-tone]')
    assert.equal(await avatar.getAttribute('aria-label'), 'Account, Maya Chen, Ready for calls')
    assert.ok(await dot.isVisible())
    assert.match(await avatar.ariaSnapshot(), /Account, Maya Chen, Ready for calls/)
    await avatar.press('Enter')
    assert.ok(await page.getByText('Ready for calls', { exact: true }).isVisible())
    const item = (name) => page.getByRole('menuitem', { name, exact: true })
    assert.equal(await item('My settings').getAttribute('href'), '/settings')
    assert.equal(await item('Keyboard shortcuts').getAttribute('href'), '/shortcuts')
    await item('Set away').press('Enter')
    assert.equal(await avatar.getAttribute('aria-label'), 'Account, Maya Chen, Away')
    assert.equal(await dot.getAttribute('data-tone'), 'idle')
    await page.setViewportSize({ width: 390, height: 844 })
    await avatar.click()
    await item('Take calls').click()
    assert.equal(await dot.getAttribute('data-tone'), 'ok')
    await load(page, '?arrows=none&static')
    assert.equal(await avatar.getAttribute('role'), 'img')
    assert.equal(await avatar.getAttribute('aria-label'), 'Maya Chen, Ready for calls')
    assert.ok(await dot.isVisible())
  })

  await check('The store menu opens even if the only alternative is disabled', async (page) => {
    await load(page, '?arrows=all&paused')
    await page.locator('.aui-frame__bar [data-part=store] .aui-frame__change').click()
    const option = page.getByRole('button', { name: /Paused/ })
    await option.waitFor()
    assert.ok(await option.isDisabled())
  })

  await check('Late groups keep the first choice, including shared results', async (page) => {
    await page.goto('/group-search?late')
    await button(page, 'Find').click()
    const active = page.getByRole('option', { selected: true })
    const order = page.getByRole('option', { name: 'Open order' })
    await order.first().waitFor()
    const first = await active.getAttribute('id')
    await order.nth(1).waitFor()
    const recent = page.getByRole('group', { name: 'Recent' })
    assert.equal(await recent.getByRole('option').innerText(), 'Open order')
    assert.equal(await active.getAttribute('id'), first)
    assert.equal(
      await page
        .getByRole('group', { name: 'Orders' })
        .getByRole('option', { selected: true })
        .count(),
      1
    )
    await page.keyboard.press('ArrowUp')
    await page.keyboard.press('ArrowDown')
    await page.keyboard.press('ArrowDown')
    assert.equal(await active.innerText(), 'New order')
    await page.keyboard.press('Enter')
    await page.getByText('Create', { exact: true }).waitFor()
  })
  await check('A failed source retries without disturbing the other groups', async (page) => {
    await page.goto('/group-search?offline')
    await button(page, 'Find').click()
    await page.getByText('Search failed.', { exact: true }).waitFor()
    await button(page, 'Retry People').click()
    await page.getByRole('option', { name: 'Customer' }).waitFor()
    assert.equal(await page.getByRole('button', { name: /^Retry / }).count(), 2)
    assert.ok(await page.getByRole('combobox').evaluate((node) => document.activeElement === node))
  })
  await check('Late search replies cannot replace the latest query', async (page) => {
    await page.goto('/group-search?late')
    await button(page, 'Find').click()
    const input = page.getByRole('combobox')
    await input.fill('old')
    await input.fill('new')
    await page.getByRole('option', { name: 'Open order' }).nth(1).waitFor()
    await page.waitForTimeout(500)
    assert.equal(await page.getByRole('option', { name: 'Outdated' }).count(), 0)
    assert.equal(await page.getByRole('option', { name: 'Open order' }).count(), 2)
  })
}
