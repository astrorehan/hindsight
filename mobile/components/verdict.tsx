import { useCountdown } from '@/components/clock'
import { useVisible } from '@/components/viewport'
import { memo, useEffect, useState } from 'react'
import { StyleSheet, Text, View, useWindowDimensions } from 'react-native'
import Animated, {
  Easing,
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
  ZoomIn,
} from 'react-native-reanimated'
import Svg, { Circle } from 'react-native-svg'
import { scheduleOnRN } from 'react-native-worklets'
import { GradingInfo } from '@/components/details'
import { Mark, Pip } from '@/components/brand'
import { Landscape } from '@/components/observatory'
import { LinearGradient } from 'expo-linear-gradient'
import { Glyph } from '@/components/glyph'
import { Ring, Segments } from '@/components/meter'
import { Rise, useQuiet } from '@/components/motion'
import { Button, Col, H1, Label, Muted, Row, Stat, Status } from '@/components/ui'
import {
  colors,
  displayType,
  figureType,
  gutter,
  numeric,
  raised,
  outline,
  QUADRANT_STYLE,
  radius,
  space,
} from '@/constants/theme'
import { dateTime, duration, pct } from '@/lib/format'
import { HORIZONS, horizonEndMs, isPreOutcome } from '@/lib/thesis'
import { QUADRANT_COPY } from '@/shared/reasons'
import { HORIZON_SECONDS, type Quadrant, type Thesis } from '@/shared/types'

// Allow for page gutters, the card padding and border, the row gap and Pip's ring.
const readoutInsets = 2 * gutter + 2 * (19 + 1) + 10 + 100

export const Verdict = memo(function Verdict({ t, quadrant }: { t: Thesis; quadrant: Quadrant }) {
  const quiet = useQuiet()
  const { fg } = QUADRANT_STYLE[quadrant]
  const { width } = useWindowDimensions()
  const { title } = QUADRANT_COPY[quadrant]
  const titleSize = Math.min(title.length > 8 ? 34 : 44, (width - readoutInsets) / (title.length > 8 ? 5.3 : 4.4))
  const score = t.grade?.reasonScore
  const checks = t.grade?.reasons ?? []
  const outcome = t.grade?.outcome
  return (
    <Rise>
      <View style={[s.hero, { borderColor: outline(fg) }]} testID="verdict">
        <Landscape />
        <LinearGradient
          pointerEvents="none"
          style={StyleSheet.absoluteFill}
          colors={[fg + '15', '#11151800', '#111518E6']}
          locations={[0, 0.38, 0.72]}
        />
        <Row gap={10}>
          <Col gap={4} style={{ flex: 1 }}>
            <Row gap={7}>
              <Mark color={fg} size={23} />
              <Label style={{ color: fg }}>HINDSIGHT SAYS</Label>
              <GradingInfo />
            </Row>
            <Rise index={2}>
              <H1 style={{ color: fg, ...displayType(titleSize) }}>{title}</H1>
            </Rise>
          </Col>
          <Animated.View
            entering={quiet ? undefined : ZoomIn.delay(120).duration(350)}
            style={[s.halo, { borderColor: fg + '88', backgroundColor: '#0D0F1070' }]}
          >
            <Pip size={92} mood={quadrant} />
          </Animated.View>
        </Row>
        {outcome && (
          <Row gap={10} style={s.outcome}>
            <Col gap={3} style={{ flex: 1 }}>
              <Muted>Plan return</Muted>
              <Text style={[s.result, { color: outcome.planReturnPct >= 0 ? colors.good : colors.bad }]}>
                {pct(outcome.planReturnPct)}
              </Text>
            </Col>
            <Col gap={3} style={{ flex: 1 }}>
              <Muted>Reasons held</Muted>
              <Row>
                <Text style={score == null ? s.unchecked : s.result}>
                  {score != null ? `${Math.round(score * 100)}%` : 'Not checkable'}
                </Text>
                {!!checks.length && (
                  <View style={{ flex: 1 }}>
                    <Segments
                      label={checks.map((c) => c.verdict).join(', ')}
                      parts={checks.map((c) => [
                        1,
                        c.verdict === 'held' ? colors.good : c.verdict === 'failed' ? colors.bad : colors.faint,
                      ])}
                    />
                  </View>
                )}
              </Row>
            </Col>
          </Row>
        )}
        {!isPreOutcome(t) && (
          <Row gap={6} style={{ alignItems: 'flex-start' }}>
            <Glyph name="clock" size={16} color={colors.accent} />
            <Muted style={{ color: colors.accent, fontSize: 12, lineHeight: 17 }}>Excluded from skill stats.</Muted>
          </Row>
        )}
      </View>
    </Rise>
  )
})

export const LiveCard = memo(function LiveCard({
  t,
  grading,
  refresh,
}: {
  t: Thesis
  grading: boolean
  refresh: () => void
}) {
  const outcome = t.grade?.outcome
  return (
    <View style={s.hero} testID="live-card">
      <Landscape />
      <LinearGradient
        pointerEvents="none"
        style={StyleSheet.absoluteFill}
        colors={['#15171A00', '#15171ADC']}
        locations={[0.34, 0.73]}
      />
      <Countdown t={t} />
      {outcome ? (
        <Row gap={space.sm}>
          <Stat
            compact
            label="SINCE ENTRY"
            value={pct(outcome.horizonReturnPct)}
            color={outcome.horizonReturnPct >= 0 ? colors.good : colors.bad}
          />
          <Stat compact label="BEST" value={pct(outcome.mfePct)} color={colors.good} />
          <Stat compact label="WORST" value={pct(outcome.maePct)} color={colors.bad} />
        </Row>
      ) : null}
      <Button
        icon={<Glyph name="refresh" size={16} />}
        title={grading ? 'Updating…' : 'Refresh'}
        variant="secondary"
        size="sm"
        style={{ alignSelf: 'flex-start' }}
        onPress={refresh}
        loading={grading}
        testID="refresh-grade"
      />
    </View>
  )
})

