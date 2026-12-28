/* global document, getComputedStyle */
import assert from 'node:assert/strict'

// Read Chromium's final pixels. SVG geometry alone misses smearing during rasterization.
async function measureCharts(png) {
  const image = document.createElement('img')
  image.src = 'data:image/png;base64,' + png
  await image.decode()
  const canvas = document.createElement('canvas')
  canvas.width = image.width
  canvas.height = image.height
  const ctx = canvas.getContext('2d')
  ctx.drawImage(image, 0, 0)
  const pixels = ctx.getImageData(0, 0, image.width, image.height).data

  // Only the teal marks have more green than red on this neutral page. Count
  // partially covered edge pixels in proportion to the theme's solid teal.
  ctx.fillStyle = getComputedStyle(document.body).getPropertyValue('--ds-chart-teal')
  ctx.fillRect(0, 0, 1, 1)
  const [red, green] = ctx.getImageData(0, 0, 1, 1).data
  return Array.from(document.querySelectorAll('.aui-chart__plot'), (plot) => {
    const { left, right, top, bottom, width } = plot.getBoundingClientRect()
    const kind = plot.parentElement.dataset.kind
    const count = plot.querySelectorAll('button').length
    let outside = 0
    let inside = 0
    const columns = new Map()
    for (let y = Math.floor(top) - 20; y < bottom + 20; y++) {
      for (let x = 0; x < image.width; x++) {
        const i = 4 * (y * image.width + x)
        const coverage = (pixels[i + 1] - pixels[i]) / (green - red)
        if (coverage < 0.03) continue
        if (x < Math.floor(left) || x >= right || y < Math.floor(top) || y >= bottom) {
          outside++
          continue
        }
        inside++
        const column = columns.get(x) ?? { thickness: 0, peak: 0, rows: 0, top: y }
        column.thickness += coverage
        column.peak = Math.max(column.peak, coverage)
        column.rows++
        columns.set(x, column)
      }
    }
    if (kind !== 'line') return { kind, count, outside, inside }
    const samples = (count === 1 ? [0.5] : [0.125, 0.5, 0.875]).map((fraction) => {
      const x = Math.floor(left + width * fraction)
      const column = columns.get(x)
      if (count === 1 || !column) return column
      // Average over a short strip and account for the slope on narrow plots.
      const strip = Array.from({ length: 17 }, (_, index) => columns.get(x - 8 + index))
      if (strip.some((pixel) => !pixel)) return null
      const slope = (strip.at(-1).top - strip[0].top) / (strip.length - 1)
      const area = strip.reduce((sum, pixel) => sum + pixel.thickness, 0)
      return {
        thickness: area / strip.length / Math.hypot(1, slope),
        peak: Math.max(...strip.map((pixel) => pixel.peak)),
        rows: Math.max(...strip.map((pixel) => pixel.rows)),
      }
    })
    return { kind, count, outside, inside, samples }
  })
}

export async function chartChecks(check) {
  await check('Line endpoints leave room for keyboard focus at small root sizes', async (page) => {
    await page.goto('/chart-cases')
    await page.evaluate(() => {
      document.documentElement.style.fontSize = '12px'
    })
    const first = page.locator('[data-kind="line"] [data-slot="chart-point"]').first()
    await first.press('Home')
    assert.ok(
      await first.evaluate((node) => {
        const point = node.getBoundingClientRect()
        const plot = node.parentElement.getBoundingClientRect()
        const style = getComputedStyle(node)
        const ring = parseFloat(style.outlineWidth) + parseFloat(style.outlineOffset)
        return ring === 4 && point.left - plot.left >= ring && point.top - plot.top >= ring
      })
    )
  })
  for (const width of [1440, 390]) {
    for (const mode of ['light', 'dark']) {
      await check(`Chart pixels at ${width} in ${mode} mode`, async (page) => {
        await page.setViewportSize({ width, height: 900 })
        await page.mouse.move(0, 0)
        await page.goto('/chart-cases?mode=' + mode)
        await page.evaluate(() => document.fonts.ready)
        const png = await page.screenshot({ fullPage: true })
        const charts = await page.evaluate(measureCharts, png.toString('base64'))
        assert.deepEqual(
          charts.filter((c) => c.kind === 'line').map((c) => c.count),
          [1, 2, 3, 14, 30, 365]
        )
        assert.deepEqual(
          charts.slice(6).map((c) => c.kind),
          ['bars', 'share']
        )
        assert.deepEqual(
          charts.filter((chart) => chart.outside > 0),
          []
        )
        for (const chart of charts) {
          const detail = JSON.stringify(chart)
          assert.ok(chart.inside > 0, detail)
          if (chart.kind !== 'line') continue
          for (const sample of chart.samples) {
            const dot = chart.count === 1
            assert.ok(sample?.peak > 0.85, detail)
            assert.ok(sample.rows <= (dot ? 9 : 4), detail)
            assert.ok(Math.abs(sample.thickness - (dot ? 8 : 2)) < (dot ? 0.5 : 0.3), detail)
          }
        }
      })
    }

    await check(`Line markers follow their readings at ${width}`, async (page) => {
      await page.setViewportSize({ width, height: 900 })
      await page.goto('/chart-cases')
      const buttons = page
        .getByRole('group', { name: '3 readings', exact: true })
        .getByRole('button')
      await buttons.first().hover()
      await buttons.first().locator('.aui-chart__dot').waitFor()
      await page.mouse.move(0, 0)
      await buttons.first().press('ArrowRight')
      await buttons.nth(1).locator('.aui-chart__dot').waitFor()
      await page.keyboard.press('End')
      await buttons.last().locator('.aui-chart__dot').waitFor()

      // Reveal all markers at once to check for accumulated rounding across a long series.
      await page.addStyleTag({ content: '.aui-chart__dot { display: block !important }' })
      const lines = page.locator('.aui-chart__plot polyline')
      assert.equal(await lines.count(), 5)
      const error = await lines.evaluateAll((lines) => {
        let max = 0
        for (const line of lines) {
          const dots = line.closest('.aui-chart__plot').querySelectorAll('.aui-chart__dot')
          if (dots.length !== line.points.length) throw new Error('Missing chart marker')
          const matrix = line.getScreenCTM()
          dots.forEach((dot, i) => {
            const point = line.points.getItem(i).matrixTransform(matrix)
            const rect = dot.getBoundingClientRect()
            max = Math.max(
              max,
              Math.abs(rect.left + rect.width / 2 - point.x),
              Math.abs(rect.top + rect.height / 2 - point.y)
            )
          })
        }
        return max
      })
      assert.ok(error < 0.05, 'Marker offset in pixels: ' + error)
    })
  }

  await check('A real zero between missing readings keeps a visible dot', async (page) => {
    await page.goto('/chart-cases?gap')
    const point = page.getByRole('button', { name: '1, 0', exact: true })
    const dot = point.locator('.aui-chart__dot')
    await dot.waitFor()
    assert.ok((await dot.boundingBox()).width > 0)
    assert.ok(await page.getByRole('button', { name: '2, No data' }).isVisible())
  })
}
