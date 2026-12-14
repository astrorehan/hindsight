import { memo, useState } from 'react'
import { Glyph } from '@/components/glyph'
import { Rise, Touch } from '@/components/motion'
import { StyleSheet, Text, View } from 'react-native'
import { Label, Muted, tap } from '@/components/ui'
import { colors, figureType, space } from '@/constants/theme'
import type { Snapshot } from '@/shared/types'
import { countCompact, hoursLabel, pct, usdCompact } from '@/lib/format'

export const SnapshotCard = memo(function SnapshotCard({
  s,
  title = 'Snapshot at seal',
  compact,
}: {
  s: Snapshot
  title?: string
  compact?: boolean
}) {
  const [expanded, setExpanded] = useState(!compact)
  const authOk = !s.mintAuthority && !s.freezeAuthority
  const items: [string, string, string?][] = [
    ['Liquidity', usdCompact(s.liquidityUsd)],
    ['FDV', usdCompact(s.fdvUsd)],
    ['Vol 24h', usdCompact(s.volume24hUsd)],
    ['1h change', pct(s.priceChangePct.h1, 1), (s.priceChangePct.h1 ?? 0) >= 0 ? colors.good : colors.bad],
    ['6h change', pct(s.priceChangePct.h6, 1), (s.priceChangePct.h6 ?? 0) >= 0 ? colors.good : colors.bad],
    ['Pool age', hoursLabel(s.pool?.ageHours ?? null)],
    ['Holders', countCompact(s.holders?.count ?? null)],
    [
      'Top 10 hold',
      s.holders?.top10Pct !== null && s.holders?.top10Pct !== undefined ? `${s.holders.top10Pct.toFixed(1)}%` : '—',
    ],
    ['GT score', s.gtScore !== null ? s.gtScore.toFixed(0) : '—'],
    ['Buys/sells 1h', s.txns1h ? `${s.txns1h.buys}/${s.txns1h.sells}` : '—'],
    ['Authorities', authOk ? 'revoked' : 'ACTIVE', authOk ? colors.good : colors.bad],
    ['Trending', s.trendingRank ? `#${s.trendingRank}` : 'no'],
  ]
  return (
    <View testID="snapshot-card" style={st.section}>
      <Touch
        style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingTop: 10, paddingBottom: 2 }}
        onPress={() => {
          tap()
          setExpanded(!expanded)
        }}
        accessibilityState={{ expanded }}
      >
        <Glyph name="focus" size={18} color={colors.info} />
        <Label style={{ flex: 1, color: colors.textDim, fontSize: 13, letterSpacing: 0 }}>{title}</Label>
        <Muted style={{ fontSize: 12 }}>{expanded ? 'CoinGecko' : 'Liq ' + usdCompact(s.liquidityUsd)}</Muted>
        <Glyph color={colors.info} name={expanded ? 'up' : 'down'} size={16} />
      </Touch>
      {expanded && (
        <Rise style={st.grid}>
          {items.map(([k, v, c]) => (
            <View key={k} style={st.gridItem}>
              <Muted style={{ fontSize: 11 }}>{k}</Muted>
              <Text style={[st.gridValue, c ? { color: c } : null]}>{v}</Text>
            </View>
          ))}
        </Rise>
      )}
    </View>
  )
})

const st = StyleSheet.create({
  section: { borderTopWidth: 1, borderColor: colors.border },
  grid: { paddingBottom: 14, flexDirection: 'row', flexWrap: 'wrap', rowGap: space.sm },
  gridItem: { width: '33.33%', gap: 1 },
  gridValue: { color: colors.text, ...figureType(14), fontVariant: ['tabular-nums'] },
})
