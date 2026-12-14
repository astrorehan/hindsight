import { ViewportList, useVisible } from '@/components/viewport'
import { Loadable } from '@/components/skeleton'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useQuery } from '@tanstack/react-query'
import { router, useFocusEffect, useNavigation } from 'expo-router'
import { createContext, useContext, memo, useCallback, useMemo, useState } from 'react'
import { Platform, StyleSheet, View, useWindowDimensions } from 'react-native'
import { useToast } from '@/components/toast'
import { useTimeLabel } from '@/components/clock'
import { Info } from '@/components/details'
import { Glyph } from '@/components/glyph'
import { Rise, Touch } from '@/components/motion'
import {
  Attribution,
  Badge,
  Body,
  Button,
  Col,
  Empty,
  CardLight,
  ErrorBox,
  Status,
  H1,
  H3,
  Muted,
  Row,
  Screen,
  SectionTitle,
  TokenAvatar,
  Wordmark,
  listContent,
  tap,
} from '@/components/ui'
import { colors, figureType, numeric, font, raised, QUADRANT_STYLE, space } from '@/constants/theme'
import { QUADRANT_COPY } from '@/shared/reasons'
import type { Thesis, WalletTrade } from '@/shared/types'
import { tradesQuery } from '@/lib/queries'
import { duration, pct, shortAddr, timeAgo, usdCompact, usdPrice } from '@/lib/format'
import { actions, useAppState } from '@/lib/store'
import { horizonEndMs, thesisStage } from '@/lib/thesis'

type JournalItem = { key: string; title: string; empty?: boolean } | { key: string; t: Thesis }

// A deep link to Report can put Journal in the back stack immediately.
// Keep that navigation history, but wait for the first visit to build the list.
export default function JournalScreen() {
  const navigation = useNavigation()
  const [visited, setVisited] = useState(() => navigation.isFocused())
  useFocusEffect(
    useCallback(() => {
      if (!visited) setVisited(true)
    }, [visited]),
  )
  return visited ? <Journal /> : null
}

const itemKey = (item: JournalItem) => item.key

