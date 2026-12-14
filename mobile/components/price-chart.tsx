// Price path after entry, with the plan drawn on top: entry, target and stop lines.
import { memo, useEffect, useState } from 'react'
import { LayoutChangeEvent, PixelRatio, View } from 'react-native'
import Svg, { Circle, Defs, G, Line, LinearGradient, Path, Stop, Text as SvgText } from 'react-native-svg'
import Animated, { Easing, useAnimatedProps, useSharedValue, withTiming } from 'react-native-reanimated'
import { useQuiet } from '@/components/motion'
import { usePaintId } from '@/components/brand'
import { colors, font } from '@/constants/theme'
import { sampleSeries } from '@/lib/chart'
import { usdPrice } from '@/lib/format'

export interface ChartProps {
  series: { t: number; c: number }[]
  entryPrice: number
  targetPrice?: number | null
  stopPrice?: number | null
  hitAt?: string | null
  /** Entry time in unix seconds. Older grades carried 24h of pre-entry context; anything before entry is cut. */
  entryTime?: number
  height?: number
}

const Trace = Animated.createAnimatedComponent(Path)
const Shade = Animated.createAnimatedComponent(G)

export const PriceChart = memo(function PriceChart({
  series,
  entryPrice,
  targetPrice,
  stopPrice,
  hitAt,
  entryTime,
  height = 172,
}: ChartProps) {
  const fill = usePaintId()
  const quiet = useQuiet()
  const progress = useSharedValue(0)
  const [width, setWidth] = useState(0)
  const onLayout = (e: LayoutChangeEvent) => setWidth(Math.round(e.nativeEvent.layout.width))

  const padL = 6
  const padR = 92
  const padT = 12
  const padB = 12
  const w = Math.max(0, width - padL - padR)
  const h = height - padT - padB

  const points = w ? series.filter((p) => Number.isFinite(p.c) && p.c > 0 && (!entryTime || p.t >= entryTime)) : []
  if (entryTime && (!points.length || points[0].t > entryTime)) points.unshift({ t: entryTime, c: entryPrice })
  const pts = sampleSeries(points, PixelRatio.getPixelSizeForLayoutSize(w))
  const values = [...pts.map((p) => p.c), entryPrice]
  // Keep target/stop in view only when the path gets reasonably close; otherwise they squash the chart.
  const lo0 = Math.min(...values)
  const hi0 = Math.max(...values)
  const span0 = Math.max(hi0 - lo0, entryPrice * 0.02)
  if (targetPrice && targetPrice < hi0 + span0 * 1.5) values.push(targetPrice)
  if (stopPrice && stopPrice > lo0 - span0 * 1.5) values.push(stopPrice)
  const lo = Math.min(...values)
  const hi = Math.max(...values)
  const pad = (hi - lo) * 0.08 || entryPrice * 0.01
  const yMin = lo - pad
  const yMax = hi + pad
  const t0 = pts[0]?.t ?? 0
  const t1 = pts[pts.length - 1]?.t ?? 1
  const x = (t: number) => padL + (t1 === t0 ? w / 2 : ((t - t0) / (t1 - t0)) * w)
  const y = (v: number) => padT + (1 - (v - yMin) / (yMax - yMin)) * h

  const line = pts.map((p, i) => `${i ? 'L' : 'M'}${x(p.t).toFixed(1)},${y(p.c).toFixed(1)}`).join(' ')
  const length =
    Math.ceil(
      pts.reduce((sum, p, i) => {
        if (!i) return sum
        const last = pts[i - 1]
        return sum + Math.hypot(x(p.t) - x(last.t), y(p.c) - y(last.c))
      }, 0) * 1.02,
    ) + 1
  useEffect(() => {
    if (!width) return
    progress.value = quiet ? 1 : withTiming(1, { duration: 750, easing: Easing.out(Easing.quad) })
  }, [quiet, progress, width])
  const trace = useAnimatedProps(() => ({ strokeDashoffset: length * (1 - progress.value) }))
  const shade = useAnimatedProps(() => ({ opacity: Math.max(0, (progress.value - 0.7) / 0.3) }))
  const area =
    pts.length > 1
      ? `${line} L${x(t1).toFixed(1)},${(padT + h).toFixed(1)} L${x(t0).toFixed(1)},${(padT + h).toFixed(1)} Z`
      : ''
  const last = pts[pts.length - 1]
  const up = last ? last.c >= entryPrice : true
  const stroke = up ? colors.good : colors.bad
  const hitT = hitAt ? Date.parse(hitAt) / 1000 : null

  // Plan lines, with their labels pushed apart so they never overlap when the lines sit close together.
  const LABEL_GAP = 27
  const plan = [
    { price: targetPrice, color: colors.good, label: 'TARGET', dash: '4,4' },
    { price: entryPrice, color: colors.accent, label: 'ENTRY', dash: '2,3' },
    { price: stopPrice, color: colors.bad, label: 'STOP', dash: '4,4' },
  ]
    .filter(
      (g): g is { price: number; color: string; label: string; dash: string } =>
        !!g.price && g.price >= yMin && g.price <= yMax,
    )
    .map((g) => ({ ...g, lineY: y(g.price), labelY: y(g.price) }))
    .sort((a, b) => a.lineY - b.lineY)
  for (let i = 1; i < plan.length; i++) plan[i].labelY = Math.max(plan[i].labelY, plan[i - 1].labelY + LABEL_GAP)
  const overflow = plan.length ? plan[plan.length - 1].labelY + 12 - height : 0
  if (overflow > 0) {
    plan[plan.length - 1].labelY -= overflow
    for (let i = plan.length - 2; i >= 0; i--) plan[i].labelY = Math.min(plan[i].labelY, plan[i + 1].labelY - LABEL_GAP)
  }

  const guide = (g: (typeof plan)[number]) => (
    <G key={g.label}>
      <Line
        x1={padL}
        x2={padL + w}
        y1={g.lineY}
        y2={g.lineY}
        stroke={g.color}
        strokeWidth={1}
        strokeDasharray={g.dash}
        opacity={0.67}
      />
      <SvgText x={padL + w + 11} y={g.labelY - 2} fill={g.color} fontFamily={font.medium} fontSize={10}>
        {g.label}
      </SvgText>
      <SvgText
        x={padL + w + 11}
        y={g.labelY + 10}
        fill={colors.textDim}
        fontFamily={font.number}
        fontSize={usdPrice(g.price).length > 12 ? 8 : 10}
      >
        {usdPrice(g.price)}
      </SvgText>
    </G>
  )

  return (
    <View onLayout={onLayout} style={{ height }} testID="price-chart">
      {width > 0 && pts.length > 1 ? (
        <Svg width={width} height={height}>
          <Defs>
            <LinearGradient id={fill} x1="0%" y1="0%" x2="0%" y2="100%">
              <Stop offset="0" stopColor={stroke} stopOpacity={0.34} />
              <Stop offset="1" stopColor={stroke} stopOpacity={0} />
            </LinearGradient>
          </Defs>
          {[0.25, 0.5, 0.75].map((f) => (
            <Line
              key={f}
              x1={padL + w * f}
              x2={padL + w * f}
              y1={padT}
              y2={padT + h}
              stroke={colors.border}
              opacity={0.65}
              strokeDasharray="2,6"
            />
          ))}
          {plan.map(guide)}
          <Trace
            d={line}
            animatedProps={trace}
            strokeDasharray={[length, length]}
            stroke={stroke}
            strokeWidth={2.4}
            fill="none"
            strokeLinejoin="round"
            strokeLinecap="round"
          />
          <Shade animatedProps={shade}>
            <Path d={area} fill={`url(#${fill})`} />
            {hitT && hitT >= t0 && hitT <= t1 ? (
              <Line
                x1={x(hitT)}
                x2={x(hitT)}
                y1={padT}
                y2={padT + h}
                stroke={colors.textDim}
                strokeWidth={1}
                strokeDasharray="2,3"
              />
            ) : null}
            {last ? (
              <G>
                <Circle cx={x(last.t)} cy={y(last.c)} r={8} fill={stroke} opacity={0.24} />
                <Circle cx={x(last.t)} cy={y(last.c)} r={3.6} stroke={colors.text} strokeWidth={1} fill={stroke} />
              </G>
            ) : null}
          </Shade>
        </Svg>
      ) : null}
    </View>
  )
})
