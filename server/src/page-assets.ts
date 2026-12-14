// The API ships as a single JS file. Decode its generated assets once at startup,
// and give each file an immutable URL based on the bytes the browser receives.
import { createHash } from 'node:crypto'
import * as art from './site-art'

function asset(name: string, type: string, source: string) {
  const bytes = source.startsWith('data:')
    ? Buffer.from(source.slice(source.indexOf(',') + 1), 'base64')
    : Buffer.from(source)
  const hash = createHash('sha256').update(bytes).digest('hex').slice(0, 16)
  return { path: `/art/${hash}/${name}`, type, bytes }
}

export const pageAssets = {
  sky: asset('observatory.webp', 'image/webp', art.sky),
  display: asset('bricolage-extrabold.ttf', 'font/ttf', art.display),
  body: asset('dm-sans.ttf', 'font/ttf', art.body),
  phone: asset('graded.webp', 'image/webp', art.phone),
  mark: asset('mark.svg', 'image/svg+xml', art.mark.replace('<svg ', '<svg id="mark" ')),
  pip: asset('pip.svg', 'image/svg+xml', art.pip),
}
