import { mkdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { ARCHWAY_V3_PAPER_EXPORTS } from '../dist/tokens.js'

const distTokens = join(import.meta.dirname, '..', 'dist', 'tokens')
await mkdir(distTokens, { recursive: true })

for (const [preset, modes] of Object.entries(ARCHWAY_V3_PAPER_EXPORTS)) {
  for (const [mode, payload] of Object.entries(modes)) {
    await writeFile(
      join(distTokens, `${preset}.${mode}.json`),
      JSON.stringify(payload, null, 2) + '\n'
    )
  }
}
