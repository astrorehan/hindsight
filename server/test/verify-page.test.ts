import { describe, expect, it } from 'vitest'
import { canonicalThesisPayload } from '../../shared/canonical'
import { verifyPage } from '../src/pages'

// The proof page re-implements canonicalization in browser JS; it must produce the same bytes.
describe('verify page', () => {
  const html = verifyPage('5xcYcEHvf9bDfy8ukVwv4ZGQ2RBARSJpc2Vrtu7BS4mVjBJiB66EYVESWSLP91EJvEyv7hTJknZpJf5DdA96pnNE', {}, {})
  const canonSrc = html.match(/function canon\(v\)\{[\s\S]*?\n(?=function payload)/)![0]
  const payloadSrc = html.match(/function payload\(t\)\{.*\}/)![0]
  const payload = new Function(`${canonSrc}\n${payloadSrc}\nreturn payload`)() as (t: unknown) => string

  it('matches the shared canonical payload byte for byte', () => {
    const t = {
      v: 1 as const,
      id: 'abc',
      owner: '71VHaVmr8fdUEBEuz9XSiqtgtEiCD74dTcdFpizouE9g',
      tradingAddress: null,
      mode: 'paper' as const,
      mint: 'NV2RYH954cTJ3ckFUpvfqaQXU4ARqqDH3562nFSpump',
      createdAt: '2026-12-12T10:00:30.000Z',
      entry: { time: '2026-12-12T10:00:00.000Z', priceUsd: 0.000123, source: 'snapshot' as const, txHash: null },
      reasons: ['momentum', 'holders_growing'],
      conviction: 4 as const,
      targetPct: 50,
      stopPct: 25,
      horizon: '4h' as const,
      note: 'ünïcode “quotes” and \\ backslash',
      snapshot: null,
      symbol: 'PUNCH',
    }
    expect(payload(t)).toBe(canonicalThesisPayload(t))
  })

  it('never interpolates thesis data into HTML', () => {
    expect(html).not.toContain('innerHTML')
  })
})
