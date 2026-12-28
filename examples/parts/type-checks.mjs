/* global document, getComputedStyle */
import assert from 'node:assert/strict'
import { isDeepStrictEqual } from 'node:util'

// Measure the rendered examples with the consumer's Tailwind utilities and the frame cascade.
export async function typeChecks(check) {
  await check('Text and control sizes across the page parts', async (page) => {
    const differences = []
    async function measure(expected) {
      const actual = await page.evaluate((selectors) => {
        const values = {}
        for (const selector of selectors) {
          const [target, pseudo] = selector.split('::')
          const node = document.querySelector(target)
          if (!node) continue
          const s = getComputedStyle(node, pseudo && '::' + pseudo)
          const color =
            '#' +
            s.color
              .match(/\d+/g)
              .map((n) => Number(n).toString(16).padStart(2, '0'))
              .join('')
          const tone = ['foreground', 'muted', 'dim', 'danger', 'on-brand'].find(
            (name) => s.getPropertyValue('--ds-' + name).trim() === color
          )
          values[selector] = {
            text: [
              parseFloat(s.fontSize),
              ...(pseudo === 'placeholder' ? [] : [parseFloat(s.lineHeight)]),
              Number(s.fontWeight),
              tone ?? color,
            ],
            height: parseFloat(s.height),
            padding: s.padding,
            tracking: parseFloat(s.letterSpacing),
            gap: s.rowGap,
            border: s.borderBottomWidth,
            width: parseFloat(s.width),
          }
        }
        return values
      }, Object.keys(expected))
      for (const [selector, properties] of Object.entries(expected)) {
        for (const [key, want] of Object.entries(properties)) {
          const got = actual[selector]?.[key]
          if (!isDeepStrictEqual(got, want)) differences.push({ selector, key, want, got })
        }
      }
    }
    const body = [14, 20, 400, 'foreground']
    const secondary = [13, 18, 400, 'muted']
    const muted = [14, 20, 400, 'muted']
    const label = [13, 18, 500, 'foreground']
    const title = [14, 20, 500, 'foreground']
    const figure = { text: [24, 30, 600, 'foreground'], tracking: -0.6 }
    const count = { text: [13, 18, 400, 'dim'] }
    await page.goto('/ui-cases?typography')
    await measure({
      '.aui-frame__title': { text: [18, 24, 600, 'foreground'], tracking: -0.27 },
      '[data-slot=card-header]': { padding: '12px 16px', border: '1px' },
      '[data-slot=card-title]': { text: title },
      '[data-slot=card-description]': { text: secondary },
      '[data-slot=facts] dt': { text: secondary },
      '[data-slot=facts] dd': { text: body },
      '[data-slot=card-content]': { padding: '16px' },
      '[data-slot=facts] > div': { padding: '6px 0px' },
      '[data-slot=button]': { text: label, height: 32 },
      '[data-slot=select-trigger]': { text: [14, 20, 400, 'dim'], height: 36 },
      '[data-slot=filter-chips] button span': { text: secondary },
      '[data-slot=connect-connector-list] h2': { text: title },
      '[data-slot=empty-state] > div:nth-child(2)': { text: [12, 16, 400, 'dim'] },
      '[data-slot=cart-line-item] span.aui-num + span': { text: [13, 18, 400, 'dim'] },
      '[data-slot=product-card] a': { text: title },
      '[data-slot=product-card] a + div': { text: secondary },
      '[data-slot=receipt-audit-section] > div': { text: [12, 16, 500, 'muted'] },
      '[data-slot=receipt-audit-section] dt': { text: secondary },
      '[data-slot=receipt-audit-section] dd.aui-num': { text: body },
      '[data-slot=kpi-card] span': { text: secondary },
      '[data-slot=kpi-card] > .aui-num': figure,
    })
    await page.getByRole('button', { name: 'Inspect status' }).click()
    await page.getByRole('dialog').waitFor()
    await measure({ '[data-slot=dialog-content] h2': { text: [18, 24, 600, 'foreground'] } })
    await page.goto('/app-cases?arrows=all&setup')
    await measure({ '.aui-frame__search-keys': { text: [12, 16, 400, 'dim'] } })
    await page.locator('.aui-frame__person').click()
    await page.locator('.aui-frame-account kbd').waitFor()
    await measure({ '.aui-frame-account kbd': { text: [12, 18, 400, 'muted'] } })
    await page.keyboard.press('Escape')
    await page.getByRole('button', { name: 'Change store' }).click()
    await page.getByRole('dialog').waitFor()
    await measure({
      '.aui-frame-menu__text': { text: title },
      '.aui-frame-menu__detail': { text: secondary },
      '.aui-frame-menu__off': { text: secondary },
    })
    await page.goto('/route')
    await page.getByRole('button', { name: 'Details' }).click()
    await page.locator('.aui-frame__back').waitFor()
    await measure({
      '.aui-frame__back': { text: [18, 24, 400, 'dim'] },
      'main [data-slot=button][data-variant=secondary]': { text: label, height: 32 },
    })
    await page.goto('/orders')
    await measure({
      '[data-slot=select-trigger]': { text: label, height: 32 },
      '.aui-table th': { text: [12, 16, 400, 'dim'], height: 36 },
      '.aui-table td': { text: body },
      '[data-slot=table-open]': { text: title },
      '[data-slot=metric-strip] dt': { text: secondary },
      '[data-slot=metric-strip] dd > .aui-num': figure,
      '[data-slot=filter-chips] button[aria-pressed=true]': { text: label, height: 28 },
      '[data-slot=filter-chips] button[aria-pressed=false]': { text: secondary, height: 28 },
      '[role=tab][aria-selected=true]': { text: title },
      '[role=tab][aria-selected=false]': { text: muted },
      '.aui-tab-count': count,
    })
    await page.goto('/orders?state=simple')
    await measure({ '.aui-table__detail': { text: secondary } })
    await page.goto('/states')
    await measure({
      '[data-tone=ok]': { text: secondary },
      '[data-tone=ok]::before': { height: 6, width: 6 },
      '[data-tone=bad]': { text: secondary },
      '[data-tone=err]': { text: [13, 18, 400, 'danger'] },
    })
    await page.goto('/controls')
    await measure({
      '.aui-setting': { padding: '14px 16px' },
      '.aui-setting label': { text: title },
      '#order-description': { text: secondary },
    })
    await page.goto('/fields')
    await page.locator('#recipient').fill('')
    await measure({
      'label[for=recipient]': { text: label },
      'div:has(> #recipient)': { gap: '6px' },
      '#recipient': { text: body, height: 36 },
      '#recipient::placeholder': { text: [14, 400, 'dim'] },
      '#message': { text: body },
    })
    await page.goto('/radio')
    await measure({
      '.aui-radio-group legend': { text: label },
      '.aui-radio-group [id$="-description"]': { text: secondary },
    })
    await page.goto('/app-cases?notices&tabs')
    await measure({
      '.aui-frame__notice': { padding: '12px 16px', border: '1px' },
      '.aui-frame__notice strong': { text: title },
      '.aui-frame__notice > span:not(:has(strong))': {
        text: title,
      },
      '.aui-frame__notice > span': { text: secondary },
      '.aui-frame__notice button': { text: label, height: 32 },
      '.aui-frame__page-tab[aria-current]': { text: title },
      '.aui-frame__page-tab:not([aria-current])': { text: muted },
      '.aui-frame__page-tab .aui-frame-count': count,
    })
    await page.goto('/ui-cases')
    await page.getByRole('button', { name: 'Assistant', exact: true }).click()
    await page.locator('.aui-frame__sheet-name').waitFor()
    await measure({
      '.aui-frame__sheet-name': { text: [14, 20, 600, 'foreground'] },
      '.aui-frame__sheet-context': { text: secondary },
    })
    await page.goto('/panel-cases')
    await page.getByRole('button', { name: 'Open order' }).click()
    await page.locator('.aui-side-panel').waitFor()
    await measure({
      '.aui-side-panel__heading h2': { text: [14, 20, 600, 'foreground'] },
      '.aui-side-panel__title p': { text: secondary },
    })
    assert.deepEqual(differences, [])
  })
}
