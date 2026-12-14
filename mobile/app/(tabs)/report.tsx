import { ViewportList } from '@/components/viewport'
import { Loadable } from '@/components/skeleton'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useQuery } from '@tanstack/react-query'
import { router } from 'expo-router'
import { memo, useMemo } from 'react'
import { Platform, StyleSheet, Text, View, useWindowDimensions } from 'react-native'
import {
  Attribution,
  Badge,
  Body,
  Button,
  Card,
  Status,
  Label,
  listContent,
  Col,
  Empty,
  ErrorBox,
  H1,
  H3,
  Muted,
  Row,
  Screen,
  SectionTitle,
  Stat,
  TokenAvatar,
  tap,
} from '@/components/ui'
import { Disclosure, Info } from '@/components/details'
import { Ring, CountUp, Segments } from '@/components/meter'
import { Landscape } from '@/components/observatory'
import { Glyph } from '@/components/glyph'
import { Rise, Touch } from '@/components/motion'
import { colors, displayType, figureType, numeric, radius, raised, space } from '@/constants/theme'
import type { Report, ReportPosition } from '@/shared/types'
import { reportQuery } from '@/lib/queries'
import { hoursLabel, pct, shortAddr, usdCompact } from '@/lib/format'
import { PUMP_GUARD_RULE } from '@/lib/insights'
import { actions, SOURCE_LABEL, useAppState } from '@/lib/store'

const positionKey = (p: ReportPosition) => p.mint

function renderPosition({ item, index }: { item: ReportPosition; index: number }) {
  return (
    <Rise index={index}>
      <PositionRow p={item} />
    </Rise>
  )
}

function addPumpRule() {
  actions.addRule(PUMP_GUARD_RULE)
  tap('success')
}

export default function ReportScreen() {
  const { bottom } = useSafeAreaInsets()
  const { width } = useWindowDimensions()
  const addr = useAppState((s) => s.session?.tradingAddress ?? null)
  const source = useAppState((s) => s.session?.tradingSource)
  const hasPumpRule = useAppState((s) => s.rules.some((r) => r.kind === 'pump_guard'))
  const q = useQuery(reportQuery(addr))

  const { data, error, refetch } = q
  const positions = useMemo(() => (error || !data?.tradeCount ? [] : data.positions.slice(0, 25)), [data, error])
  return (
    <Screen tab="report" scroll={false} testID="report-screen">
      <ViewportList
        removeClippedSubviews={Platform.OS === 'android'}
        maxToRenderPerBatch={4}
        contentContainerStyle={[listContent, { paddingBottom: 110 + bottom }]}
        showsVerticalScrollIndicator={false}
        refreshing={q.isRefetching}
        onRefresh={refetch}
        data={positions}
        initialNumToRender={3}
        windowSize={5}
        keyExtractor={positionKey}
        renderItem={renderPosition}
        ListHeaderComponent={
          <Col gap={20}>
            <Row style={{ justifyContent: 'space-between', flexWrap: 'wrap' }}>
              <Col gap={5} style={{ flex: 1 }}>
                <H1 style={displayType(Math.min(43, (width - 150) / 5.55))}>Report card</H1>
                <Muted>30 days · {shortAddr(addr, 5)}</Muted>
              </Col>
              {source && (
                <Status color={source === 'wallet' ? colors.good : colors.accent} label={SOURCE_LABEL[source]} />
              )}
            </Row>

            <Loadable layout="report" loading={q.isLoading}>
              {!addr ? (
                <Empty
                  title="No trading address yet"
                  body="Pick one in Profile to get your report."
                  action={<Button title="Open profile" variant="secondary" onPress={() => router.push('/profile')} />}
                />
              ) : q.error ? (
                <ErrorBox message={(q.error as Error).message} onRetry={refetch} />
              ) : q.data && q.data.tradeCount === 0 ? (
                <Empty
                  title="No trades in the last 30 days"
                  body="Try the demo wallet or write a paper thesis."
                  action={
                    <Col>
                      <Button title="Write a paper thesis" onPress={() => router.push('/new')} />
                      <Button
                        title="Change trading address"
                        variant="secondary"
                        onPress={() => router.push('/profile')}
                      />
                    </Col>
                  }
                />
              ) : q.data ? (
                <ReportBody report={q.data} hasPumpRule={hasPumpRule} onAddPumpRule={addPumpRule} />
              ) : null}
            </Loadable>
          </Col>
        }
        ListFooterComponent={
          <>
            {positions.length ? (
              <Muted style={{ textAlign: 'center', marginTop: 12 }}>Tap a token to start a paper thesis.</Muted>
            ) : null}
            <Attribution />
          </>
        }
      />
    </Screen>
  )
}

