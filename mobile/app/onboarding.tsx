import { useQuery, useQueryClient } from '@tanstack/react-query'
import { router } from 'expo-router'
import { fromUint8Array } from 'js-base64'
import { useEffect, useState, useRef, type ReactNode } from 'react'
import { StyleSheet, Text, TextInput, View, useWindowDimensions } from 'react-native'
import { GestureDetector, GestureHandlerRootView, usePanGesture } from 'react-native-gesture-handler'
import { scheduleOnRN } from 'react-native-worklets'
import { isWalletCancel, walletErrorMessage } from '@/components/wallet-types'
import { useSeekerWallet } from '@/components/seeker-wallet-provider'
import {
  Badge,
  Body,
  Button,
  Card,
  Col,
  H1,
  H3,
  Muted,
  Row,
  Screen,
  Tile,
  Wordmark,
  openLink,
  tap,
} from '@/components/ui'
import { Info } from '@/components/details'
import { NightSky } from '@/components/observatory'
import { Pip } from '@/components/brand'
import { Glyph, type GlyphName } from '@/components/glyph'
import { Rise, Touch, useQuiet, useScreenActive } from '@/components/motion'
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated'
import { AppConfig } from '@/constants/app-config'
import { colors, displayType, font, gutter, raised, QUADRANT_STYLE, radius, space } from '@/constants/theme'
import { QUADRANT_COPY } from '@/shared/reasons'
import { configQuery, reportQuery } from '@/lib/queries'
import { api } from '@/lib/api'
import { shortAddr } from '@/lib/format'
import { actions, useAppState, type TradingSource } from '@/lib/store'

const BASE58 = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/
const NO_CONNECT_FALLBACK = new Set(['no-wallet-found', 'association-failed', 'not-configured', 'no-activity'])

export default function Onboarding() {
  const wallet = useSeekerWallet()
  const session = useAppState((s) => s.session)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const active = useScreenActive()
  const signedIn = !!session?.owner && !!wallet.account && wallet.account.address === session.owner
  // 'none' means no wallet app is installed; re-check every few seconds so installing one clears the hint.
  const { data: availability } = useQuery({
    queryKey: ['wallet-availability', wallet.kind],
    queryFn: () => wallet.availability(),
    enabled: active && wallet.ready && !signedIn,
    refetchInterval: (q) => (q.state.data === 'none' ? 5_000 : false),
  })

  async function signIn() {
    setError(null)
    setBusy(true)
    try {
      let owner: string
      let label: string | null = null
      let siws: { verified: boolean; at: string; reason?: string } | null = null
      let seeker = null
      try {
        const res = await wallet.signIn({ statement: AppConfig.siwsStatement, issuedAt: new Date().toISOString() })
        owner = res.address
        const v = await api
          .siws(owner, fromUint8Array(res.signedMessage), fromUint8Array(res.signature))
          .catch((e: Error) => ({ verified: false, reason: e.message, seeker: null }))
        siws = { verified: v.verified, at: new Date().toISOString(), reason: v.reason }
        seeker = v.seeker
      } catch (e) {
        // No wallet, or the wallet never answered: a plain connect would fail the same way after another timeout.
        if (isWalletCancel(e) || NO_CONNECT_FALLBACK.has((e as { code?: string } | null)?.code ?? '')) throw e
        // Wallets without Sign-In-With-Solana support: plain connect, marked unverified.
        const acct = await wallet.connect()
        owner = acct.address
        label = acct.label
        siws = { verified: false, at: new Date().toISOString(), reason: 'wallet does not support sign-in' }
      }
      actions.setSession({
        owner,
        walletLabel: label ?? wallet.account?.label ?? null,
        siws,
        seeker,
        tradingAddress: null,
        tradingSource: null,
        onboardedAt: null,
      })
      tap('success')
    } catch (e) {
      setError(walletErrorMessage(e))
      tap('warning')
    } finally {
      setBusy(false)
    }
  }

  if (!wallet.ready && session?.owner) return <Screen edges={['top', 'bottom']}>{null}</Screen>
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <Screen edges={['top', 'bottom']} testID="onboarding" contentStyle={{ paddingTop: 18, paddingBottom: 14 }}>
        {!signedIn ? (
          <Intro busy={busy} error={error} onSignIn={signIn} walletKind={wallet.kind} availability={availability} />
        ) : (
          <TradingAddressStep />
        )}
        <Row style={{ justifyContent: 'center' }} gap={space.xl}>
          <Text style={s.link} onPress={() => openLink(AppConfig.links.privacy)}>
            Privacy
          </Text>
          <Text style={s.link} onPress={() => openLink(AppConfig.links.terms)}>
            Terms
          </Text>
        </Row>
      </Screen>
    </GestureHandlerRootView>
  )
}

