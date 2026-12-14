import { describe, expect, it } from 'vitest'
import { duration, pct, shortAddr, usdCompact, usdPrice } from '@/lib/format'

describe('format', () => {
  it('formats tiny and large prices', () => {
    expect(usdPrice(0.00001813)).toBe('$0.00001813')
    expect(usdPrice(0.5)).toBe('$0.5000')
    expect(usdPrice(123.456)).toBe('$123.46')
    expect(usdPrice(null)).toBe('—')
  })
  it('formats compact usd, pct, durations, addresses', () => {
    expect(usdCompact(1_234_567)).toBe('$1.23M')
    expect(usdCompact(-2500)).toBe('-$2.5K')
    expect(pct(12.345)).toBe('+12.3%')
    expect(pct(-5)).toBe('-5.0%')
    expect(pct(7100.35)).toBe('+7,100%')
    expect(duration(3 * 3600 + 5 * 60)).toBe('3h 05m')
    expect(duration(50 * 3600)).toBe('2d 2h')
    expect(shortAddr('7cmjac2qNRQDjursDgkNbpsNAmW13warVghYpp2CCGk7')).toBe('7cmj…CGk7')
  })
})
