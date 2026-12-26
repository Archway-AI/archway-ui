import { build } from 'esbuild'
import { mkdir, readdir, readFile, rm, writeFile } from 'node:fs/promises'
import { execFileSync } from 'node:child_process'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

export async function buildUi(root) {
  const dist = join(root, 'dist')
  await rm(dist, { recursive: true, force: true })
  await mkdir(join(dist, 'tokens'), { recursive: true })

  const entries = (await readdir(join(root, 'src')))
    .filter((name) => /\.tsx?$/.test(name) && name !== 'persistence.ts')
    .map((name) => join(root, 'src', name))

  await build({
    entryPoints: entries,
    outdir: dist,
    format: 'esm',
    target: 'es2022',
    jsx: 'automatic',
    bundle: false,
    platform: 'neutral',
  })

  // Keep persistence.js as clean, zero-import `export const ...` statements ending with `;`
  // so build-time pre-paint asset extractors appending `({...})` never hit JS ASI pitfalls.
  const persistenceSrc = (await readFile(join(root, 'src', 'persistence.ts'), 'utf8')).trimEnd()
  await writeFile(
    join(dist, 'persistence.js'),
    persistenceSrc.endsWith(';') ? `${persistenceSrc}\n` : `${persistenceSrc};\n`
  )

  execFileSync('pnpm', ['exec', 'tsc', '--outDir', dist], {
    cwd: root,
    stdio: 'inherit',
  })

  // Keep the existing CSS entry points self-contained for apps that inline them.
  const parts = ['page.css', 'data-table.css', 'forms.css', 'display.css']
  for (const name of ['styles.css', 'shell.css', 'tailwind.css']) {
    const sources = name === 'styles.css' ? [name, ...parts] : [name]
    const css = await Promise.all(
      sources.map((file) => readFile(join(root, 'styles', file), 'utf8'))
    )
    await writeFile(join(dist, name), css.join('\n'))
  }

  // Emit Paper-compatible token JSON via static ESM import helper (no dynamic import or require).
  execFileSync(process.execPath, [join(root, 'scripts', 'emit-tokens.mjs')], {
    cwd: root,
    stdio: 'inherit',
  })
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  await buildUi(process.cwd())
}