function Countdown({ t }: { t: Thesis }) {
  const end = horizonEndMs(t)
  const { ref, visible } = useVisible()
  const left = useCountdown(end, visible)
  const over = left <= 0
  const { width } = useWindowDimensions()
  return (
    <>
      <Row gap={10}>
        <Col gap={5} style={{ flex: 1 }}>
          <Row>
            <Status label={over ? 'Horizon over' : `Live · ${HORIZONS.find((h) => h.id === t.horizon)!.long}`} />
          </Row>
          <H1
            style={{
              ...figureType(Math.min(over ? 32 : 38, (width - readoutInsets) / (over ? 4.8 : 4.4))),
              fontVariant: ['tabular-nums'],
            }}
          >
            {over ? 'Grading…' : duration(left)}
          </H1>
          <Muted>{over ? 'Waiting for final prices.' : `Ends ${dateTime(new Date(end).toISOString())}`}</Muted>
        </Col>
        <View ref={ref} collapsable={false} style={{ backgroundColor: '#0D0F10DC', padding: 3, borderRadius: 60 }}>
          <Ring
            size={100}
            color={colors.accent}
            active={visible}
            fraction={over ? 1 : left / HORIZON_SECONDS[t.horizon]}
            stroke={5}
          >
            <Pip size={72} mood={over ? 'thinking' : 'idle'} />
          </Ring>
        </View>
      </Row>
      {!t.grade?.outcome && !over && <Muted>First prices in about two minutes.</Muted>}
    </>
  )
}

// Show the impression on arrival, after storage and navigation have already
// succeeded. It never delays signing, grading, or interaction with the result.
export function SealStamp({ sealedAt }: { sealedAt: string }) {
  const quiet = useQuiet()
  const [visible, setVisible] = useState(() => !quiet && Math.abs(Date.now() - Date.parse(sealedAt)) < 4000)
  const progress = useSharedValue(0)
  useEffect(() => {
    if (!visible || quiet) return
    progress.value = withTiming(1, { duration: 1080, easing: Easing.linear }, (finished) => {
      if (finished) scheduleOnRN(setVisible, false)
    })
  }, [progress, visible, quiet])
  const veil = useAnimatedStyle(() => ({
    opacity: interpolate(progress.value, [0, 0.08, 0.73, 1], [0, 1, 1, 0]),
  }))
  const stamp = useAnimatedStyle(() => ({
    transform: [
      { rotate: '-9deg' },
      { scale: interpolate(progress.value, [0, 0.19, 0.29, 0.39, 1], [1.6, 0.9, 1.04, 1, 1]) },
    ],
  }))
  const ripple = useAnimatedStyle(() => ({
    transform: [{ scale: interpolate(progress.value, [0, 0.19, 0.72, 1], [0.92, 0.92, 2.15, 2.15]) }],
    opacity: interpolate(progress.value, [0, 0.18, 0.2, 0.72, 1], [0, 0, 0.92, 0, 0]),
  }))
  if (!visible || quiet) return null
  return (
    <Animated.View pointerEvents="none" style={[s.stamp, veil]}>
      <Animated.View style={[s.ripple, ripple]} />
      <Animated.View style={[s.seal, stamp]}>
        <LinearGradient
          pointerEvents="none"
          style={[StyleSheet.absoluteFill, { borderRadius: 90 }]}
          colors={['#4C3822', '#211C17']}
        />
        <Svg width={162} height={162} style={{ position: 'absolute' }}>
          <Circle cx={81} cy={81} r={77} stroke={colors.gold} strokeDasharray={[2, 5]} strokeWidth={2} fill="none" />
        </Svg>
        <Pip mood="seal" size={77} />
        <Row gap={5}>
          <Glyph name="check" color={colors.gold} size={17} />
          <Text style={s.sealed}>SEALED</Text>
        </Row>
      </Animated.View>
    </Animated.View>
  )
}

const s = StyleSheet.create({
  hero: {
    ...raised,
    gap: 15,
    padding: 19,
    borderRadius: radius.xl,
    borderColor: colors.cardEdge,
    overflow: 'hidden',
  },
  halo: {
    boxShadow: '0 0 26px #FFCA8138',
    borderRadius: 60,
    width: 99,
    height: 99,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  outcome: { borderTopWidth: 1, borderColor: colors.divider, paddingTop: 12 },
  result: { ...numeric(25), color: colors.text },
  unchecked: { ...figureType(15), color: colors.text },
  ripple: {
    width: 176,
    height: 176,
    position: 'absolute',
    borderRadius: 90,
    borderColor: colors.accent,
    borderWidth: 1,
  },
  stamp: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
    backgroundColor: colors.scrim,
    alignItems: 'center',
    justifyContent: 'center',
  },
  seal: {
    borderWidth: 4,
    borderColor: colors.accent,
    boxShadow: '0 0 55px #E7BE7C52',
    width: 174,
    height: 174,
    backgroundColor: colors.accentDim,
    borderRadius: 90,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  sealed: { ...displayType(20), letterSpacing: 1.5, color: colors.gold },
})