function Journal() {
  const { bottom } = useSafeAreaInsets()
  const addr = useAppState((s) => s.session?.tradingAddress ?? null)
  const owner = useAppState((s) => s.session?.owner)
  const demo = useAppState((s) => s.session?.tradingSource === 'demo')
  const theses = useAppState((s) => s.theses)
  const dismissedTrades = useAppState((s) => s.dismissedTrades)
  const mine = useMemo(() => theses.filter((t) => t.owner === owner), [theses, owner])
  const trades = useQuery(tradesQuery(addr))

  const { refetch } = trades
  const inbox = useMemo(() => {
    const journaled = new Set(mine.map((t) => t.entry.txHash).filter(Boolean))
    const skipped = new Set(dismissedTrades)
    const buys = (trades.data?.trades ?? []).filter(
      (t) => t.side === 'buy' && !journaled.has(t.txHash) && !skipped.has(t.id) && t.priceUsd,
    )
    buys.sort((a, b) => Date.parse(b.time) - Date.parse(a.time))
    return buys.slice(0, 6)
  }, [trades.data, mine, dismissedTrades])

  // Live and ready share a section. Only an insufficient grade can move to
  // another section with the passage of time alone.
  const pending = useMemo(() => mine.filter((t) => t.grade?.status === 'insufficient_data'), [mine])
  const expired = useTimeLabel(() => pending.filter((t) => thesisStage(t) === 'no_data').length, !!pending.length)
  const { data, gradedCount, sealed } = useMemo(() => {
    const data: JournalItem[] = []
    const live: Thesis[] = [],
      graded: Thesis[] = [],
      drafts: Thesis[] = []
    for (const t of mine) {
      const stage = thesisStage(t)
      if (stage === 'unsealed') drafts.push(t)
      else if (stage === 'graded' || stage === 'no_data') graded.push(t)
      else live.push(t)
    }
    function section(title: string, group: Thesis[]) {
      data.push({ key: title, title, empty: !group.length })
      for (const t of group) data.push({ key: t.id, t })
    }
    if (drafts.length) section('Not sealed yet', drafts)
    section(`Live (${live.length})`, live)
    if (graded.length) section(`Graded (${graded.length})`, graded)
    return { data, gradedCount: graded.length, sealed: mine.length - drafts.length }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mine, expired])

  return (
    <Screen tab="journal" scroll={false} testID="journal-screen">
      <ViewportList
        removeClippedSubviews={Platform.OS === 'android'}
        maxToRenderPerBatch={4}
        data={data}
        keyExtractor={itemKey}
        initialNumToRender={4}
        windowSize={5}
        contentContainerStyle={[listContent, { paddingBottom: 110 + bottom }]}
        showsVerticalScrollIndicator={false}
        refreshing={trades.isRefetching}
        onRefresh={refetch}
        ListHeaderComponent={
          <Col gap={10}>
            <Row style={{ justifyContent: 'space-between' }}>
              <Wordmark small />
              <Button
                title="New thesis"
                icon={<Glyph name="plus" color={colors.onAccent} size={17} />}
                size="sm"
                onPress={() => router.push('/new')}
                testID="new-thesis"
              />
            </Row>
            <Col gap={2}>
              <Row style={{ justifyContent: 'space-between' }}>
                <H1>Journal</H1>
                {demo && (
                  <Info badge title="Demo wallet" label="Demo wallet">
                    <Body>These buys belong to a public trader. Tap one to practice writing a thesis.</Body>
                    <Muted>Demo buys get a grade but don’t count toward your skill stats.</Muted>
                  </Info>
                )}
              </Row>
              {mine.length > 0 && (
                <Muted>
                  {sealed} sealed · {gradedCount} graded
                </Muted>
              )}
            </Col>
            <SectionTitle title="Unlogged buys" right={addr ? <Muted>{shortAddr(addr)} · 7d</Muted> : undefined} />
            <Loadable layout="buys" loading={trades.isLoading}>
              {!addr ? (
                <Muted>Add a trading address in Profile to catch your buys here.</Muted>
              ) : trades.error ? (
                <ErrorBox message={(trades.error as Error).message} onRetry={refetch} />
              ) : inbox.length === 0 ? (
                <Muted>No unlogged buys in the last 7 days.</Muted>
              ) : (
                <Inbox rows={inbox} />
              )}
            </Loadable>
          </Col>
        }
        renderItem={renderJournalItem}
        ListFooterComponent={<Attribution />}
      />
    </Screen>
  )
}

function renderJournalItem({ item }: { item: JournalItem }) {
  return 't' in item ? (
    <ThesisRow t={item.t} />
  ) : (
    <>
      {!item.empty && <SectionTitle title={item.title} />}
      {item.empty && (
        <Empty
          title="No live theses"
          body="Practice with live prices and no funds at risk."
          action={<Button title="Write a paper thesis" onPress={() => router.push('/new')} testID="empty-new-thesis" />}
        />
      )}
    </>
  )
}

const InboxClock = createContext(true)

function Inbox({ rows }: { rows: WalletTrade[] }) {
  const narrow = useWindowDimensions().width < 390
  const { ref, visible } = useVisible()
  return (
    <View ref={ref} collapsable={false} style={{ gap: 8 }}>
      <InboxClock.Provider value={visible}>
        {rows.map((t, index) => (
          <InboxRow key={t.id} t={t} index={index} narrow={narrow} />
        ))}
      </InboxClock.Provider>
    </View>
  )
}

function Age({ time }: { time: string }) {
  const active = useContext(InboxClock)
  const label = useTimeLabel(() => timeAgo(time), active)
  return <Muted style={{ fontSize: 12 }}>{label}</Muted>
}

