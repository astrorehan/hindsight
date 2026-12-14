import { Loadable } from '@/components/skeleton'
import { router, Stack, useLocalSearchParams } from 'expo-router'
import { useEffect, useEffectEvent, useState } from 'react'
import { Confirm } from '@/components/sheet'
import { Share, StyleSheet, Text, View } from 'react-native'
import { Disclosure, Info } from '@/components/details'
import { Touch, Rise } from '@/components/motion'
import { PriceChart } from '@/components/price-chart'
import { SnapshotCard } from '@/components/snapshot-card'
import {
  Attribution,
  Badge,
  Body,
  Button,
  Card,
  Col,
  Empty,
  H2,
  H3,
  KV,
  Label,
  Muted,
  Row,
  Screen,
  SectionTitle,
  Stat,
  Status,
  TokenAvatar,
  openLink,
  tap,
} from '@/components/ui'
import { Glyph } from '@/components/glyph'
import { Mark } from '@/components/brand'
import { useTimeLabel } from '@/components/clock'
import { LiveCard, Verdict, SealStamp } from '@/components/verdict'
import { colors, figureType, font, radius, space, VERDICT_STYLE } from '@/constants/theme'
import { QUADRANT_COPY, REASON_BY_ID } from '@/shared/reasons'
import type { Thesis } from '@/shared/types'
import { explorerTxUrl, geckoTerminalUrl } from '@/lib/api'
import { dateTime, duration, pct, shortAddr, usdPrice } from '@/lib/format'
import { gradeNow } from '@/lib/grading'
import { proofUrl } from '@/lib/share'
import { cancelHorizonNotification } from '@/lib/notify'
import { actions, useAppState } from '@/lib/store'
import { HORIZONS, isPreOutcome, MODE_LABEL, thesisStage, writeDelaySeconds } from '@/lib/thesis'
import type { SealVerification } from '@/lib/verify'
import { CLUSTER_NAME, sealClusterOf } from '@/shared/cluster'

function needsLiveUpdate(t: Thesis | undefined) {
  const gradeAge = t?.grade ? Date.now() - Date.parse(t.grade.gradedAt) : Infinity
  return !!t?.seal && t.grade?.status !== 'final' && gradeAge > 120_000
}

