import { ViewportList } from '@/components/viewport'
import { Loadable } from '@/components/skeleton'
import { useQuery } from '@tanstack/react-query'
import { router } from 'expo-router'
import { memo, useCallback, useEffect, useState } from 'react'
import { Platform, StyleSheet, Text, TextInput, View } from 'react-native'
import {
  Attribution,
  Col,
  H2,
  CardLight,
  Empty,
  listContent,
  ErrorBox,
  Muted,
  Row,
  Screen,
  SectionTitle,
  TokenAvatar,
} from '@/components/ui'
import { Glyph } from '@/components/glyph'
import { Touch, Rise } from '@/components/motion'
import { colors, figureType, font, radius, raised, space } from '@/constants/theme'
import type { TokenSummary } from '@/shared/types'
import { api } from '@/lib/api'
import { hoursLabel, pct, usdCompact, usdPrice } from '@/lib/format'

function useDebounced<T>(value: T, ms = 350): T {
  const [v, setV] = useState(value)
  useEffect(() => {
    const t = setTimeout(() => setV(value), ms)
    return () => clearTimeout(t)
  }, [value, ms])
  return v
}

const tokenKey = (token: TokenSummary) => token.mint

export default function NewThesis() {
  const [query, setQuery] = useState('')
  const q = useDebounced(query.trim())
  const trending = useQuery({ queryKey: ['trending'], queryFn: api.trending, staleTime: 60_000 })
  const search = useQuery({
    queryKey: ['search', q],
    queryFn: () => api.search(q),
    enabled: q.length >= 2,
    staleTime: 60_000,
  })
  const searching = q.length >= 2
  const showing = searching ? search : trending
  const renderToken = useCallback(
    ({ item, index }: { item: TokenSummary; index: number }) => (
      <Rise index={index}>
        <TokenRow t={item} rank={searching ? null : index + 1} />
      </Rise>
    ),
    [searching],
  )

  return (
    <Screen header="New paper thesis" scroll={false} testID="new-screen">
      <ViewportList
        removeClippedSubviews={Platform.OS === 'android'}
        maxToRenderPerBatch={4}
        data={showing.error ? [] : (showing.data ?? [])}
        keyExtractor={tokenKey}
        keyboardShouldPersistTaps="handled"
        initialNumToRender={10}
        windowSize={5}
        contentContainerStyle={[listContent, { paddingTop: 86, paddingBottom: 35 }]}
        showsVerticalScrollIndicator={false}
        refreshing={showing.isRefetching}
        onRefresh={showing.refetch}
        ListHeaderComponent={
          <Col gap={14}>
            <Col gap={4}>
              <H2>Pick a token</H2>
              <Muted>Practice with live prices. No funds required.</Muted>
            </Col>
            <Row gap={12} style={s.search}>
              <Glyph name="search" color={colors.muted} />
              <TextInput
                testID="token-search"
                value={query}
                onChangeText={setQuery}
                placeholder="Search Solana or paste a mint"
                placeholderTextColor={colors.faint}
                autoCapitalize="none"
                autoCorrect={false}
                style={{ fontSize: 14, flex: 1, fontFamily: font.body, color: colors.text, paddingVertical: 15 }}
              />
              {query ? (
                <Touch accessibilityLabel="Clear search" onPress={() => setQuery('')}>
                  <Glyph name="close" color={colors.muted} />
                </Touch>
              ) : null}
            </Row>
            <View>
              <SectionTitle
                title={q.length >= 2 ? 'Results' : 'Trending on Solana'}
                right={<Muted>GeckoTerminal</Muted>}
              />
              <Loadable layout="tokens" loading={showing.isLoading} />
            </View>
          </Col>
        }
        ListEmptyComponent={
          showing.isLoading ? undefined : showing.error ? (
            <ErrorBox message={(showing.error as Error).message} onRetry={() => showing.refetch()} />
          ) : (
            <Empty title="No tokens found" body="Try a symbol or mint address." />
          )
        }
        renderItem={renderToken}
        ListFooterComponent={<Attribution />}
      />
    </Screen>
  )
}

const TokenRow = memo(function TokenRow({ t, rank }: { t: TokenSummary; rank: number | null }) {
  const [loadedAt] = useState(Date.now)
  const age = t.poolCreatedAt ? (loadedAt - Date.parse(t.poolCreatedAt)) / 3_600_000 : null
  const ch = t.priceChange24hPct
  return (
    <Touch
      onPress={() => router.push({ pathname: '/compose', params: { mint: t.mint } })}
      style={s.token}
      testID="token-row"
    >
      <CardLight />
      <Row gap={9}>
        {rank !== null ? <Text style={s.rank}>{rank}</Text> : null}
        <TokenAvatar uri={t.image} symbol={t.symbol} />
        <Col gap={2} style={{ flex: 1 }}>
          <Row gap={5} style={{ flexWrap: 'wrap', rowGap: 1 }}>
            <Text style={s.sym} numberOfLines={1}>
              ${t.symbol}
            </Text>
            <Muted numberOfLines={1} style={{ flexShrink: 1, fontSize: 12 }}>
              {t.name}
            </Muted>
          </Row>
          <Muted style={{ fontSize: 11 }}>
            liq {usdCompact(t.liquidityUsd)} · vol {usdCompact(t.volume24hUsd)}
            {age !== null ? ` · pool ${hoursLabel(age)} old` : ''}
          </Muted>
        </Col>
        <View style={{ alignItems: 'flex-end' }}>
          <Text style={s.price}>{usdPrice(t.priceUsd)}</Text>
          <Text style={[s.change, { color: ch === null ? colors.muted : ch >= 0 ? colors.good : colors.bad }]}>
            {pct(ch, 0)}
          </Text>
        </View>
      </Row>
    </Touch>
  )
})

const s = StyleSheet.create({
  token: { ...raised, borderRadius: 18, paddingHorizontal: 10, paddingVertical: 13, overflow: 'hidden', marginTop: 9 },
  search: {
    backgroundColor: colors.surface,
    borderColor: colors.borderStrong,
    borderWidth: 1,
    borderRadius: radius.pill,
    paddingHorizontal: space.lg,
  },
  rank: { color: colors.faint, ...figureType(14), width: 18, textAlign: 'center' },
  sym: { color: colors.text, ...figureType(15), flexShrink: 1 },
  price: { color: colors.text, ...figureType(14), fontVariant: ['tabular-nums'] },
  change: { ...figureType(12) },
})
