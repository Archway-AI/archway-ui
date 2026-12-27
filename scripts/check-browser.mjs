/* global document */
import { once } from 'node:events'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright'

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
    const page = await browser.newPage({ viewport: { width: 1500, height: 960 } })
    const errors = []
    page.on('pageerror', (error) => errors.push(error.message))
    await page.goto(`http://127.0.0.1:${server.address().port}/check`)
    await page.waitForFunction(() => /^(passed|failed)$/i.test(document.title), undefined, {
      timeout: 120_000,
    })
    const report = await page.locator('pre').innerText()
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
