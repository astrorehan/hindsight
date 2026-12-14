import { describe, expect, it } from 'vitest'
import { sampleSeries } from './chart'

describe('price chart', () => {
  const series = Array.from({ length: 1000 }, (_, t) => ({ t, c: t === 3 ? 9 : t === 4 ? 1 : 5 }))
  it('leaves short paths alone', () => {
    expect(sampleSeries(series, 1000)).toBe(series)
  })
  it('preserves endpoints and spikes in time order within the pixel budget', () => {
    const result = sampleSeries(series, 199)
    expect(result.length).toBeLessThanOrEqual(199)
    expect(result.slice(0, 3)).toEqual([series[0], series[3], series[4]])
    expect(result.at(-1)).toBe(series.at(-1))
    expect(result.every((p, i) => !i || result[i - 1].t < p.t)).toBe(true)
  })
  it('handles sparse windows and flat prices', () => {
    const sparse = [{ t: 0, c: 2 }, ...series.slice(12, 34), { t: 9000, c: 2 }]
    expect(sampleSeries(sparse, 14)).toEqual([sparse[0], sparse[1], sparse.at(-1)])
  })
})