function Progress({ step }: { step: number }) {
  const quiet = useQuiet()
  const active = useAnimatedStyle(() => ({
    transform: [{ translateX: quiet ? step * 24 : withSpring(step * 24, { stiffness: 310, damping: 25 }) }],
  }))
  return (
    <View
      style={s.progress}
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel="Setup"
      accessibilityValue={{ min: 1, max: 4, now: step + 1 }}
    >
      {[0, 1, 2, 3].map((i) => (
        <View key={i} style={s.dot} />
      ))}
      <Animated.View style={[s.current, active]} />
    </View>
  )
}

function Intro({
  busy,
  error,
  onSignIn,
  walletKind,
  availability,
}: {
  busy: boolean
  error: string | null
  onSignIn: () => void
  walletKind: string
  availability?: 'certified' | 'other' | 'none'
}) {
  const { width, height } = useWindowDimensions()
  const [step, setStep] = useState(0)
  const go = (next: number) => {
    if (busy || next < 0 || next > 2) return
    setStep(next)
  }
  // Only navigation responds to swipes. Connecting always takes a deliberate tap.
  const swipe = usePanGesture({
    activeOffsetX: [-20, 20],
    failOffsetY: [-14, 14],
    onDeactivate: (e) => {
      'worklet'
      if (!e.canceled && Math.abs(e.translationX) > 48) {
        scheduleOnRN(go, step + (e.translationX < 0 ? 1 : -1))
      }
    },
  })
  const titleSize = Math.min(57, (width - 2 * gutter) / 7.03)
  const valley = Math.min(480, width * 1.03, Math.max(220, height * 0.48), Math.max(245, height - 416))
  const guideHeight = Math.min(218, Math.max(100, height - 630))
  return (
    <Col gap={space.lg} style={{ flexGrow: 1 }}>
      <Row style={{ justifyContent: 'space-between', minHeight: 44 }}>
        {step === 0 ? (
          <Wordmark />
        ) : (
          <Touch
            style={s.circle}
            accessibilityLabel="Previous step"
            testID="onboarding-back"
            disabled={busy}
            hitSlop={10}
            onPress={() => go(step - 1)}
          >
            <Glyph name="back" size={24} />
          </Touch>
        )}
        {step < 2 && (
          <Touch style={s.skip} hitSlop={8} onPress={() => go(2)} testID="onboarding-skip">
            <Text style={s.link}>Skip</Text>
          </Touch>
        )}
      </Row>
      <GestureDetector gesture={swipe} touchAction="pan-y">
        <View style={s.stage} collapsable={false}>
          <IntroSky step={step} height={step === 0 ? valley : step === 1 ? guideHeight : valley * 0.8} />
          <Rise key={step} style={{ gap: space.md }}>
            {step === 0 ? (
              <Col gap={space.md}>
                <H1 style={{ ...displayType(titleSize), textAlign: 'center' }}>
                  {"You can't lie to\n"}
                  <Text style={{ color: colors.accent }}>Hindsight.</Text>
                </H1>
                <Body style={s.promise}>Seal why you bought. See if your reasons held up when the price moved.</Body>
              </Col>
            ) : step === 1 ? (
              <HowItWorks />
            ) : (
              <>
                <Col gap={space.md}>
                  <H1 style={s.center}>Connect your{'\n'}wallet</H1>
                  <Body style={s.promise}>
                    {walletKind === 'web-demo'
                      ? 'A demo key signs in this browser.'
                      : 'Sign a free message to prove you own this wallet. No funds move.'}
                  </Body>
                  <Info title="Wallet permissions" label="What can Hindsight access?">
                    <Body>
                      Hindsight reads public trades and asks you to sign each seal. Your private keys stay in your
                      wallet.
                    </Body>
                    <Muted>You can review a different trading address after signing in.</Muted>
                  </Info>
                </Col>
                {error && <Body style={{ color: colors.bad, textAlign: 'center' }}>{error}</Body>}
                {availability === 'none' && (
                  <Card testID="no-wallet">
                    <Body>Install a Solana wallet to continue.</Body>
                    <Button
                      title="Get Fake Wallet for testing"
                      variant="secondary"
                      size="sm"
                      onPress={() => openLink(AppConfig.links.fakeWallet)}
                    />
                  </Card>
                )}
              </>
            )}
          </Rise>
        </View>
      </GestureDetector>
      <Progress step={step} />
      {step < 2 ? (
        <Button title="Next" testID="onboarding-next" onPress={() => go(step + 1)} />
      ) : (
        <Button
          title={busy ? 'Waiting for your wallet…' : 'Connect & sign in'}
          icon={<Glyph name="wallet" color={colors.onAccent} />}
          onPress={onSignIn}
          loading={busy}
          testID="sign-in"
        />
      )}
    </Col>
  )
}