export default function ThesisDetail() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const t = useAppState((s) => s.theses.find((x) => x.id === id))
  const [grading, setGrading] = useState(() => needsLiveUpdate(t))
  const [removing, setRemoving] = useState(false)
  const [openReason, setOpenReason] = useState<string | null>(null)
  const [gradeError, setGradeError] = useState<string | null>(null)

  const stage = useTimeLabel(() => (t ? thesisStage(t) : ''), t?.grade?.status === 'insufficient_data')
  const needsGrade = !!t && !!t.seal && t.grade?.status !== 'final'

  function refresh() {
    if (!t) return
    setGrading(true)
    setGradeError(null)
    void requestGrade(t)
  }

  async function requestGrade(t: Thesis) {
    try {
      await gradeNow(t)
    } catch (e) {
      setGradeError((e as Error).message)
    } finally {
      setGrading(false)
    }
  }

  const refreshOnOpen = useEffectEvent(() => {
    if (t && needsLiveUpdate(t)) void requestGrade(t)
  })
  useEffect(() => {
    if (needsGrade) refreshOnOpen()
  }, [id, needsGrade])

  if (!t) {
    return (
      <Screen header="Thesis">
        <Empty title="Thesis not found" body="It may have been removed from this device." />
      </Screen>
    )
  }

  const g = t.grade
  const final = g?.status === 'final'
  const o = g?.outcome ?? null
  const q = final ? g!.quadrant : null

  return (
    <View style={{ flex: 1 }}>
      <Screen
        header={t.seal ? 'Sealed thesis' : 'Thesis'}
        contentStyle={{ paddingTop: 12 }}
        refreshing={grading}
        onRefresh={needsGrade ? refresh : undefined}
        testID="thesis-screen"
      >
        <Stack.Screen options={{ title: t.seal ? 'Sealed thesis' : 'Thesis' }} />
        <Row gap={space.md}>
          <TokenAvatar uri={t.image} symbol={t.symbol} size={46} />
          <Col gap={3} style={{ flex: 1 }}>
            <H2 numberOfLines={1}>${t.symbol}</H2>
            <Row gap={6} style={{ flexWrap: 'wrap' }}>
              <Badge
                label={MODE_LABEL[t.mode].toUpperCase()}
                fg={t.mode === 'trade' ? colors.good : colors.textDim}
                bg={t.mode === 'trade' ? colors.goodDim : colors.surface2}
              />
              <Muted>{dateTime(t.createdAt)}</Muted>
            </Row>
          </Col>
        </Row>

        {/* ------------------------------------------------ verdict */}
        <Loadable layout={stage === 'live' ? 'live' : 'grade'} loading={grading && !final}>
          {q ? (
            <Verdict t={t} quadrant={q} />
          ) : stage === 'live' || stage === 'ready' ? (
            <LiveCard t={t} grading={grading} refresh={refresh} />
          ) : stage === 'no_data' || g?.status === 'insufficient_data' ? (
            <Card>
              <H3>Not enough market data</H3>
              <Muted>{g?.message ?? 'CoinGecko has no candles for this window yet.'}</Muted>
              <Button title="Try again" variant="secondary" size="md" onPress={refresh} loading={grading} />
            </Card>
          ) : null}
        </Loadable>
        {gradeError ? <Muted style={{ color: colors.bad }}>{gradeError}</Muted> : null}

        {/* ------------------------------------------------ chart */}
        {g && g.series.length > 1 && o ? (
          <Card style={{ padding: 14, gap: 10 }}>
            <Row style={{ justifyContent: 'space-between' }}>
              <Label>PRICE SINCE ENTRY · {g.interval}</Label>
              <Muted style={{ fontSize: 11 }}>{g.candles} candles</Muted>
            </Row>
            <PriceChart
              series={g.series}
              entryPrice={o.entryPrice}
              targetPrice={g.targetPrice}
              stopPrice={g.stopPrice}
              hitAt={o.hitAt}
              entryTime={Math.floor(Date.parse(t.entry.time) / 1000)}
            />
          </Card>
        ) : null}

        {final && o ? (
          <>
            <SectionTitle title="Outcome" />
            <Card style={{ gap: 15 }}>
              <Row gap={space.sm}>
                <Stat
                  label="AT HORIZON"
                  value={pct(o.horizonReturnPct)}
                  color={o.horizonReturnPct >= 0 ? colors.good : colors.bad}
                />
                {q ? (
                  <Stat
                    label="PLAN EXIT"
                    value={o.hit === 'target' ? 'Target hit' : o.hit === 'stop' ? 'Stop hit' : `Held ${t.horizon}`}
                  />
                ) : (
                  <Stat
                    label="PLAN RETURN"
                    value={pct(o.planReturnPct)}
                    color={o.planReturnPct >= 0 ? colors.good : colors.bad}
                  />
                )}
              </Row>
              <Row gap={space.sm}>
                <Stat compact label="BEST (MFE)" value={pct(o.mfePct)} color={colors.good} />
                <Stat compact label="WORST (MAE)" value={pct(o.maePct)} color={colors.bad} />
                <Stat compact label="VS SOL" value={pct(o.benchmark.returnPct)} />
              </Row>
              {o.ambiguousCandle ? <Muted>Both levels hit in one candle. Counted as a stop.</Muted> : null}
            </Card>
          </>
        ) : null}

        {/* ------------------------------------------------ reasons */}
        <SectionTitle title={final || !g?.reasons.length ? 'Your reasons' : 'Your reasons, so far'} />
        <Card style={{ gap: 12 }}>
          {!final && g?.reasons.length ? <Muted>Checks update at the horizon.</Muted> : null}
          {t.reasons.map((rid) => {
            const check = g?.reasons.find((r) => r.id === rid)
            const v = check ? VERDICT_STYLE[check.verdict] : null
            const def = REASON_BY_ID[rid]
            const expanded = openReason === rid
            return (
              <Touch
                key={rid}
                testID={`reason-check-${rid}`}
                accessibilityState={{ expanded }}
                onPress={() => setOpenReason(expanded ? null : rid)}
              >
                <Row gap={space.sm}>
                  <View
                    style={[
                      s.verdictDot,
                      { borderColor: (v?.fg ?? colors.faint) + '55', backgroundColor: (v?.fg ?? colors.faint) + '18' },
                    ]}
                  >
                    <Text style={{ color: v?.fg ?? colors.faint, ...figureType(12) }}>{v?.icon ?? '·'}</Text>
                  </View>
                  <H3 style={{ ...figureType(15), flex: 1 }}>{def?.label ?? rid}</H3>
                  {v && <Text style={{ color: v.fg, fontSize: 12, fontFamily: font.medium }}>{v.label}</Text>}
                  <Glyph name={expanded ? 'up' : 'down'} color={colors.muted} size={16} />
                </Row>
                {expanded && (
                  <Rise>
                    <Muted style={{ marginLeft: 38, marginTop: 5 }}>
                      {check?.evidence ?? (final ? 'No check ran.' : def?.check)}
                    </Muted>
                  </Rise>
                )}
              </Touch>
            )
          })}
        </Card>

        {/* ------------------------------------------------ plan */}
        <Disclosure title="What you sealed" summary={`${t.horizon} · ${t.conviction}/5`}>
          <KV k="Entry" v={`${usdPrice(t.entry.priceUsd)} · ${dateTime(t.entry.time)}`} />
          <KV k="Target / stop" v={`${pct(t.targetPct, 0)} / ${pct(-t.stopPct, 0)}`} />
          <KV k="Horizon" v={HORIZONS.find((h) => h.id === t.horizon)!.long} />
          <KV k="Conviction" v={`${t.conviction}/5`} />
          {t.mode !== 'paper' ? (
            <KV
              k="Written"
              v={`${duration(writeDelaySeconds(t))} after the buy`}
              color={isPreOutcome(t) ? colors.good : colors.bad}
            />
          ) : null}
          {t.note ? <Body style={{ fontStyle: 'italic', marginTop: space.xs }}>“{t.note}”</Body> : null}
        </Disclosure>

        <SealProof t={t} />

        {t.snapshot ? <SnapshotCard s={t.snapshot} compact /> : null}

        <Row gap={space.sm}>
          <Button
            title="Share"
            variant="secondary"
            size="md"
            style={{ flex: 1 }}
            onPress={() => shareThesis(t)}
            testID="share"
          />
          <Button
            title="Chart"
            variant="secondary"
            size="md"
            style={{ flex: 1 }}
            onPress={() => openLink(geckoTerminalUrl(t.mint))}
          />
        </Row>
        <Button
          title="Remove from this device"
          variant="danger"
          size="sm"
          style={{ alignSelf: 'center' }}
          onPress={() => setRemoving(true)}
        />
        {removing && (
          <Confirm
            title="Remove thesis?"
            message="This removes the thesis from this device. The seal stays on-chain."
            action="Remove"
            onClose={() => setRemoving(false)}
            onConfirm={() => remove(t)}
          />
        )}
        <Attribution />
      </Screen>
      {t.seal && <SealStamp sealedAt={t.seal.sealedAt} />}
    </View>
  )
}

