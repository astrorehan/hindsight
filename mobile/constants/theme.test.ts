import { describe, expect, it } from 'vitest'
import { facets, PALETTES } from './theme'

function luminance(hex: string) {
  const [r, g, b] = [1, 3, 5].map((start) => {
    const c = parseInt(hex.slice(start, start + 2), 16) / 255
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  })
  return r * 0.2126 + g * 0.7152 + b * 0.0722
}

function readable(light: string, dark: string) {
  const contrast = (luminance(light) + 0.05) / (luminance(dark) + 0.05)
  expect(contrast, `${light} against ${dark}`).toBeGreaterThanOrEqual(4.5)
}

for (const [name, p] of Object.entries(PALETTES)) {
  describe(name, () => {
    it('keeps text readable across surfaces and the brightest ends of gradients', () => {
      for (const bg of [p.bg, p.surface, p.surface2, p.sky, p.cardLight]) {
        for (const fg of [p.text, p.textDim, p.muted, p.faint, p.accent, p.info, p.good, p.gold, p.beat, p.bad]) {
          readable(fg, bg)
        }
      }
      for (const fill of [p.buttonLight, p.buttonDeep, p.accent, p.good, p.bad]) readable(fill, p.onAccent)
      readable(p.text, p.accentMid)
      readable(p.accent, p.accentDim)
    })

    it('uses distinct verdicts with AA contrast on badges and verdict cards', () => {
      expect(new Set([p.good, p.gold, p.beat, p.bad]).size).toBe(4)
      for (const [fg, bg] of [
        [p.good, p.goodDim],
        [p.gold, p.goldDim],
        [p.beat, p.beatDim],
        [p.bad, p.badDim],
        [p.info, p.infoDim],
      ]) {
        readable(fg, bg)
        readable(p.muted, bg)
      }
    })
  })
}

it('keeps the four diamond labels at AA contrast throughout the inner glow', () => {
  for (const { ink, glow, base } of Object.values(facets)) {
    readable(ink, glow)
    readable(ink, base)
  }
})