// Keep Pip mounted between steps. Measure the old and new centres once,
// then move the same illustrated layer using only transforms on the UI thread.
function IntroSky({ step, height }: { step: number; height: number }) {
  const quiet = useQuiet()
  const previous = useRef<{ center: number; size: number } | null>(null)
  const move = useSharedValue(0)
  const scale = useSharedValue(1)
  const size = Math.round(height * (step === 1 ? 0.46 : 0.42))
  const floating = useAnimatedStyle(() => ({ transform: [{ translateY: move.value }, { scale: scale.value }] }))
  return (
    <View
      style={{ marginHorizontal: -gutter, marginTop: step === 0 ? -24 : 0, marginBottom: step === 2 ? 8 : -13 }}
      onLayout={(event) => {
        const center = event.nativeEvent.layout.y + height * 0.415
        const last = previous.current
        previous.current = { center, size }
        if (!last || quiet || size === last.size) return
        const spring = { stiffness: 210, damping: 24 }
        move.set(last.center - center)
        scale.set(last.size / size)
        move.set(withSpring(0, spring))
        scale.set(withSpring(1, spring))
      }}
    >
      <NightSky
        height={height}
        size={size}
        mood={step === 0 ? 'idle' : step === 1 ? 'thinking' : 'seal'}
        motion={floating}
      />
      {step === 2 && (
        <View style={s.lock}>
          <Glyph name="lock" size={21} color={colors.onAccent} />
        </View>
      )}
    </View>
  )
}

function HowItWorks() {
  return (
    <Col gap={space.lg}>
      <H1 style={s.center}>How it works</H1>
      <Card style={{ gap: 12, paddingVertical: 14 }}>
        {(
          [
            ['pencil', 'Write why you bought'],
            ['lock', 'Seal it on Solana'],
            ['report', 'Get your grade'],
          ] as const
        ).map(([icon, title], i) => (
          <Row gap={space.lg} key={icon}>
            <Tile name={icon} />
            <H3 style={{ flex: 1 }}>{title}</H3>
            <Text style={{ fontFamily: font.mono, fontSize: 12, color: colors.faint }}>0{i + 1}</Text>
          </Row>
        ))}
        <Row gap={6} style={{ flexWrap: 'wrap', justifyContent: 'center' }}>
          {(['skill', 'luck', 'bad_beat', 'mistake'] as const).map((q) => (
            <Badge key={q} label={QUADRANT_COPY[q].title} fg={QUADRANT_STYLE[q].fg} bg={QUADRANT_STYLE[q].bg} />
          ))}
        </Row>
      </Card>
      <Body style={s.promise}>We check your reasons and returns with CoinGecko data.</Body>
    </Col>
  )
}

