// The reason chips a trader can pick when writing a thesis, and what Hindsight checks for each.
// `kind` says what the validator looks at:
//  - premise: was the stated fact true when you bought? (checked against data at entry time)
//  - follow_through: did the thing you expected keep happening during the horizon?
//  - none: cannot be verified from market data, graded on outcome only.

export interface ReasonDef {
  id: string
  label: string
  kind: 'premise' | 'follow_through' | 'none'
  check: string
}

export const REASONS: ReasonDef[] = [
  {
    id: 'holders_growing',
    label: 'Holders are growing',
    kind: 'follow_through',
    check: 'Holder count from your entry to the end of the horizon (GeckoTerminal holders chart).',
  },
  {
    id: 'liquidity_solid',
    label: 'Liquidity looks solid',
    kind: 'follow_through',
    check: 'Liquidity removed from the top pool during the horizon (pool liquidity events).',
  },
  {
    id: 'momentum',
    label: 'Volume is ramping',
    kind: 'follow_through',
    check: 'Trading volume after your entry vs. the same span before it (token OHLCV).',
  },
  {
    id: 'clean_token',
    label: 'Clean token',
    kind: 'premise',
    check: 'Mint and freeze authority revoked, top 10 holders under 50%, GeckoTerminal score 50+.',
  },
  {
    id: 'dip_buy',
    label: 'Buying the dip',
    kind: 'premise',
    check: 'Price was down 15% or more in the 24h before your entry (token OHLCV).',
  },
  {
    id: 'early',
    label: 'Early to a new launch',
    kind: 'premise',
    check: 'The top pool was younger than 24h when you entered.',
  },
  {
    id: 'trending',
    label: "It's trending",
    kind: 'premise',
    check: "Token was in GeckoTerminal's Solana trending pools when you sealed.",
  },
  {
    id: 'kol_call',
    label: 'KOL / friend call',
    kind: 'none',
    check: 'Not verifiable from market data. Graded on outcome only.',
  },
  {
    id: 'gut_feeling',
    label: 'Gut feeling / FOMO',
    kind: 'none',
    check: 'Not verifiable from market data. Graded on outcome only.',
  },
]

export const REASON_BY_ID: Record<string, ReasonDef> = Object.fromEntries(REASONS.map((r) => [r.id, r]))

export const MAX_REASONS = 3

export const QUADRANT_COPY: Record<string, { title: string; line: string }> = {
  skill: { title: 'Skill', line: 'Your reasons held up and the trade worked.' },
  luck: { title: 'Luck', line: 'It worked, but not for the reasons you wrote down.' },
  bad_beat: { title: 'Bad beat', line: 'Your reasons held up, the market still went against you.' },
  mistake: { title: 'Mistake', line: 'Your reasons failed and so did the trade.' },
  unverified_win: { title: 'Unverified win', line: 'Profitable, but none of your reasons can be checked.' },
  unverified_loss: { title: 'Unverified loss', line: 'Lost, and none of your reasons can be checked.' },
}
