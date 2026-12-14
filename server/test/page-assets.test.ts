import { createHash } from 'node:crypto'
import { describe, expect, it } from 'vitest'
import { createApp } from '../src/app'
import { pageAssets } from '../src/page-assets'

describe('public pages', () => {
  const app = createApp()

  it.each(['/', '/privacy', '/terms', '/v/' + 'a'.repeat(88)])('keeps %s small and reuses the artwork', async (path) => {
    const response = await app.request(path)
    expect(response.status).toBe(200)
    const html = await response.text()
    expect(Buffer.byteLength(html)).toBeLessThan(path === '/' ? 60_000 : 40_000)
    expect(html).not.toContain(';base64,')
    expect(html).toContain(pageAssets.sky.path)
    expect(html).toContain(pageAssets.mark.path)
    expect(html).toContain(pageAssets.display.path)
    expect(html).toContain(pageAssets.body.path)
    if (path === '/') {
      expect(html).toContain(pageAssets.phone.path)
      expect(html).toContain(pageAssets.pip.path)
      expect(html).toContain('loading="lazy"')
    }
  })

  it('serves each versioned asset with its original bytes, type and a one-year immutable lifetime', async () => {
    for (const asset of Object.values(pageAssets)) {
      const response = await app.request(asset.path)
      expect(response.status).toBe(200)
      expect(response.headers.get('cache-control')).toBe('public, max-age=31536000, immutable')
      expect(response.headers.get('content-type')).toBe(asset.type)
      const bytes = Buffer.from(await response.arrayBuffer())
      expect(bytes.equals(asset.bytes)).toBe(true)
      expect(asset.path).toContain(createHash('sha256').update(bytes).digest('hex').slice(0, 16))
    }
    expect((await app.request('/art/obsolete/observatory.webp')).status).toBe(404)
  })
})