function TradingAddressStep() {
  const session = useAppState((s) => s.session)
  const wallet = useSeekerWallet()
  const owner = session!.owner
  const client = useQueryClient()
  const active = useScreenActive()
  const config = useQuery(configQuery)
  const ownTrades = useQuery({ queryKey: ['trades', owner, 30], queryFn: () => api.trades(owner, 30), retry: 0 })
  const ownCount = ownTrades.data?.trades.length
  const [choice, setChoice] = useState<TradingSource | null>(null)
  const [pasted, setPasted] = useState('')
  const effective: TradingSource = choice ?? (ownCount === 0 || wallet.kind === 'web-demo' ? 'demo' : 'wallet')
  const demo = config.data?.demoWallet
  const pastedOk = BASE58.test(pasted.trim())
  const address =
    effective === 'wallet' ? owner : effective === 'pasted' ? (pastedOk ? pasted.trim() : null) : (demo ?? null)

  // Wait for the wallet check before speculating on its default selection.
  // A tap on Finish joins the same in-flight request via the report query key.
  const settled = choice !== null || effective === 'demo' || ownTrades.isFetched
  useEffect(() => {
    if (!active || !address || !settled) return
    const frame = requestAnimationFrame(() => void client.prefetchQuery(reportQuery(address)))
    return () => cancelAnimationFrame(frame)
  }, [active, address, client, settled])

  function finish() {
    if (!address) return
    actions.updateSession({ tradingAddress: address, tradingSource: effective, onboardedAt: new Date().toISOString() })
    router.replace('/report')
  }

  return (
    <Col gap={space.lg} style={{ flexGrow: 1 }}>
      <Row style={{ justifyContent: 'space-between', minHeight: 44 }}>
        <Wordmark />
        <Pip mood="skill" size={52} />
      </Row>
      <Col gap={space.lg} style={{ flexGrow: 1, justifyContent: 'center' }}>
        <Row gap={space.sm} style={{ flexWrap: 'wrap' }}>
          <Badge label={session?.siws?.verified ? 'SIGNED IN ✓' : 'CONNECTED'} fg={colors.good} bg={colors.goodDim} />
          {session?.seeker?.sgt ? <Badge label="SEEKER GENESIS" fg={colors.accent} bg={colors.accentDim} /> : null}
          {session?.seeker?.skrDomain ? (
            <Badge label={session.seeker.skrDomain} fg={colors.accent} bg={colors.accentDim} />
          ) : null}
        </Row>
        <H1 style={{ marginBottom: 10 }}>Which wallet do{'\n'}you trade from?</H1>
        <Rise index={1} style={{ gap: 11 }}>
          <Option
            icon="wallet"
            testID="opt-wallet"
            selected={effective === 'wallet'}
            onPress={() => setChoice('wallet')}
            title="Connected wallet"
            sub={shortAddr(owner, 6)}
            note={
              ownTrades.isLoading
                ? 'Checking trade history…'
                : ownCount === 0
                  ? 'No trades in the last 30 days.'
                  : ownCount !== undefined
                    ? `${ownCount} trades in 30 days`
                    : undefined
            }
          />
          <Option
            icon="link"
            testID="opt-paste"
            selected={effective === 'pasted'}
            onPress={() => setChoice('pasted')}
            title="Paste a trading address"
            sub="Watch only · unverified"
          >
            {effective === 'pasted' ? (
              <TextInput
                testID="paste-input"
                value={pasted}
                onChangeText={setPasted}
                placeholder="Solana address"
                placeholderTextColor={colors.faint}
                autoCapitalize="none"
                autoCorrect={false}
                style={[s.input, pasted && !pastedOk ? { borderColor: colors.bad } : null]}
              />
            ) : null}
          </Option>
          <Option
            icon="insights"
            testID="opt-demo"
            selected={effective === 'demo'}
            onPress={() => setChoice('demo')}
            title="Demo wallet"
            sub={demo ? `Public trader · ${shortAddr(demo, 5)}` : 'Loading…'}
          />
        </Rise>
      </Col>
      <Progress step={3} />
      <Button
        title="Show my report"
        icon={<Glyph name="report" color={colors.onAccent} />}
        onPress={finish}
        disabled={!address}
        testID="finish-onboarding"
      />
    </Col>
  )
}