const ReportBody = memo(function ReportBody({
  report: r,
  hasPumpRule,
  onAddPumpRule,
}: {
  report: Report
  hasPumpRule: boolean
  onAddPumpRule: () => void
}) {
  const small = useWindowDimensions().width < 380
  // The win rate covers positions bought and sold inside the window, so the headline P&L uses the
  // same positions. CoinGecko's all-time figure stays as a footnote instead of sitting next to it.
  const windowRealized = r.positions.filter(
    (p) => p.realizedPnlUsd !== null && (p.status === 'closed' || p.status === 'partial'),
  )
  const lifetimePnl = r.lifetime?.realizedPnlUsd ?? null
  const pnl = windowRealized.length ? windowRealized.reduce((sum, p) => sum + p.realizedPnlUsd!, 0) : lifetimePnl
  const pnlNote = windowRealized.length
    ? `${r.windowDays} days${lifetimePnl !== null ? ` · all-time ${usdCompact(lifetimePnl)}` : ''}`
    : 'All-time · Solana'
  const chased = r.pumpChasing
  const chasingHurts =
    chased.chasedCount > 0 &&
    chased.chasedWinRatePct !== null &&
    (chased.otherWinRatePct === null || chased.chasedWinRatePct < chased.otherWinRatePct)

  const moves = r.positions.slice(0, 25).filter((p) => (p.leftOnTablePct ?? 0) > 5 || (p.pumpBeforeEntryPct ?? 0) >= 30)
  const sold = r.soldTooEarly
  const holds = r.disposition
  const winColor = r.winRate.pct === null ? colors.muted : r.winRate.pct >= 50 ? colors.good : colors.bad
  return (
    <Col gap={space.lg}>
      <View style={s.overview}>
        <Landscape />
        <Row gap={8} style={{ justifyContent: 'space-between' }}>
          <Col gap={5} style={{ flex: 1 }}>
            <Label style={{ fontSize: 11, letterSpacing: 1.1 }}>REALIZED P&amp;L</Label>
            <Text
              numberOfLines={1}
              adjustsFontSizeToFit
              style={[
                numeric(small ? 27 : 35),
                { color: pnl === null ? colors.text : pnl >= 0 ? colors.good : colors.bad },
              ]}
            >
              {usdCompact(pnl)}
            </Text>
            <Muted style={{ fontSize: 12 }}>{pnlNote}</Muted>
          </Col>
          <View style={s.dial}>
            <Ring size={small ? 108 : 126} color={winColor} fraction={(r.winRate.pct ?? 0) / 100} stroke={6}>
              {r.winRate.pct === null ? (
                <H3>—</H3>
              ) : (
                <CountUp value={Math.round(r.winRate.pct)} suffix="%" size={small ? 27 : 33} />
              )}
              <Label style={{ fontSize: 10, letterSpacing: 1 }}>WIN RATE</Label>
            </Ring>
          </View>
        </Row>
        <Row gap={18} style={{ marginTop: 2 }}>
          <H3 style={numeric(17)}>{r.tradeCount} trades</H3>
          <View style={{ height: 13, width: 1, backgroundColor: colors.divider }} />
          <H3 style={numeric(17)}>{r.tokenCount} tokens</H3>
        </Row>
        <Segments
          parts={[
            [r.winRate.wins, colors.good],
            [r.winRate.losses, colors.bad],
          ]}
          label={`${r.winRate.wins} won, ${r.winRate.losses} lost`}
        />
        <Row gap={12} style={{ justifyContent: 'space-between' }}>
          <Label>Closed positions</Label>
          <Row gap={6}>
            <View style={[s.dot, { backgroundColor: colors.good }]} />
            <Muted>{r.winRate.wins} won</Muted>
            <View style={[s.dot, { backgroundColor: colors.bad, marginLeft: 6 }]} />
            <Muted>{r.winRate.losses} lost</Muted>
          </Row>
        </Row>
      </View>

      <Card testID="report-headlines">
        <Row style={{ justifyContent: 'space-between' }}>
          <Row>
            <Glyph name="insights" color={colors.accent} />
            <H3>What stood out</H3>
          </Row>
          {(r.headlines.length > 0 || moves.length > 0) && (
            <Info title="Report highlights">
              {r.headlines.map((h, i) => (
                <Body key={i}>{h}</Body>
              ))}
              {moves.length > 0 && <H3>Price moves</H3>}
              {moves.map((p) => (
                <Row key={p.mint} style={{ justifyContent: 'space-between' }}>
                  <H3 numberOfLines={1} style={figureType(15)}>
                    ${p.symbol ?? '???'}
                  </H3>
                  <Col gap={2} style={{ alignItems: 'flex-end' }}>
                    {(p.pumpBeforeEntryPct ?? 0) >= 30 && <Muted>{pct(p.pumpBeforeEntryPct, 0)} before entry</Muted>}
                    {(p.leftOnTablePct ?? 0) > 5 && <Muted>{pct(p.leftOnTablePct, 0)} after exit</Muted>}
                  </Col>
                </Row>
              ))}
            </Info>
          )}
        </Row>
        <Disclosure
          icon="clock"
          title="Holding time"
          summary={
            holds.ratio === null
              ? 'Limited data'
              : holds.ratio > 1.2
                ? `${holds.ratio.toFixed(1)}× longer on losses`
                : holds.ratio < 0.8
                  ? 'Shorter on losses'
                  : 'Similar on both'
          }
        >
          <Muted>Median time from first buy to last sale.</Muted>
          <Row>
            <Stat label="WINNERS" value={hoursLabel(holds.winnerMedianHoldHours)} color={colors.good} />
            <Stat label="LOSERS" value={hoursLabel(holds.loserMedianHoldHours)} color={colors.bad} />
          </Row>
        </Disclosure>
        <Disclosure
          icon="trend"
          title="After selling"
          summary={
            sold.medianLeftOnTablePct === null ? 'Limited data' : `${pct(sold.medianLeftOnTablePct, 0)} median peak`
          }
        >
          <Muted>Highest price within 24 hours of your exit, compared with your sale price.</Muted>
          <Row>
            <Stat label="MEDIAN GAIN" value={pct(sold.medianLeftOnTablePct, 0)} />
            <Stat label="DOUBLED" value={`${sold.doubledAfterSell} of ${sold.measured}`} />
          </Row>
        </Disclosure>
        <Disclosure
          icon="activity"
          title="Chasing rallies"
          summary={chased.measured ? `${chased.chasedCount} of ${chased.measured} entries` : 'Limited data'}
        >
          <Muted>Win rates for buys after a 30% rise in six hours versus other buys.</Muted>
          <Row>
            <Stat
              label="AFTER A RALLY"
              value={chased.chasedWinRatePct !== null ? `${Math.round(chased.chasedWinRatePct)}%` : '—'}
              color={chasingHurts ? colors.bad : undefined}
            />
            <Stat
              label="OTHER BUYS"
              value={chased.otherWinRatePct !== null ? `${Math.round(chased.otherWinRatePct)}%` : '—'}
            />
          </Row>
        </Disclosure>
        {chasingHurts ? (
          hasPumpRule ? (
            <Muted style={{ color: colors.good }}>✓ Rally reminders on</Muted>
          ) : (
            <Button
              title="Warn me before chasing a rally"
              variant="secondary"
              size="md"
              onPress={onAddPumpRule}
              testID="add-pump-rule"
            />
          )
        ) : null}
      </Card>

      <SectionTitle
        title={`Positions (${r.positions.length})`}
        right={r.truncated ? <Muted>first 900 trades</Muted> : undefined}
      />
    </Col>
  )
})

