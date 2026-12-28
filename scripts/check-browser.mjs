/* global document */
import { once } from 'node:events'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright'
import { accountSwap, accountTwins } from '../examples/frame/account-checks.mjs'
import { appChecks } from '../examples/parts/app-checks.mjs'
import { chartChecks } from '../examples/parts/chart-checks.mjs'
import { extraChecks } from '../examples/parts/extra-checks.mjs'
import { formChecks } from '../examples/parts/form-checks.mjs'
import { panelChecks } from '../examples/parts/panel-checks.mjs'
import { tableChecks } from '../examples/parts/table-checks.mjs'
import { typeChecks } from '../examples/parts/type-checks.mjs'
import { uiChecks } from '../examples/parts/ui-checks.mjs'

async function interactions(page) {
  page.setDefaultTimeout(5000)
  let count = 0
  for (const suite of [
    panelChecks,
    formChecks,
    extraChecks,
    tableChecks,
    uiChecks,
    typeChecks,
    appChecks,
    chartChecks,
  ]) {
    await suite(async (name, check) => {
      await page.setViewportSize({ width: 1440, height: 900 })
      try {
        await check(page)
        count++
      } catch (error) {
        throw new Error(name, { cause: error })
      }
    })
  }
  console.log(`Passed ${count} interaction and layout checks`)
}

process.env.PORT = '0'
process.env.EXAMPLE_FONT = fileURLToPath(
  import.meta
    .resolve('@fontsource-variable/instrument-sans/files/instrument-sans-latin-wght-normal.woff2')
)

async function check(browser, suite) {
  const start = performance.now()
  const { server } = await import(`../examples/${suite}/server.mjs`)
  try {
    if (!server.listening) await once(server, 'listening')
    const baseURL = `http://127.0.0.1:${server.address().port}`
    const page = await browser.newPage({ baseURL, viewport: { width: 1500, height: 960 } })
    const errors = []
    page.on('pageerror', (error) => errors.push(error.message))
    await page.goto('/check')
    await page.waitForFunction(() => /^(passed|failed)$/i.test(document.title), undefined, {
      timeout: 120_000,
    })
    const report = await page.locator('pre').innerText()
    if (suite === 'frame' && /^passed/i.test(report)) {
      for (const width of [1440, 390]) {
        for (const input of ['keyboard', 'mouse']) {
          await accountSwap(page, width, input)
          await accountSwap(page, width, input, true)
        }
        await accountTwins(page, width)
      }
    }
    if (suite === 'parts' && /^passed/i.test(report)) await interactions(page)
    const elapsed = ((performance.now() - start) / 1000).toFixed(1)
    console.log(`${suite} (${elapsed}s) ${report}`)
    if (!/^passed/i.test(report) || errors.length) {
      throw new Error([`${suite} browser checks failed`, ...errors].join('\n'))
    }
    await page.close()
  } finally {
    server.close()
  }
}

const browser = await chromium.launch()
try {
  await check(browser, 'frame')
  await check(browser, 'parts')
} finally {
  await browser.close()
}