function Option({
  icon,
  title,
  sub,
  note,
  selected,
  onPress,
  children,
  testID,
}: {
  icon: GlyphName
  title: string
  sub: string
  note?: string
  selected: boolean
  onPress: () => void
  children?: ReactNode
  testID?: string
}) {
  return (
    <Touch
      onPress={() => {
        tap()
        onPress()
      }}
      accessibilityState={{ selected }}
      testID={testID}
      style={[s.choice, selected && { borderColor: colors.accent, backgroundColor: colors.accentDim }]}
    >
      <Row gap={12}>
        <Tile name={icon} color={selected ? colors.accent : colors.textDim} />
        <Col gap={3} style={{ flex: 1 }}>
          <H3>{title}</H3>
          <Muted>{sub}</Muted>
        </Col>
        <View style={[s.radio, selected && { borderColor: colors.accent }]}>
          {selected ? <View style={s.radioDot} /> : null}
        </View>
      </Row>
      {note ? <Muted style={{ paddingLeft: 52 }}>{note}</Muted> : null}
      {children}
    </Touch>
  )
}

const s = StyleSheet.create({
  stage: { flexGrow: 1, justifyContent: 'center', paddingVertical: 12 },
  progress: { flexDirection: 'row', alignSelf: 'center', alignItems: 'center', gap: 8, paddingVertical: 10 },
  dot: { width: 16, height: 5, borderRadius: 5, backgroundColor: colors.borderStrong },
  current: {
    position: 'absolute',
    left: 0,
    width: 16,
    height: 5,
    borderRadius: 5,
    backgroundColor: colors.accent,
    boxShadow: '0 0 8px #E7BE7C66',
  },
  circle: {
    width: 42,
    height: 42,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 22,
    backgroundColor: '#FFFFFF0B',
    borderWidth: 1,
    borderColor: '#FFFFFF1C',
  },
  skip: {
    paddingHorizontal: 15,
    backgroundColor: '#FFFFFF09',
    borderWidth: 1,
    borderColor: '#FFFFFF2B',
    borderRadius: 99,
  },
  center: { textAlign: 'center' },

  promise: {
    fontSize: 16,
    lineHeight: 24,
    textAlign: 'center',
    alignSelf: 'center',
    maxWidth: 310,
    color: colors.muted,
  },

  lock: {
    position: 'absolute',
    bottom: '27%',
    alignSelf: 'center',
    borderWidth: 3,
    borderColor: colors.onAccent,
    width: 40,
    height: 40,
    borderRadius: radius.pill,
    backgroundColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  choice: {
    ...raised,
    paddingVertical: 17,
    paddingHorizontal: 14,

    gap: 5,
  },
  link: { color: colors.muted, fontSize: 13, fontFamily: font.medium, paddingVertical: 8 },
  input: {
    marginTop: space.sm,
    backgroundColor: colors.bg,
    borderColor: colors.borderStrong,
    borderWidth: 1,
    borderRadius: radius.md,
    color: colors.text,
    paddingHorizontal: space.md,
    paddingVertical: 12,
    fontSize: 14,
    fontFamily: font.body,
  },
  radio: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    borderColor: colors.borderStrong,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: colors.accent },
})
