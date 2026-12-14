import { createHash } from 'node:crypto'
import { describe, expect, it } from 'vitest'
import { canonicalThesisPayload } from '@/shared/canonical'
import type { Grade } from '@/shared/types'
import { fixture } from '@/lib/test-fixtures'
import { isPreOutcome, thesisHash, thesisMemo, thesisStage, verifyMemoMatches } from '@/lib/thesis'

describe('thesis hashing', () => {
  it('matches node:crypto over the same canonical payload (server parity)', () => {
    const t = fixture()
    const expected = createHash('sha256').update(canonicalThesisPayload(t), 'utf8').digest('hex')
    expect(thesisHash(t)).toBe(expected)
    expect(thesisMemo(t)).toBe(`hindsight:v1:${expected}`)
  })

  it('ignores reason order, grade and seal', () => {
    const a = fixture()
    const b = fixture({
      reasons: ['holders_growing', 'momentum'],
      seal: { signature: 'x', sealedAt: 'y', memo: 'z', method: 'transaction' },
      grade: { status: 'final' } as Grade,
    })
    expect(thesisHash(a)).toBe(thesisHash(b))
  })

  it('changes when anything sealed changes', () => {
    expect(thesisHash(fixture())).not.toBe(thesisHash(fixture({ targetPct: 51 })))
    expect(thesisHash(fixture())).not.toBe(thesisHash(fixture({ note: 'edited later' })))
  })

  it('verifies memos', () => {
    const t = fixture()
    expect(verifyMemoMatches(t, thesisMemo(t))).toBe(true)
    expect(verifyMemoMatches(t, `[45] ${thesisMemo(t)}`)).toBe(true)
    expect(verifyMemoMatches(fixture({ conviction: 1 }), thesisMemo(t))).toBe(false)
  })
})

describe('thesis lifecycle', () => {
  it('labels late writes', () => {
    expect(isPreOutcome(fixture())).toBe(true)
    expect(isPreOutcome(fixture({ mode: 'trade', createdAt: '2026-12-12T10:20:00.000Z' }))).toBe(false)
    expect(isPreOutcome(fixture({ mode: 'retro' }))).toBe(false)
  })

  it('moves from live to ready to graded', () => {
    const sealed = fixture({ seal: { signature: 's', sealedAt: 'x', memo: 'm', method: 'transaction' } })
    const entry = Date.parse(sealed.entry.time)
    expect(thesisStage(fixture(), entry)).toBe('unsealed')
    expect(thesisStage(sealed, entry + 3600_000)).toBe('live')
    expect(thesisStage(sealed, entry + 4 * 3600_000 + 121_000)).toBe('ready')
    expect(thesisStage({ ...sealed, grade: { status: 'final' } as Grade }, entry)).toBe('graded')
  })
})
