import { useEffect, type PropsWithChildren } from 'react'
import { Platform, StyleSheet, TextInput, View } from 'react-native'
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedProps,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated'
import Svg, { Circle, G, Path } from 'react-native-svg'
import { useQuiet } from '@/components/motion'
import { colors, figureType } from '@/constants/theme'

const Arc = Animated.createAnimatedComponent(Circle)
const ticks = Array.from({ length: 60 }, (_, i) => {
  const a = (i * Math.PI) / 30
  const xy = (r: number) => [r * Math.cos(a), r * Math.sin(a)].join(' ')
  return 'M' + xy(50) + 'L' + xy(i % 5 === 0 ? 45 : 48)
}).join('')
const Readout = Animated.createAnimatedComponent(TextInput)

export function Ring({
  size,
  color,
  fraction,
  children,
  stroke = 8,
  active = true,
}: PropsWithChildren<{
  size: number
  color: string
  fraction: number
  stroke?: number
  active?: boolean
}>) {
  const quiet = useQuiet()
  const progress = useSharedValue(0)
  const center = size / 2
  const r = center - stroke / 2 - 1
  const length = 2 * Math.PI * r
  useEffect(() => {
    if (!active) return
    const target = Math.max(0, Math.min(1, fraction))
    progress.value = quiet ? target : withTiming(target, { duration: 620, easing: Easing.out(Easing.cubic) })
    return () => cancelAnimation(progress)
  }, [progress, fraction, quiet, active])
  const props = useAnimatedProps(() => ({ strokeDashoffset: length * (1 - progress.value) }))
  return (
    <View style={{ width: size, height: size }}>
      <Svg width={size} height={size}>
        <G rotation="-90" origin={`${center}, ${center}`}>
          <Circle r={r} cx={center} cy={center} stroke={color} strokeOpacity={0.17} strokeWidth={stroke} fill="none" />
          <Path
            d={ticks}
            transform={`translate(${center} ${center}) scale(${(r - stroke / 2 - 3) / 50})`}
            stroke={color}
            opacity={0.62}
            strokeWidth={1}
          />
          {fraction > 0 && (
            <Arc
              animatedProps={props}
              r={r}
              cx={center}
              cy={center}
              stroke={color}
              strokeWidth={stroke}
              strokeLinecap="round"
              strokeDasharray={[length, length]}
              fill="none"
            />
          )}
        </G>
      </Svg>
      <View style={[StyleSheet.absoluteFill, { alignItems: 'center', justifyContent: 'center' }]}>{children}</View>
    </View>
  )
}

// A fixed-size native readout counts up on the UI thread. The final text also
// supplies the intrinsic size and the accessible value throughout the reveal.
export function CountUp({
  value,
  suffix = '',
  color = colors.text,
  size = 34,
}: {
  value: number
  suffix?: string
  color?: string
  size?: number
}) {
  const quiet = useQuiet()
  const animate = !quiet && value !== 0
  const progress = useSharedValue(animate ? 0 : 1)
  useEffect(() => {
    progress.value = animate ? withTiming(1, { duration: 570, easing: Easing.out(Easing.cubic) }) : 1
  }, [progress, animate])
  const props = useAnimatedProps<{ text?: string; defaultValue?: string }>(() => {
    const text = String(Math.round(progress.value * value)) + suffix
    // Reanimated maps text to the live input value on web. The HTML value
    // attribute alone doesn't update a mounted readout.
    return Platform.OS === 'web' ? { text } : { text, defaultValue: text }
  })
  const reveal = useAnimatedStyle(() => ({ opacity: progress.value < 1 ? 0 : 1 }))
  const roll = useAnimatedStyle(() => ({ opacity: progress.value < 1 ? 1 : 0 }))
  const style = {
    ...figureType(size),
    color,
    fontVariant: ['tabular-nums' as const],
  }
  return (
    <View pointerEvents="none" style={{ alignSelf: 'center' }} accessible accessibilityLabel={value + suffix}>
      <Animated.Text style={[style, reveal]}>
        {value}
        {suffix}
      </Animated.Text>
      {animate && (
        <Readout
          editable={false}
          accessible={false}
          underlineColorAndroid={colors.transparent}
          animatedProps={props}
          style={[StyleSheet.absoluteFill, style, { padding: 0, textAlign: 'center' }, roll]}
        />
      )}
    </View>
  )
}

// Preserve empty and uncheckable data. A missing category never earns a
// visible share and only an entirely empty distribution gets a blank track.
export function Segments({ parts, label }: { parts: [number, string][]; label: string }) {
  const quiet = useQuiet()
  const progress = useSharedValue(quiet ? 1 : 0)
  useEffect(() => {
    progress.value = quiet ? 1 : withTiming(1, { duration: 640, easing: Easing.out(Easing.cubic) })
  }, [progress, quiet])
  const reveal = useAnimatedStyle(() => ({ transform: [{ scaleX: progress.value }] }))
  const filled = parts.filter(([amount]) => amount > 0)
  return (
    <View
      accessible
      accessibilityLabel={label}
      style={{ height: 8, borderRadius: 4, overflow: 'hidden', backgroundColor: colors.border }}
    >
      <Animated.View style={[{ flexDirection: 'row', gap: 3, flex: 1, transformOrigin: 'left center' }, reveal]}>
        {filled.map(([amount, color], i) => (
          <View key={i} style={{ flex: amount, backgroundColor: color, borderRadius: 2 }} />
        ))}
      </Animated.View>
    </View>
  )
}
