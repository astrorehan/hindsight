import { Loadable } from '@/components/skeleton'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { router, useLocalSearchParams } from 'expo-router'
import { useMemo, useState, type ReactNode } from 'react'
import { ScrollView, StyleSheet, Text, TextInput, View, useWindowDimensions } from 'react-native'
import { GestureHandlerRootView } from 'react-native-gesture-handler'
import { isWalletCancel, walletErrorMessage } from '@/components/wallet-types'
import { useSeekerWallet } from '@/components/seeker-wallet-provider'
import { Disclosure, Info } from '@/components/details'
import { SnapshotCard } from '@/components/snapshot-card'
import {
  Attribution,
  Badge,
  Body,
  Button,
  Card,
  Chip,
  Col,
  ErrorBox,
  H2,
  H3,
  Label,
  Muted,
  Row,
  Screen,
  TokenAvatar,
  tap,
} from '@/components/ui'
import { Glyph } from '@/components/glyph'
import { Mark, Pip } from '@/components/brand'
import { Conviction, Timeline } from '@/components/plan-controls'
import { useTimeLabel } from '@/components/clock'
import { useVisible } from '@/components/viewport'
import { Rise } from '@/components/motion'
import { colors, displayType, figureType, font, gutter, pageWidth, radius, space } from '@/constants/theme'
import { MAX_REASONS, REASONS, REASON_BY_ID } from '@/shared/reasons'
import {
  HORIZON_SECONDS,
  type Horizon,
  type Snapshot,
  type Thesis,
  type ThesisEntry,
  type WalletTrade,
} from '@/shared/types'
import { tradesQuery } from '@/lib/queries'
import { api } from '@/lib/api'
import { duration, pct, usdCompact, usdPrice } from '@/lib/format'
import { ruleWarnings } from '@/lib/insights'
import { scheduleHorizonNotification } from '@/lib/notify'
import { SEAL_STEP_LABEL, sealMemo, type SealStep } from '@/lib/seal'
import { actions, newId, useAppState } from '@/lib/store'
import { LATE_WRITE_SECONDS, thesisHash, thesisMemo } from '@/lib/thesis'
import { AppConfig } from '@/constants/app-config'

const TARGETS = [20, 50, 100, 200]
const STOPS = [10, 25, 40]
const SNAPSHOT_MAX_AGE_MS = 5 * 60_000