const STATUS_LABEL: Record<ReportPosition['status'], string> = {
  closed: 'CLOSED',
  partial: 'PARTIAL',
  open: 'OPEN',
  sell_only: 'SOLD',
}

const PositionRow = memo(function PositionRow({ p }: { p: ReportPosition }) {
  const pnl = p.realizedPnlUsd
  return (
    <Touch style={s.row} onPress={() => router.push({ pathname: '/compose', params: { mint: p.mint } })}>
      <TokenAvatar uri={p.image} symbol={p.symbol} size={39} />
      <Col gap={2} style={{ flex: 1 }}>
        <Row gap={6}>
          <Text numberOfLines={1} style={s.sym}>
            ${p.symbol ?? '???'}
          </Text>
          <Badge label={STATUS_LABEL[p.status]} />
        </Row>
        <Muted style={{ fontSize: 12 }}>
          {p.buys}B/{p.sells}S · held {hoursLabel(p.holdHours)}
        </Muted>
      </Col>
      <Text style={[s.pnl, { color: pnl === null ? colors.muted : pnl >= 0 ? colors.good : colors.bad }]}>
        {usdCompact(pnl)}
      </Text>
    </Touch>
  )
})

const s = StyleSheet.create({
  dial: { padding: 3, backgroundColor: '#101215E3', borderRadius: 90, borderWidth: 1, borderColor: '#FFF6D849' },
  overview: {
    ...raised,
    borderRadius: radius.xl,
    padding: 20,
    overflow: 'hidden',
    gap: 10,
  },

  dot: { width: 7, height: 7, borderRadius: 4 },
  row: {
    ...raised,
    borderRadius: 18,
    marginTop: 9,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    padding: space.md,
  },
  sym: { color: colors.text, ...figureType(16), flexShrink: 1 },
  pnl: { ...figureType(15), fontVariant: ['tabular-nums'] },
})