function SealProof({ t }: { t: Thesis }) {
  const [state, setState] = useState<'idle' | 'checking' | 'done' | 'error'>('idle')
  const [res, setRes] = useState<SealVerification | null>(null)
  const [err, setErr] = useState<string | null>(null)
  if (!t.seal) return null

  async function verify() {
    setState('checking')
    setErr(null)
    try {
      const { verifySealOnChain } = await import('@/lib/solana')
      const r = await verifySealOnChain(t)
      setRes(r)
      setState('done')
      tap(r.found && r.hashMatches && r.ownerSigned ? 'success' : 'warning')
    } catch (e) {
      setErr((e as Error).message)
      setState('error')
    }
  }

  const ok = res?.found && res.hashMatches && res.ownerSigned
  return (
    <>
      <SectionTitle
        title="Proof"
        right={
          <Info title="Seal details">
            <KV k="Signature" v={shortAddr(t.seal.signature, 8)} mono />
            <KV k="Thesis hash" v={shortAddr(t.hash, 10)} mono />
            <Body>Verification compares your thesis with the hash on Solana and checks the signer.</Body>
            <Muted>Opening or sharing a public proof link includes your thesis and note.</Muted>
          </Info>
        }
      />
      <Card style={{ overflow: 'hidden', borderRadius: radius.xl, gap: 10 }} testID="seal-proof">
        <Row style={{ justifyContent: 'space-between', flexWrap: 'wrap' }}>
          <Row gap={7}>
            <Mark size={26} />
            <H3>{CLUSTER_NAME[sealClusterOf(t.seal)]}</H3>
          </Row>
          <Badge
            label={t.seal.method === 'transaction' ? 'CO-SIGNED TX' : 'SIGNED MESSAGE'}
            fg={colors.accent}
            bg={colors.accentDim}
          />
        </Row>
        <Row
          style={{
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            borderBottomWidth: 1,
            borderStyle: 'dashed',
            borderColor: colors.borderStrong,
            paddingBottom: 15,
            marginBottom: 4,
          }}
        >
          <Status label={`Sealed on ${sealClusterOf(t.seal)}`} />
          <Muted>{dateTime(t.seal.sealedAt)}</Muted>
        </Row>
        <Button
          icon={<Glyph name="shield" color={colors.onAccent} />}
          title={state === 'checking' ? 'Checking Solana…' : 'Verify on-chain'}
          size="md"
          onPress={verify}
          loading={state === 'checking'}
          testID="verify-seal"
        />
        <Row gap={space.sm}>
          <Button
            title="Explorer"
            variant="secondary"
            size="sm"
            style={{ flex: 1 }}
            onPress={() => openLink(explorerTxUrl(t.seal!.signature, sealClusterOf(t.seal)))}
          />
          <Button
            title="Public proof"
            variant="secondary"
            size="sm"
            style={{ flex: 1 }}
            onPress={() => openLink(proofUrl(t)!)}
            testID="proof-page"
          />
        </Row>
        {state === 'done' && res ? (
          <Rise>
            <Col
              gap={10}
              style={{ borderRadius: 17, padding: 13, backgroundColor: ok ? colors.good + '10' : colors.accent + '12' }}
              testID="verify-result"
            >
              {!res.found ? (
                <Body style={{ color: colors.accent }}>
                  Still confirming on {CLUSTER_NAME[sealClusterOf(t.seal)]}. Try again shortly.
                </Body>
              ) : (
                <>
                  <Check
                    ok={res.hashMatches}
                    text={res.hashMatches ? 'On-chain hash matches this thesis' : 'On-chain hash does NOT match'}
                  />
                  <Check
                    ok={res.ownerSigned}
                    text={res.ownerSigned ? `Signed by ${shortAddr(t.owner)}` : 'Owner signature missing'}
                  />
                  {res.blockTime ? (
                    res.sealedBeforeHorizonEnd ? (
                      <Check ok text={`Confirmed ${dateTime(res.blockTime)}, before the horizon`} />
                    ) : (
                      <Check ok={false} warn text={`Confirmed ${dateTime(res.blockTime)}, after the horizon`} />
                    )
                  ) : null}
                  {ok ? <Muted style={{ color: colors.good }}>Verified directly with Solana.</Muted> : null}
                </>
              )}
            </Col>
          </Rise>
        ) : null}
        {state === 'error' && err ? <Muted style={{ color: colors.bad }}>Couldn’t reach Solana: {err}</Muted> : null}
      </Card>
    </>
  )
}

