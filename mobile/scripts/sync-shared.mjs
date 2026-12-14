// Copies the dependency-free contracts in ../shared into ./shared so the app bundle (Metro, EAS Build)
// never reaches outside this folder. Edit the files in ../shared, then run `npm run sync-shared`.
import { copyFileSync, existsSync, readdirSync, readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))
const src = join(here, '..', '..', 'shared')
const dst = join(here, '..', 'shared')
const check = process.argv.includes('--check')

if (!existsSync(src)) {
  // Building from an archive that only contains mobile/ (e.g. EAS): the copies are already committed.
  console.log('sync-shared: ../shared not found, using the committed copies')
  process.exit(0)
}

let drift = 0
for (const f of readdirSync(src).filter((n) => n.endsWith('.ts'))) {
  const a = readFileSync(join(src, f), 'utf8')
  const b = existsSync(join(dst, f)) ? readFileSync(join(dst, f), 'utf8') : null
  if (a === b) continue
  drift++
  if (check) console.error(`sync-shared: shared/${f} is out of date`)
  else copyFileSync(join(src, f), join(dst, f))
}
if (check && drift) process.exit(1)
console.log(check ? 'sync-shared: up to date' : `sync-shared: ${drift} file(s) copied`)
