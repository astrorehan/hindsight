// Thesis helpers: hashing (must match the server byte for byte), lifecycle and labels.
import { sha256 } from '@noble/hashes/sha2.js'
import { bytesToHex, utf8ToBytes } from '@noble/hashes/utils.js'
import { canonicalThesisPayload, hashFromMemo, memoForHash, type HashableThesis } from '@/shared/canonical'
import { HORIZON_SECONDS, type GradeRequest, type Horizon, type Thesis } from '@/shared/types'

export function thesisHash(t: HashableThesis): string {
  return bytesToHex(sha256(utf8ToBytes(canonicalThesisPayload(t))))
}

export function thesisMemo(t: HashableThesis): string {
  return memoForHash(thesisHash(t))
}

/** A thesis written more than this long after the buy is labelled as written in hindsight. */
export const LATE_WRITE_SECONDS = 15 * 60

export function writeDelaySeconds(t: Pick<Thesis, 'createdAt' | 'entry'>): number {
  return Math.max(0, (Date.parse(t.createdAt) - Date.parse(t.entry.time)) / 1000)
}

/** Only theses sealed before the outcome count towards Skill / Luck statistics. */
export function isPreOutcome(t: Pick<Thesis, 'mode' | 'createdAt' | 'entry'>): boolean {
  return t.mode !== 'retro' && writeDelaySeconds(t) <= LATE_WRITE_SECONDS
}

export function horizonEndMs(t: Pick<Thesis, 'entry' | 'horizon'>): number {
  return Date.parse(t.entry.time) + HORIZON_SECONDS[t.horizon] * 1000
}

export type ThesisStage = 'unsealed' | 'live' | 'ready' | 'graded' | 'no_data'

export function thesisStage(t: Thesis, now = Date.now()): ThesisStage {
  if (!t.seal) return 'unsealed'
  if (t.grade?.status === 'final') return 'graded'
  if (t.grade?.status === 'insufficient_data' && now > horizonEndMs(t) + 10 * 60_000) return 'no_data'
  return now >= horizonEndMs(t) + 120_000 ? 'ready' : 'live'
}

export function gradeRequestFor(t: Thesis): GradeRequest {
  return {
    mint: t.mint,
    mode: t.mode,
    entry: t.entry,
    reasons: t.reasons,
    targetPct: t.targetPct,
    stopPct: t.stopPct,
    horizon: t.horizon,
    snapshot: t.snapshot,
  }
}

export function verifyMemoMatches(t: HashableThesis, memo: string | null): boolean {
  return hashFromMemo(memo) === thesisHash(t)
}

export const HORIZONS: { id: Horizon; label: string; long: string }[] = [
  { id: '15m', label: '15m', long: '15 minutes' },
  { id: '1h', label: '1h', long: '1 hour' },
  { id: '4h', label: '4h', long: '4 hours' },
  { id: '24h', label: '24h', long: '24 hours' },
  { id: '7d', label: '7d', long: '7 days' },
]

export const MODE_LABEL: Record<Thesis['mode'], string> = {
  paper: 'Paper thesis',
  trade: 'Real buy',
  retro: 'Written after the buy',
}
