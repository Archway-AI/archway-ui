// Use the same Tailwind installation as the consuming app. No install or network access.
import { build } from 'esbuild'
import { createServer } from 'node:http'
import { createRequire } from 'node:module'
import { resolve } from 'node:path'
import { readFile } from 'node:fs/promises'

const project = resolve(process.env.TAILWIND_PROJECT ?? '.')
const require = createRequire(resolve(project, 'package.json'))
const postcss = require('postcss')
const tailwind = require('@tailwindcss/postcss')
const read = (path) => readFile(resolve(path), 'utf8')
const { outputFiles } = await build({
  entryPoints: ['examples/parts/index.tsx'],
  write: false,
  bundle: true,
  jsx: 'automatic',
  define: { 'process.env.NODE_ENV': '"production"' },
})
const source = `@import "tailwindcss" source(none);
${await read('dist/tailwind.css')}
@source "${resolve('dist')}";
@source "${resolve('examples/parts')}";
`
const result = await postcss([tailwind({ base: project, optimize: false })]).process(source, {
  from: resolve(project, 'example.css'),
})
const assets = new Map([
  ['/parts.js', ['text/javascript', outputFiles[0].contents]],
  ['/check.mjs', ['text/javascript', await read('examples/parts/check.mjs')]],
])
const css = [result.css, await read('dist/styles.css'), await read('dist/shell.css')]
for (const [name, file] of [
  ['Instrument Sans', process.env.EXAMPLE_FONT],
  ['Geist Mono', process.env.EXAMPLE_MONO],
]) {
  if (!file) continue
  const url = '/' + name.split(' ')[0] + '.woff2'
  assets.set(url, ['font/woff2', await readFile(file)])
  css.push(`@font-face{font-family:"${name}";src:url("${url}");font-weight:100 900;}`)
}
assets.set('/parts.css', ['text/css', css.join('\n')])
const header =
  '<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="icon" href="data:,">'
createServer((req, res) => {
  const { pathname, searchParams } = new URL(req.url, 'http://localhost')
  const mode = searchParams.get('mode') === 'dark' ? 'dark' : 'light'
  const [type, body] = assets.get(pathname) ?? [
    'text/html',
    pathname === '/check'
      ? header +
        '<title>Check page parts</title><pre>Running</pre><script type="module" src="/check.mjs"></script>'
      : header.replace('<html ', `<html data-ds-mode="${mode}" `) +
        '<title>Page parts</title><link rel="stylesheet" href="/parts.css"><body data-ds-surface="app"><div id="root"></div><script src="/parts.js"></script>',
  ]
  res.writeHead(200, { 'Content-Type': type, 'Cache-Control': 'no-store' })
  res.end(body)
}).listen(Number(process.env.PORT ?? 4113), '127.0.0.1', function () {
  console.log('Page parts at http://127.0.0.1:' + this.address().port)
})