const InboxRow = memo(function InboxRow({ t, index, narrow }: { t: WalletTrade; index: number; narrow: boolean }) {
  const toast = useToast()
  return (
    <Rise index={index} style={s.row}>
      <CardLight />
      <Touch
        style={s.buy}
        onPress={() => {
          tap()
          router.push({ pathname: '/compose', params: { mint: t.mint, tradeId: t.id } })
        }}
        testID="inbox-row"
        accessibilityLabel={`Why did you buy $${t.symbol ?? '???'}?`}
      >
        <TokenAvatar uri={t.image} symbol={t.symbol} size={narrow ? 36 : 41} />
        <Col gap={3} style={{ flex: 1 }}>
          <H3 numberOfLines={1} style={figureType(narrow ? 15 : 17)}>
            ${t.symbol ?? '???'}
          </H3>
          <Age time={t.time} />
        </Col>
        <Col gap={3} style={{ alignItems: 'flex-end', maxWidth: '42%' }}>
          <H3 style={numeric(17)} numberOfLines={1}>
            {usdCompact(t.valueUsd)}
          </H3>
          <Muted style={s.price}>at {usdPrice(t.priceUsd)}</Muted>
        </Col>
        {!narrow && <Glyph name="next" color={colors.accent} size={17} />}
      </Touch>
      <Touch
        onPress={() => {
          tap()
          actions.dismissTrade(t.id)
          toast('Buy dismissed from your inbox')
        }}
        style={s.dismiss}
        accessibilityLabel={`Not worth a thesis. Dismiss $${t.symbol} buy`}
      >
        <Glyph name="close" color={colors.faint} size={16} />
      </Touch>
    </Rise>
  )
})

function StageBadge({ t }: { t: Thesis }) {
  const { ref, visible } = useVisible()
  const label = useTimeLabel(
    () => {
      const now = Date.now()
      const stage = thesisStage(t, now)
      if (stage === 'unsealed') return 'DRAFT'
      if (stage === 'no_data') return 'NO DATA'
      if (stage === 'ready' || horizonEndMs(t) <= now) return 'GRADING…'
      return `Live · ${duration((horizonEndMs(t) - now) / 1000)} left`
    },
    visible && !!t.seal && t.grade?.status !== 'final' && thesisStage(t) !== 'no_data',
  )
  return (
    <View ref={ref} collapsable={false}>
      <Status label={label} />
    </View>
  )
}

const ThesisRow = memo(function ThesisRow({ t }: { t: Thesis }) {
  const g = t.grade
  const q = g?.status === 'final' ? g.quadrant : null
  const ret = g?.outcome?.horizonReturnPct ?? null
  return (
    <Touch
      style={s.entry}
      onPress={() => {
        tap()
        router.push(`/thesis/${t.id}`)
      }}
      testID="thesis-row"
    >
      <CardLight />
      <Row gap={space.md}>
        <TokenAvatar uri={t.image} symbol={t.symbol} />
        <Col gap={4} style={{ flex: 1 }}>
          <H3 numberOfLines={1}>${t.symbol}</H3>
          <Muted style={{ fontSize: 12 }}>
            {t.mode === 'paper' ? 'Paper thesis' : t.mode === 'retro' ? 'After the fact' : 'Real buy'}
          </Muted>
        </Col>
        <View style={{ alignItems: 'flex-end', gap: 4, maxWidth: '42%' }}>
          {q ? (
            <Badge label={QUADRANT_COPY[q].title} fg={QUADRANT_STYLE[q].fg} bg={QUADRANT_STYLE[q].bg} />
          ) : (
            <StageBadge t={t} />
          )}
          {ret !== null ? (
            <Body style={{ color: ret >= 0 ? colors.good : colors.bad, ...figureType(15) }}>{pct(ret)}</Body>
          ) : null}
        </View>
      </Row>
      <Muted>
        {t.horizon} · target {pct(t.targetPct, 0)} · stop {pct(-t.stopPct, 0)} · conviction {t.conviction}/5
      </Muted>
    </Touch>
  )
})

const s = StyleSheet.create({
  row: { ...raised, borderRadius: 19, overflow: 'hidden', paddingLeft: 11, flexDirection: 'row', alignItems: 'center' },
  buy: { flexDirection: 'row', alignItems: 'center', flex: 1, gap: 9, paddingVertical: 10 },
  dismiss: { width: 33, minHeight: 48, alignItems: 'flex-end', justifyContent: 'center', paddingRight: 10 },
  price: { fontFamily: font.mono, fontSize: 11, letterSpacing: -0.3 },
  entry: { ...raised, overflow: 'hidden', padding: 14, gap: 10, marginVertical: 5 },
})
