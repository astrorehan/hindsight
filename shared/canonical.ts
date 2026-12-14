// Canonical serialization of a thesis, so the app and the API hash exactly the same bytes.
// The SHA-256 of `canonicalThesisPayload(...)` is what goes on-chain in the memo
// `hindsight:v1:<hex>`; anyone holding the thesis JSON can recompute it.

import type { Thesis } from './types'

export const MEMO_PREFIX = 'hindsight:v1:'
export const MEMO_RE = /^hindsight:v1:[0-9a-f]{64}$/

/** JSON.stringify with sorted object keys and no undefined values. */
export function canonicalize(value: unknown): string {
  if (value === null || typeof value !== 'object') {
    if (typeof value === 'number' && !Number.isFinite(value)) return 'null'
    return JSON.stringify(value) ?? 'null'
  }
  if (Array.isArray(value)) {
    return '[' + value.map((v) => (v === undefined ? 'null' : canonicalize(v))).join(',') + ']'
  }
  const obj = value as Record<string, unknown>
  const keys = Object.keys(obj)
    .filter((k) => obj[k] !== undefined)
    .sort()
  return '{' + keys.map((k) => JSON.stringify(k) + ':' + canonicalize(obj[k])).join(',') + '}'
}

export type HashableThesis = Pick<
  Thesis,
  | 'v'
  | 'id'
  | 'owner'
  | 'tradingAddress'
  | 'mode'
  | 'mint'
  | 'createdAt'
  | 'entry'
  | 'reasons'
  | 'conviction'
  | 'targetPct'
  | 'stopPct'
  | 'horizon'
  | 'note'
  | 'snapshot'
>

/** The exact fields that are sealed. Grade and seal are excluded (they come later). */
export function canonicalThesisPayload(t: HashableThesis): string {
  return canonicalize({
    v: t.v,
    id: t.id,
    owner: t.owner,
    tradingAddress: t.tradingAddress,
    mode: t.mode,
    mint: t.mint,
    createdAt: t.createdAt,
    entry: t.entry,
    reasons: [...t.reasons].sort(),
    conviction: t.conviction,
    targetPct: t.targetPct,
    stopPct: t.stopPct,
    horizon: t.horizon,
    note: t.note,
    snapshot: t.snapshot,
  })
}

export function memoForHash(hashHex: string): string {
  return MEMO_PREFIX + hashHex
}

export function hashFromMemo(memo: string | null | undefined): string | null {
  if (!memo) return null
  // jsonParsed memos can come back wrapped, e.g. "[45] hindsight:v1:..." in logs; be lenient.
  const m = memo.match(/hindsight:v1:([0-9a-f]{64})/)
  return m ? m[1] : null
}
