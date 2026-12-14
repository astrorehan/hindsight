import { LinearGradient } from 'expo-linear-gradient'
import { useEffect } from 'react'
import { Platform, StyleSheet, Text, View } from 'react-native'
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler'
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated'
import { scheduleOnRN } from 'react-native-worklets'
import { Touch, useQuiet } from '@/components/motion'
import { Label, Row, tap } from '@/components/ui'
import { colors, figureType } from '@/constants/theme'
import { HORIZONS } from '@/lib/thesis'
import type { Horizon, Thesis } from '@/shared/types'

type Level = Thesis['conviction']

export function Conviction({ level, select }: { level: Level; select: (value: Level) => void }) {
  return (
    <Row gap={8} style={{ alignItems: 'flex-end' }}>
      {([1, 2, 3, 4, 5] as const).map((c) => (
        <Touch
          key={c}
          testID={`conviction-${c}`}
          accessibilityLabel={`Conviction ${c} out of 5`}
          style={s.slot}
          accessibilityState={{ selected: c === level }}
          onPress={() => {
            tap()
            select(c)
          }}
        >
          <View
            style={[
              s.step,
              {
                height: 26 + c * 5,
                borderColor: c === level ? colors.buttonLight : c < level ? colors.accentMid : colors.border,
                backgroundColor: c === level ? colors.accent : c < level ? colors.accentMid : colors.surface2,
              },
            ]}
          >
            {c <= level && (
              <LinearGradient
                colors={c === level ? [colors.buttonLight, colors.accent] : ['#705539', '#483623']}
                style={StyleSheet.absoluteFill}
              />
            )}
            <Text style={[s.level, { color: c === level ? colors.onAccent : colors.text }]}>{c}</Text>
          </View>
        </Touch>
      ))}
    </Row>
  )
}

export function Timeline({ horizon, select }: { horizon: Horizon; select: (value: Horizon) => void }) {
  const index = HORIZONS.findIndex((h) => h.id === horizon)
  const quiet = useQuiet()
  const count = HORIZONS.length
  const width = useSharedValue(0)
  const position = useSharedValue(index)
  const dragged = useSharedValue(false)
  const choose = (i: number) => {
    tap()
    select(HORIZONS[i].id)
  }
  useEffect(() => {
    position.set(quiet ? index : withTiming(index, { duration: 175 }))
  }, [index, quiet, position])

  // Leave vertical drags to the form. Only the final selection crosses over to React.
  const gesture = usePanGesture({
    activeOffsetX: [-8, 8],
    failOffsetY: [-8, 8],
    onBegin: () => {
      'worklet'
      dragged.value = false
    },
    onUpdate: (e) => {
      'worklet'
      dragged.value = true
      position.set(Math.max(0, Math.min(count - 1, (e.x * count) / Math.max(1, width.value) - 0.5)))
    },
    onDeactivate: (e) => {
      'worklet'
      const end = e.canceled ? index : Math.round(position.value)
      position.set(quiet ? end : withTiming(end, { duration: 120 }))
      if (!e.canceled) scheduleOnRN(choose, end)
    },
  })
  const marker = useAnimatedStyle(() => ({
    transform: [{ translateX: ((position.value + 0.5) * width.value) / count - 10 }],
  }))
  const track = useAnimatedStyle(() => ({ width: (position.value * width.value) / count }))
  return (
    <GestureDetector gesture={gesture} touchAction="pan-y">
      <View
        style={s.rail}
        onLayout={(e) => {
          width.value = e.nativeEvent.layout.width
        }}
      >
        <View style={s.line} />
        <Animated.View
          pointerEvents="none"
          style={[s.line, { right: undefined, backgroundColor: colors.accent }, track]}
        />
        {HORIZONS.map((h, i) => (
          <Touch
            key={h.id}
            testID={`horizon-${h.id}`}
            style={s.point}
            onPress={() => {
              // Pointer capture on web sends a click to the starting button after a drag.
              if (Platform.OS === 'web' && dragged.value) {
                dragged.value = false
                return
              }
              choose(i)
            }}
            accessibilityLabel={h.long}
            accessibilityState={{ selected: i === index }}
          >
            <View style={[s.dot, i <= index && { backgroundColor: colors.accent }]} />
            <Label style={{ color: i === index ? colors.accent : colors.textDim, fontSize: 14 }}>{h.label}</Label>
          </Touch>
        ))}
        <Animated.View pointerEvents="none" style={[s.knob, marker]} />
      </View>
    </GestureDetector>
  )
}

const s = StyleSheet.create({
  slot: { flex: 1, minHeight: 51, justifyContent: 'flex-end' },
  step: { borderRadius: 12, borderWidth: 1, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
  level: figureType(17),
  rail: { flexDirection: 'row' },
  point: { alignItems: 'center', flex: 1, gap: 12, paddingTop: 10, paddingBottom: 5 },
  dot: { width: 9, height: 9, borderRadius: 5, backgroundColor: colors.borderStrong },
  knob: {
    position: 'absolute',
    top: 4.5,
    left: 0,
    width: 20,
    height: 20,
    borderRadius: 10,
    boxShadow: '0 0 12px #E7BE7C80',
    borderWidth: 5,
    borderColor: colors.accent,
    backgroundColor: colors.text,
  },
  line: {
    position: 'absolute',
    height: 3,
    borderRadius: 2,
    top: 13,
    left: '10%',
    right: '10%',
    backgroundColor: colors.borderStrong,
  },
})
