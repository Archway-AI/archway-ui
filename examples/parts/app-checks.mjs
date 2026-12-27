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

  await check('A loading count reads as a phrase after the tab name', async (page) => {
    await load(page, '?tabs&loading')
    const waiting = page.getByRole('link', { name: 'Waiting, count loading', exact: true })
    assert.equal(await waiting.count(), 1)
    assert.equal(await waiting.locator('.aui-frame-count').innerText(), '…')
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
  await check('Empty search distinguishes a failed group from a final zero', async (page) => {
    await page.goto('/group-search?scope&empty')
    await button(page, 'Find').click()
    const status = page.locator('.aui-frame-search__panel > [role=status]')
    const scope = page.locator('.aui-frame-search__scope')
    const retry = button(page, 'Retry People')
    await retry.waitFor()
    assert.equal(await scope.innerText(), 'Orders')
    assert.equal(
      await status.textContent(),
      'No results so far. Part of the search could not load.'
    )
    await retry.click()
    await retry.waitFor({ state: 'hidden' })
    assert.equal(await scope.innerText(), 'Orders 0')
    assert.equal(await status.textContent(), 'No results found.')
  })

  await check('Recent repeats a match only with the same ID and label', async (page) => {
    await page.goto('/group-search?recent')
    await button(page, 'Find').click()
    const status = page.locator('.aui-frame-search__panel > [role=status]')
    const scope = page.locator('.aui-frame-search__scope')
    const order = page.getByRole('option', { name: 'Order 7' })
    await page.getByRole('option', { name: 'Person 7' }).waitFor()
    assert.equal(await order.count(), 1)
    assert.equal(await scope.innerText(), 'Orders 2')
    assert.equal(await status.textContent(), '2 results')
    await page.getByRole('combobox').fill('Order 7')
    await order.nth(1).waitFor()
    assert.equal(await scope.innerText(), 'Orders 1')
    assert.equal(await status.textContent(), '1 result')
  })
  await check('Search announces pending, failed, repeated and capped matches', async (page) => {
    const status = page.locator('.aui-frame-search__panel > [role=status]')
    const scope = page.locator('.aui-frame-search__scope')
    async function search(params) {
      await page.goto('/group-search?scope&' + params)
      await button(page, 'Find').click()
      await button(page, 'Retry People').waitFor()
      await page.getByRole('combobox').fill('order')
      await page.getByRole('option', { name: 'Customer' }).waitFor()
    }
    await search('')
    assert.equal(await scope.innerText(), 'Orders 3+')
    assert.equal(await status.textContent(), 'At least 3 results')
    await search('offline')
    await button(page, 'Retry Orders').waitFor()
    assert.equal(await scope.innerText(), 'Orders 1+')
    assert.equal(await status.textContent(), 'At least 1 result')
    await button(page, 'Retry Orders').click()
    await button(page, 'Retry Orders').waitFor()
    assert.equal(await status.textContent(), 'At least 1 result')
    await search('late')
    await page.getByRole('option', { name: 'Open order' }).nth(1).waitFor()
    assert.equal(await scope.innerText(), 'Orders 3')
    assert.equal(await status.textContent(), '3 results')
    await search('late&sharedIds')
    await page.getByRole('option', { name: 'Open order' }).nth(1).waitFor()
    assert.equal(await page.getByRole('option').count(), 4)
    assert.equal(await scope.innerText(), 'Orders 3')
    assert.equal(await status.textContent(), '3 results')
    await search('capped')
    assert.equal(await scope.innerText(), 'Orders 18')
    assert.equal(await status.textContent(), '18 results')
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

  await check('Phone pickers show Change and a heading above the finder', async (page) => {
    for (const width of [390, 1440]) {
      await page.setViewportSize({ width, height: 844 })
      for (const name of ['Change organization', 'Change app', 'Change store']) {
        await load(page, '?arrows=all&setup')
        if (width === 390) await button(page, 'Open menu').click()
        const change = button(width === 390 ? page.getByRole('dialog') : page, name)
        if (width === 390) assert.equal(await change.innerText(), 'Change')
        await change.click()
        const sheet = page.getByRole('dialog', { name })
        const title = await sheet.getByRole('heading', { name }).boundingBox()
        const finder = await sheet.getByRole('textbox').boundingBox()
        assert.ok(finder.width > 100)
        if (width === 390) {
          assert.ok(title.height >= 16 && title.y + title.height <= finder.y, name)
          const close = await button(sheet, 'Close').boundingBox()
          assert.ok(close.x + close.width <= title.x)
        } else assert.ok(title.height <= 1)
      }
    }
  })

  await check('The store picker marks setup and keeps the add link at the foot', async (page) => {
    for (const width of [390, 1440]) {
      await page.setViewportSize({ width, height: 844 })
      await load(page, '?arrows=all&setup')
      await button(page, 'Change store').click()
      const sheet = page.getByRole('dialog', { name: 'Change store' })
      const pending = sheet.getByRole('button', { name: /Setting up/ })
      assert.ok(await pending.isDisabled())
      const dot = await pending.getByText('Setting up').evaluate((node) => {
        const style = getComputedStyle(node, '::before')
        return [style.width, style.height, style.backgroundColor]
      })
      assert.deepEqual(dot.slice(0, 2), ['6px', '6px'])
      assert.notEqual(dot[2], 'rgba(0, 0, 0, 0)')
      const add = sheet.getByRole('link', { name: 'Add a store', exact: true })
      assert.equal(await add.getAttribute('href'), '/stores/add')
      const box = await add.boundingBox()
      const last = await pending.boundingBox()
      assert.ok(box.y >= last.y + last.height)
      if (width === 390) {
        assert.ok(box.width >= width - 36 && box.y + box.height >= 824)
      } else assert.ok(await add.locator('svg').isVisible())
    }
  })

  await check(
    'The setup dot follows the store state with a localized or omitted reason',
    async (page) => {
      for (const width of [390, 1440]) {
        await page.setViewportSize({ width, height: 844 })
        for (const reason of ['Préparation', '']) {
          await load(
            page,
            '?arrows=all&pending' + (reason ? '&reason=' + encodeURIComponent(reason) : '')
          )
          await button(page, 'Change store').click()
          const label = reason || 'Setting up'
          const option = page.getByRole('button', { name: new RegExp(label) })
          assert.ok(await option.isDisabled())
          const dot = await option
            .getByText(label)
            .evaluate((node) => getComputedStyle(node, '::before').width)
          assert.equal(dot, '6px')
        }
      }
    }
  )
  await check('The store menu opens even if the only alternative is disabled', async (page) => {
    await load(page, '?arrows=all&paused')
    await page.locator('.aui-frame__bar [data-part=store] .aui-frame__change').click()
    const option = page.getByRole('button', { name: /Paused/ })
    await option.waitFor()
    assert.ok(await option.isDisabled())
    assert.equal(await option.locator('[data-setup]').count(), 0)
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