function Check({ ok, text, warn }: { ok: boolean; text: string; warn?: boolean }) {
  const color = ok ? colors.good : warn ? colors.accent : colors.bad
  return (
    <Row gap={space.sm} style={{ alignItems: 'flex-start' }}>
      <Text style={{ color, ...figureType(14), width: 14 }}>{ok ? '✓' : warn ? '!' : '✕'}</Text>
      <Body style={{ flex: 1, fontSize: 14 }}>{text}</Body>
    </Row>
  )
}

function shareThesis(t: Thesis) {
  const g = t.grade
  const q = g?.status === 'final' && g.quadrant ? QUADRANT_COPY[g.quadrant].title : null
  const reasons = t.reasons.map((r) => REASON_BY_ID[r]?.label ?? r).join(', ')
  const lines = [
    q
      ? `Hindsight graded my $${t.symbol} thesis: ${q}. ${g?.outcome ? `${pct(g.outcome.horizonReturnPct)} at the horizon.` : ''}`
      : `I sealed a thesis on $${t.symbol} before the market answered.`,
    `Why: ${reasons}. Target ${pct(t.targetPct, 0)}, stop ${pct(-t.stopPct, 0)}, ${t.horizon}.`,
    t.seal ? `Verify it yourself: ${proofUrl(t)}` : '',
  ].filter(Boolean)
  void Share.share({ message: lines.join('\n') })
}

function remove(t: Thesis) {
  void cancelHorizonNotification(t.id)
  actions.removeThesis(t.id)
  if (router.canGoBack()) router.back()
  else router.replace('/journal')
}

const s = StyleSheet.create({
  verdictDot: {
    width: 30,
    height: 30,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
  },
})
