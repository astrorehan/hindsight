import { describe, expect, it } from 'vitest'
import { CLUSTER_NAME } from '../../shared/cluster'
import { QUADRANT_COPY } from '../../shared/reasons'
import { config } from '../src/config'
import { pageAssets } from '../src/page-assets'
import { landingPage, privacyPage, termsPage, verifyPage } from '../src/pages'

describe('public page interactions', () => {
  const html = landingPage()

  it('offers a local example and reserves the old screenshot for the script-free fallback', () => {
    expect(Buffer.byteLength(html)).toBeLessThan(45_000)
    expect(html).toContain(CLUSTER_NAME[config.sealCluster])
    expect(html).toContain('$PIP · Example')
    expect(html.replace(/<noscript>[\s\S]*?<\/noscript>/g, '')).not.toContain(pageAssets.phone.path)
    expect(html).not.toContain('fetch(')
  })

  it('grades both return signs for zero, half and all reasons held', () => {
    const choices = [...html.matchAll(/data-win="(\w+)" data-loss="(\w+)"[^>]*>(\d) of 2/g)]
    expect(choices.map(([, win, loss, held]) => [held, win, loss])).toEqual([
      ['0', 'luck', 'mistake'],
      ['1', 'skill', 'bad_beat'],
      ['2', 'skill', 'bad_beat'],
    ])
    for (const [, win, loss] of choices) {
      for (const verdict of [win, loss]) {
        expect(html).toContain(`value="${verdict}" data-line="${QUADRANT_COPY[verdict].line}"`)
      }
    }
  })

  it('shares one decorative scrollbar across pages and keeps demo code out of documents', () => {
    const documents = [termsPage(), privacyPage(), verifyPage('a'.repeat(88), {}, {})]
    for (const page of [html, ...documents]) {
      expect(page.match(/id="rail" aria-hidden="true"/g)).toHaveLength(1)
    }
    for (const page of documents) expect(page).not.toContain('class="demo"')
  })
})
