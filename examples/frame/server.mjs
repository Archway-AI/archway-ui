import { readFile } from 'node:fs/promises'
import { createServer } from 'node:http'
import { fileURLToPath } from 'node:url'
import { build } from 'esbuild'
import { createElement as h } from 'react'
import { renderToString } from 'react-dom/server'
import { Example, readOptions } from './app.mjs'

const file = (path) => readFile(new URL(path, import.meta.url))

const bundle = await build({
  entryPoints: [fileURLToPath(new URL('./client.mjs', import.meta.url))],
  bundle: true,
  format: 'esm',
  write: false,
  define: { 'process.env.NODE_ENV': '"development"' },
  logLevel: 'error',
})

const styles = {
  '/styles.css': await file('../../dist/styles.css'),
  '/shell.css': await file('../../dist/shell.css'),
  '/example.css': await file('./example.css'),
}

// Allow the same local font as the page examples for offline browser checks.
if (process.env.EXAMPLE_FONT) {
  const data = await readFile(process.env.EXAMPLE_FONT, 'base64')
  styles['/font.css'] =
    `@font-face{font-family:"Instrument Sans";src:url(data:font/woff2;base64,${data});font-weight:400 700}`
}
const FONT =
  'https://fonts.googleapis.com/css2?family=Instrument+Sans:wght@400;500;600;700&display=swap'

function page(url) {
  const options = readOptions(url)
  return `<!doctype html>
<html lang="en" data-ds-theme="archway" data-ds-mode="${options.mode}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>App frame example</title>
<link rel="icon" href="data:,">
<link rel="stylesheet" href="${process.env.EXAMPLE_FONT ? '/font.css' : FONT}">
<link rel="stylesheet" href="/styles.css">
<link rel="stylesheet" href="/shell.css">
<link rel="stylesheet" href="/example.css">
</head>
<body>
<div id="root">${renderToString(h(Example, { options }))}</div>
<script type="module" src="/client.js"></script>
</body>
</html>`
}

/* The browser check. It loads the example pages in the frame below. */
const CHECK = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>checking</title>
<link rel="icon" href="data:,">
</head>
<body>
<pre id="report">checking</pre>
<iframe id="frame" title="Page under check" width="1280" height="800"></iframe>
<script type="module" src="/check.js"></script>
</body>
</html>`

async function answer(url) {
  if (url.pathname === '/check') return ['text/html', CHECK]
  if (url.pathname === '/layout-checks.mjs' || url.pathname === '/choice-checks.mjs')
    return ['text/javascript', await file('.' + url.pathname)]
  if (url.pathname === '/check.js') return ['text/javascript', await file('./check.mjs')]
  if (url.pathname === '/client.js') return ['text/javascript', bundle.outputFiles[0].contents]
  if (Object.hasOwn(styles, url.pathname)) return ['text/css', styles[url.pathname]]
  return ['text/html', page(url)]
}

export const server = createServer(async (request, response) => {
  const [type, body] = await answer(new URL(request.url, 'http://localhost'))
  response.writeHead(200, { 'content-type': `${type}; charset=utf-8` })
  response.end(body)
})

server.listen(Number(process.env.PORT ?? 0), '127.0.0.1', () => {
  console.log(`http://127.0.0.1:${server.address().port}/inbox`)
})
