import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import {
  cpSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import test from 'node:test'

const ROOT = resolve(import.meta.dirname, '..')
const QUICKSTART_DIR = resolve(ROOT, 'examples/quickstart')

test('examples/quickstart/demo.mjs executes end-to-end against built @archwayai/ui exports', () => {
  const sandbox = mkdtempSync(join(tmpdir(), 'archway-ui-quickstart-'))
  try {
    cpSync(QUICKSTART_DIR, sandbox, { recursive: true })
    const uiPkgDir = join(sandbox, 'node_modules', '@archwayai', 'ui')
    mkdirSync(uiPkgDir, { recursive: true })
    const manifest = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8'))
    writeFileSync(join(uiPkgDir, 'package.json'), JSON.stringify(manifest, null, 2))
    symlinkSync(join(ROOT, 'dist'), join(uiPkgDir, 'dist'), 'dir')
    for (const dep of [
      'react',
      'react-dom',
      'lucide-react',
      'clsx',
      'tailwind-merge',
      'radix-ui',
    ]) {
      symlinkSync(join(ROOT, 'node_modules', dep), join(sandbox, 'node_modules', dep), 'dir')
    }
    const raw = execFileSync(process.execPath, [join(sandbox, 'demo.mjs')], {
      cwd: sandbox,
      encoding: 'utf8',
    })
    const result = JSON.parse(raw)
    assert.match(result.cspHeader, /sha256-/)
    assert.equal(result.prePaintScriptsCount, 2)
    assert.equal(result.hasDecisionCard, true)
    assert.equal(result.omittedEvidenceHasNoImg, true)
    assert.equal(result.hasReadOnlyExecutiveList, true)
    assert.equal(result.hasBrandMark, true)
  } finally {
    rmSync(sandbox, { recursive: true, force: true })
  }
})
