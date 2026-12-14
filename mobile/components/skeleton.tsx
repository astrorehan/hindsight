import { LinearGradient } from 'expo-linear-gradient'
import { useVisible } from '@/components/viewport'
import { createContext, useContext, useEffect, type PropsWithChildren } from 'react'
import { StyleSheet, View, useWindowDimensions, type DimensionValue, type ViewStyle } from 'react-native'
import Animated, {
  cancelAnimation,
  Easing,
  FadeOut,
  ReduceMotion,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated'
import { Rise, useQuiet } from '@/components/motion'
import { Col, Row } from '@/components/ui'
import { VerdictDiamond } from '@/components/verdict-mix'
import { colors, pageWidth, radius, raised } from '@/constants/theme'

const labels = {
  report: 'Reviewing 30 days of trades',
  buys: 'Loading unlogged buys',
  tokens: 'Loading tokens',
  snapshot: 'Reading market data',
  grade: 'Grading your thesis',
  live: 'Updating live prices',
  insights: 'Calculating insights',
  seeker: 'Checking Seeker status',
}
type Layout = keyof typeof labels

// Keep a stable native parent so the outgoing placeholders can fade over the
// incoming data, including when the actual rows belong to a virtualized list.
export function Loadable({ loading, layout, children }: PropsWithChildren<{ loading: boolean; layout: Layout }>) {
  return (
    <View collapsable={false}>
      {loading ? <Skeleton layout={layout} /> : children ? <Rise>{children}</Rise> : null}
    </View>
  )
}

const Sweep = createContext<SharedValue<number> | null>(null)

function Skeleton({ layout }: { layout: Layout }) {
  const quiet = useQuiet()
  const { ref, visible } = useVisible()
  const phase = useSharedValue(0)
  const active = !quiet && visible
  useEffect(() => {
    if (active) phase.value = withRepeat(withTiming(1, { duration: 1450, easing: Easing.linear }), -1)
    return () => cancelAnimation(phase)
  }, [active, phase])
  return (
    <Animated.View
      ref={ref}
      collapsable={false}
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={labels[layout]}
      accessibilityState={{ busy: true }}
      pointerEvents="none"
      exiting={FadeOut.duration(quiet ? 140 : 230).reduceMotion(ReduceMotion.Never)}
    >
      <Sweep.Provider value={active ? phase : null}>
        <Placeholders layout={layout} />
      </Sweep.Provider>
    </Animated.View>
  )
}

// All surfaces share a single timing loop. Clip each band to the inside of
// its own card so the sweep never brightens a border or the spaces between rows.
function Surface({ children, style }: PropsWithChildren<{ style?: ViewStyle }>) {
  const phase = useContext(Sweep)
  const span = Math.min(pageWidth, useWindowDimensions().width)
  const band = useAnimatedStyle(() => ({ transform: [{ translateX: span * ((phase?.value ?? 0) * 2 - 1) }] }))
  return (
    <View style={[{ overflow: 'hidden' }, style]}>
      {children}
      {phase && (
        <Animated.View style={[StyleSheet.absoluteFill, band]}>
          <LinearGradient
            style={StyleSheet.absoluteFill}
            start={{ x: 0, y: 0.35 }}
            end={{ x: 1, y: 0.65 }}
            colors={['#FFF4DF00', '#FFF4DF17', '#FFF4DF00']}
            locations={[0.1, 0.5, 0.9]}
          />
        </Animated.View>
      )}
    </View>
  )
}

function Bone({ w, h = 11, r = 6 }: { w: DimensionValue; h?: number; r?: number }) {
  return <View style={{ width: w, height: h, borderRadius: r, backgroundColor: colors.border }} />
}

function Quote({ size = 39, ranked = false }: { size?: number; ranked?: boolean }) {
  return (
    <Row gap={10}>
      {ranked && <Bone w={16} />}
      <Bone w={size} h={size} r={size * 0.34} />
      <Col style={{ flex: 1 }}>
        <Bone w="55%" h={14} />
        <Bone w={ranked ? '94%' : '38%'} h={9} />
      </Col>
      <Col style={{ alignItems: 'flex-end' }}>
        <Bone w={67} h={13} />
        <Bone w={46} h={9} />
      </Col>
    </Row>
  )
}

function Rows({ kind }: { kind: 'tokens' | 'buys' | 'positions' }) {
  const ranked = kind === 'tokens'
  const buys = kind === 'buys'
  return (
    <Col gap={buys ? 8 : 9} style={{ paddingTop: buys ? 0 : 9 }}>
      {Array.from({ length: ranked ? 8 : buys ? 6 : 3 }, (_, index) => (
        <Surface
          key={index}
          style={{ ...raised, borderRadius: 18, padding: ranked ? 13 : 12, paddingRight: buys ? 48 : 12 }}
        >
          <Quote ranked={ranked} />
        </Surface>
      ))}
    </Col>
  )
}

function Hero({ layout }: { layout: 'report' | 'grade' | 'live' }) {
  const report = layout === 'report'
  const small = useWindowDimensions().width < 380
  const dial = report ? (small ? 116 : 134) : 102
  return (
    <Surface style={{ ...raised, borderRadius: radius.xl, padding: 20, gap: 14 }}>
      <Row>
        <Col gap={12} style={{ flex: 1 }}>
          <Bone w="62%" h={10} />
          <Bone w="85%" h={30} r={9} />
          <Bone w="52%" />
        </Col>
        <View style={[s.dial, { width: dial, height: dial }]}>
          <Bone w="50%" h={22} />
          <Bone w="45%" h={8} />
        </View>
      </Row>
      {report && (
        <>
          <Row gap={18}>
            <Bone w={72} h={15} />
            <Bone w={68} h={15} />
          </Row>
          <Bone w="100%" h={8} />
        </>
      )}
      <Row style={s.between}>
        {Array.from({ length: layout === 'live' ? 3 : 2 }, (_, index) => (
          <Col key={index} style={{ width: layout === 'live' ? '29%' : '42%' }}>
            <Bone w="78%" />
            {!report && <Bone w="65%" h={19} />}
          </Col>
        ))}
      </Row>
      {layout === 'live' && <Bone w={106} h={40} r={20} />}
    </Surface>
  )
}

function Placeholders({ layout }: { layout: Layout }) {
  switch (layout) {
    case 'report':
      return (
        <>
          <Col gap={16}>
            <Hero layout="report" />
            <Surface style={{ ...raised, padding: 17, gap: 12 }}>
              <Row>
                <Bone w={22} h={22} />
                <Bone w="44%" h={17} />
              </Row>
              {[0, 1, 2].map((i) => (
                <Row key={i} style={s.disclosure}>
                  <Bone w={34} h={34} r={11} />
                  <Bone w="32%" h={13} />
                  <View style={{ flex: 1 }} />
                  <Bone w="29%" />
                </Row>
              ))}
              <Bone w="100%" h={46} r={23} />
            </Surface>
            <View style={{ marginTop: 18, paddingVertical: 6 }}>
              <Bone w="43%" h={20} />
            </View>
          </Col>
          <Rows kind="positions" />
        </>
      )
    case 'tokens':
    case 'buys':
      return <Rows kind={layout} />
    case 'snapshot':
      return (
        <Surface style={{ ...raised, padding: 13, gap: 10 }}>
          <Quote size={46} />
          <Row>
            <Bone w={89} h={28} r={14} />
            <Bone w="45%" />
          </Row>
          <Row style={s.disclosure}>
            <Bone w={18} h={18} />
            <Bone w="42%" />
            <View style={{ flex: 1 }} />
            <Bone w="25%" />
          </Row>
        </Surface>
      )
    case 'live':
    case 'grade':
      return <Hero layout={layout} />
    case 'insights':
      return (
        <Col gap={14}>
          <Surface style={{ gap: 14 }}>
            <Row style={s.between}>
              <Bone w="31%" />
              <Bone w="36%" />
            </Row>
            <Bone w="100%" h={8} />
            <VerdictDiamond />
          </Surface>
          <Surface style={{ ...raised, padding: 17, gap: 10 }}>
            <Bone w="92%" />
            <Bone w="64%" />
          </Surface>
        </Col>
      )
    case 'seeker':
      return (
        <Surface style={{ gap: 12 }}>
          {(['43%', '28%'] as const).map((w) => (
            <Row key={w} style={[s.between, { height: 22 }]}>
              <Bone w={w} />
              <Bone w="23%" />
            </Row>
          ))}
        </Surface>
      )
  }
}

const s = StyleSheet.create({
  between: { justifyContent: 'space-between' },
  disclosure: { borderTopWidth: 1, borderColor: colors.border, paddingTop: 10 },
  dial: {
    borderRadius: 90,
    borderWidth: 6,
    borderColor: colors.border,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
  },
})