export default function Compose() {
  const narrow = useWindowDimensions().width < 396
  const params = useLocalSearchParams<{ mint: string; tradeId?: string }>()
  const mint = String(params.mint ?? '')
  const tradeId = params.tradeId ? String(params.tradeId) : null
  const session = useAppState((s) => s.session)
  const rules = useAppState((s) => s.rules)
  const wallet = useSeekerWallet()
  const queryClient = useQueryClient()

  const snap = useQuery({
    queryKey: ['snapshot', mint],
    queryFn: () => api.snapshot(mint),
    staleTime: 60_000,
    enabled: !!mint,
  })
  const addr = session?.tradingAddress ?? null
  const trades = useQuery(tradesQuery(tradeId ? addr : null))
  const trade: WalletTrade | null = tradeId ? (trades.data?.trades.find((t) => t.id === tradeId) ?? null) : null

  const [id] = useState(newId)
  const [reasons, setReasons] = useState<string[]>([])
  const [conviction, setConviction] = useState<1 | 2 | 3 | 4 | 5>(3)
  const [targetPct, setTargetPct] = useState(50)
  const [stopPct, setStopPct] = useState(25)
  const [openedAt] = useState(Date.now)
  const [chosenHorizon, setHorizon] = useState<Horizon | null>(null)
  const [note, setNote] = useState('')
  const [step, setStep] = useState<SealStep | null>(null)
  const [error, setError] = useState<string | null>(null)

  // For an older buy, default to the longest horizon that is already over, so the grade is ready right away.
  const ageAtLoad = trade ? (Math.max(openedAt, trades.dataUpdatedAt) - Date.parse(trade.time)) / 1000 : 0
  const elapsed = (['24h', '4h', '1h'] as Horizon[]).find((h) => ageAtLoad >= HORIZON_SECONDS[h] + 180)
  const horizon = chosenHorizon ?? elapsed ?? (tradeId ? '4h' : '1h')
  const s0 = snap.data ?? null
  // A demo-wallet buy is someone else's trade: it is graded, but never counts as the user's own decision.
  const demoTrade = !!trade && session?.tradingSource === 'demo'
  const warnings = useMemo(() => ruleWarnings(rules, reasons, s0), [rules, reasons, s0])
  const symbol = s0?.symbol ?? trade?.symbol ?? '???'

  function toggleReason(rid: string) {
    setReasons((r) => (r.includes(rid) ? r.filter((x) => x !== rid) : r.length >= MAX_REASONS ? r : [...r, rid]))
  }

  async function seal() {
    if (!session) return
    setError(null)
    try {
      setStep('hash')
      // The signer is the thesis owner. Reconnect if the wallet session was lost.
      const signer = wallet.account ?? (await wallet.connect())
      if (signer.address !== session.owner) actions.updateSession({ owner: signer.address, siws: null, seeker: null })
      // Never seal against a stale price: refresh the snapshot if it is older than 5 minutes.
      let snapshot: Snapshot | null = s0
      if (!snapshot || Date.now() - Date.parse(snapshot.takenAt) > SNAPSHOT_MAX_AGE_MS) {
        snapshot = await queryClient.fetchQuery({
          queryKey: ['snapshot', mint],
          queryFn: () => api.snapshot(mint),
          staleTime: 0,
        })
      }
      let entry: ThesisEntry
      let sealMode: Thesis['mode'] = 'paper'
      if (trade && trade.priceUsd) {
        sealMode = !demoTrade && (Date.now() - Date.parse(trade.time)) / 1000 <= LATE_WRITE_SECONDS ? 'trade' : 'retro'
        entry = { time: trade.time, priceUsd: trade.priceUsd, source: 'trade', txHash: trade.txHash }
      } else {
        if (!snapshot?.priceUsd)
          throw new Error('No live price for this token right now, so there is nothing to grade against.')
        entry = { time: snapshot.takenAt, priceUsd: snapshot.priceUsd, source: 'snapshot', txHash: null }
      }
      const draft: Thesis = {
        id,
        v: 1,
        owner: signer.address,
        tradingAddress: trade ? addr : null,
        mode: sealMode,
        mint,
        symbol: snapshot?.symbol ?? trade?.symbol ?? symbol,
        name: snapshot?.name ?? trade?.name ?? '',
        image: snapshot?.image ?? trade?.image ?? null,
        createdAt: new Date().toISOString(),
        entry,
        reasons: [...reasons],
        conviction,
        targetPct,
        stopPct,
        horizon,
        note: note.trim(),
        snapshot,
        hash: '',
        seal: null,
        grade: null,
      }
      draft.hash = thesisHash(draft)
      const sealed = await sealMemo(wallet, signer.address, thesisMemo(draft), setStep)
      const t = { ...draft, seal: sealed }
      actions.addThesis(t)
      tap('success')
      void scheduleHorizonNotification(t)
      router.replace(`/thesis/${t.id}`)
    } catch (e) {
      setStep(null)
      setError(isWalletCancel(e) ? 'You cancelled in the wallet. Nothing was sealed.' : walletErrorMessage(e))
      tap('warning')
    }
  }

  if (!mint) return <ErrorBox message="No token selected." />

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <Screen
        header="Why are you buying?"
        testID="compose-screen"
        contentStyle={{ gap: 10, paddingTop: 14 }}
        footer={
          <Col style={st.footer}>
            {!step && (warnings.length || error) ? (
              <ScrollView style={{ maxHeight: 96, flexGrow: 0 }} accessibilityLiveRegion="polite">
                {warnings.map((warning, i) => (
                  <Row key={i} style={{ alignItems: 'flex-start' }}>
                    <Glyph name="flag" color={colors.bad} size={17} />
                    <Muted style={{ color: colors.bad }}>{warning}</Muted>
                  </Row>
                ))}
                {error && <Muted style={{ color: colors.bad }}>{error}</Muted>}
              </ScrollView>
            ) : null}
            {step ? (
              <Rise style={{ gap: 6 }}>
                <Row testID="seal-progress" gap={10}>
                  <Pip mood={step === 'submit' || step === 'done' ? 'seal' : 'thinking'} size={68} />
                  <Col gap={5} style={{ flex: 1 }}>
                    {(['prepare', 'sign', 'submit'] as SealStep[]).map((k) => {
                      const order: SealStep[] = ['hash', 'prepare', 'sign', 'sign_message', 'submit', 'done']
                      const cur = order.indexOf(step)
                      const idx = order.indexOf(k)
                      const active = step === k || (k === 'sign' && step === 'sign_message')
                      const done = cur > idx && !(k === 'sign' && step === 'sign_message')
                      return (
                        <Row key={k} gap={space.sm}>
                          <Text
                            style={{
                              color: done ? colors.good : active ? colors.accent : colors.faint,
                              ...displayType(14),
                              width: 16,
                            }}
                          >
                            {done ? '✓' : active ? '›' : '·'}
                          </Text>
                          <Body
                            style={{
                              color: done || active ? colors.text : colors.muted,
                              fontSize: 13,
                              lineHeight: 17,
                              flex: 1,
                            }}
                          >
                            {k === 'sign' && step === 'sign_message'
                              ? SEAL_STEP_LABEL.sign_message
                              : SEAL_STEP_LABEL[k]}
                          </Body>
                        </Row>
                      )
                    })}
                  </Col>
                </Row>
              </Rise>
            ) : null}

            <Button
              icon={<Mark size={25} color={colors.onAccent} />}
              title={step ? 'Sealing…' : reasons.length ? 'Seal on Solana' : 'Pick a reason'}
              onPress={seal}
              loading={!!step}
              disabled={!reasons.length || !s0 || (!!tradeId && !trade)}
              testID="seal-button"
            />
            <Info title="Sealing on Solana" label="What am I signing?">
              <Body>You sign the seal. Hindsight pays the {AppConfig.sealNetworkName} fee.</Body>
              <Body>Only the thesis hash goes on-chain. Sharing a proof link includes your reasons and note.</Body>
            </Info>
          </Col>
        }
      >
        <Loadable layout="snapshot" loading={snap.isLoading}>
          {snap.error ? <ErrorBox message={(snap.error as Error).message} onRetry={() => snap.refetch()} /> : null}

          {s0 ? (
            <Card style={{ padding: 13, gap: 9 }}>
              <Row gap={space.md}>
                <TokenAvatar uri={s0.image} symbol={s0.symbol} size={46} />
                <Col gap={2} style={{ flex: 1 }}>
                  <H2 numberOfLines={1} style={displayType(narrow ? 19 : 23)}>
                    ${s0.symbol}
                  </H2>
                  <Muted numberOfLines={1}>{s0.name}</Muted>
                </Col>
                <View style={{ alignItems: 'flex-end', maxWidth: '42%' }}>
                  <H3 numberOfLines={1} style={figureType(16)}>
                    {usdPrice(s0.priceUsd)}
                  </H3>
                  <Text
                    style={{
                      color: (s0.priceChangePct.h24 ?? 0) >= 0 ? colors.good : colors.bad,
                      ...figureType(14),
                      fontVariant: ['tabular-nums'],
                    }}
                  >
                    {pct(s0.priceChangePct.h24, 1)} 24h
                  </Text>
                </View>
              </Row>
              <ModeBanner trade={trade} demo={demoTrade} />
              <SnapshotCard s={s0} compact title="Market snapshot" />
            </Card>
          ) : (
            <ModeBanner trade={trade} demo={demoTrade} />
          )}
        </Loadable>

        <Row style={{ marginTop: 4, justifyContent: 'space-between' }}>
          <Row>
            <H3>Reasons</H3>
            <Info title="What Hindsight checks">
              {(reasons.length ? reasons.map((id) => REASON_BY_ID[id]) : REASONS).map((r) => (
                <Col key={r.id} gap={2}>
                  <H3 style={figureType(16)}>{r.label}</H3>
                  <Muted>{r.check}</Muted>
                </Col>
              ))}
            </Info>
          </Row>
          <Row gap={4}>
            {Array.from({ length: MAX_REASONS }, (_, i) => (
              <View
                key={i}
                style={[st.track, { backgroundColor: i < reasons.length ? colors.accent : colors.borderStrong }]}
              />
            ))}
            <Label style={{ marginLeft: 4, color: colors.accent }}>
              {reasons.length}/{MAX_REASONS}
            </Label>
          </Row>
        </Row>
        <View style={st.wrap}>
          {REASONS.map((r) => (
            <Chip
              key={r.id}
              testID={`reason-${r.id}`}
              label={r.id === 'early' ? 'New launch' : r.label}
              narrow={narrow}
              showCheck
              selected={reasons.includes(r.id)}
              disabled={!reasons.includes(r.id) && reasons.length >= MAX_REASONS}
              onPress={() => toggleReason(r.id)}
            />
          ))}
        </View>
        <Row style={{ justifyContent: 'space-between', marginTop: 9 }}>
          <H3>Conviction</H3>
          <Label style={{ color: colors.accent }}>
            {['', 'A hunch', 'Leaning', 'Solid', 'Strong', 'All in'][conviction]}
          </Label>
        </Row>
        <Conviction level={conviction} select={setConviction} />
        <Row style={{ justifyContent: 'space-between', marginTop: 10 }}>
          <H3>Horizon</H3>
          <Glyph name="clock" size={17} color={colors.muted} />
        </Row>
        <Timeline horizon={horizon} select={setHorizon} />
        <Disclosure title="Plan" testID="edit-plan" summary={`+${targetPct}% target · −${stopPct}% stop`}>
          <PlanRow label="Target">
            {TARGETS.map((v) => (
              <Chip
                compact
                key={v}
                tone={colors.good}
                label={`+${v}%`}
                selected={targetPct === v}
                onPress={() => setTargetPct(v)}
                testID={`target-${v}`}
              />
            ))}
          </PlanRow>
          <PlanRow label="Stop">
            {STOPS.map((v) => (
              <Chip
                compact
                key={v}
                tone={colors.bad}
                label={`−${v}%`}
                selected={stopPct === v}
                onPress={() => setStopPct(v)}
                testID={`stop-${v}`}
              />
            ))}
          </PlanRow>
          {s0?.priceUsd ? (
            <Muted>
              Target {usdPrice((trade?.priceUsd ?? s0.priceUsd) * (1 + targetPct / 100))} · stop{' '}
              {usdPrice((trade?.priceUsd ?? s0.priceUsd) * (1 - stopPct / 100))}
            </Muted>
          ) : null}
        </Disclosure>

        <TextInput
          testID="note-input"
          value={note}
          onChangeText={(v) => setNote(v.slice(0, 140))}
          placeholder="Add a note (optional)"
          placeholderTextColor={colors.faint}
          style={st.note}
          multiline
        />

        <Attribution />
      </Screen>
    </GestureHandlerRootView>
  )
}

function PlanRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <Row gap={6} style={{ alignItems: 'flex-start' }}>
      <Label style={{ width: 51, paddingTop: 11 }}>{label.toUpperCase()}</Label>
      <View style={{ flex: 1, flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>{children}</View>
    </Row>
  )
}

function ModeBanner({ trade, demo }: { trade: WalletTrade | null; demo: boolean }) {
  if (!trade) {
    return (
      <Row>
        <Info badge title="Paper thesis" label="Paper">
          <Body>We use the market price at sealing as your entry. No money changes hands.</Body>
        </Info>
      </Row>
    )
  }
  return <BuyAge trade={trade} demo={demo} />
}

function BuyAge({ trade, demo }: { trade: WalletTrade; demo: boolean }) {
  const { ref, visible } = useVisible()
  const writeDelay = useTimeLabel(() => Math.ceil((Date.now() - Date.parse(trade.time)) / 1000), visible)
  return (
    <View ref={ref} collapsable={false} style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
      {demo || writeDelay > LATE_WRITE_SECONDS ? (
        <Info badge title="Practice grade" label={demo ? 'Demo wallet' : 'After the buy'}>
          <Body>{demo ? 'This buy belongs to a public trader.' : 'You’re writing over 15 minutes after the buy.'}</Body>
          <Muted>You’ll get a grade, but it won’t count toward your skill stats.</Muted>
        </Info>
      ) : (
        <Badge label="REAL BUY" fg={colors.good} bg={colors.goodDim} />
      )}
      <Muted style={{ flex: 1, fontSize: 12 }}>
        {usdCompact(trade.valueUsd)} at {usdPrice(trade.priceUsd)} · {duration(writeDelay)} ago
      </Muted>
    </View>
  )
}

const st = StyleSheet.create({
  footer: {
    paddingHorizontal: gutter,
    paddingTop: 12,
    paddingBottom: 10,
    width: '100%',
    maxWidth: pageWidth,
    alignSelf: 'center',
  },
  track: { height: 5, width: 15, borderRadius: 3 },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 7 },
  note: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: radius.md,
    color: colors.text,
    padding: space.md,
    minHeight: 54,
    fontFamily: font.body,
    fontSize: 15,
    marginTop: space.sm,
  },
})
