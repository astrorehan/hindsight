import { useVisible } from '@/components/viewport'
import { memo, useEffect, useId } from 'react'
import { Platform, StyleSheet, View } from 'react-native'
import Animated, {
  cancelAnimation,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
  useAnimatedStyle,
  useSharedValue,
} from 'react-native-reanimated'
import Svg, { Circle, Defs, LinearGradient, Path, RadialGradient, Rect, Stop } from 'react-native-svg'
import { useQuiet } from '@/components/motion'
import { colors } from '@/constants/theme'
import type { Quadrant } from '@/shared/types'

// SVG paint servers share one namespace on web, including across stacked screens.
export function usePaintId() {
  return 'paint' + useId().replace(/[^a-zA-Z0-9]/g, '')
}

export function Mark({ size = 36, color = colors.accent }: { size?: number; color?: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100">
      <Path
        fill={color}
        fillRule="evenodd"
        d="M3 49Q50-17 97 49Q99 52 97 55Q50 117 3 55Q1 52 3 49ZM16 52Q26 40 34 38Q23 53 35 67Q24 62 16 52ZM84 52Q74 40 66 38Q77 53 65 67Q76 62 84 52ZM50 34C47 46 45 49 33 52C45 55 47 58 50 70C53 58 55 55 67 52C55 49 53 46 50 34Z"
      />
    </Svg>
  )
}

export function Wash({ from, to, radial = false }: { from: string; to: string; radial?: boolean }) {
  const id = usePaintId()
  const stops = [<Stop key="from" offset="0" stopColor={from} />, <Stop key="to" offset="1" stopColor={to} />]
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <Svg width="100%" height="100%" viewBox="0 0 100 100" preserveAspectRatio="none">
        <Defs>
          {radial ? (
            <RadialGradient id={id} cx="50%" cy="50%" rx="67%" ry="67%">
              {stops}
            </RadialGradient>
          ) : (
            <LinearGradient id={id} x1="0%" y1="0%" x2="80%" y2="100%">
              {stops}
            </LinearGradient>
          )}
        </Defs>
        <Rect width="100" height="100" fill={`url(#${id})`} />
      </Svg>
    </View>
  )
}

export type Mood = 'idle' | 'thinking' | 'seal' | Quadrant

// The static coat and the eyelids are separate layers. Blinking and breathing
// only change the two layer transforms, never the SVG geometry.
export const Pip = memo(function Pip({ size = 80, mood = 'idle' }: { size?: number; mood?: Mood }) {
  const id = usePaintId()
  const quiet = useQuiet()
  const { ref, visible } = useVisible()
  const blink = useSharedValue(1)
  const breath = useSharedValue(0)
  const thinking = mood === 'thinking'
  useEffect(() => {
    if (!quiet && visible) {
      breath.value = withRepeat(withTiming(1, { duration: thinking ? 720 : 1920 }), -1, true)
      blink.value = withRepeat(
        withDelay(
          thinking ? 1850 : 3900,
          withSequence(withTiming(0.08, { duration: 75 }), withTiming(1, { duration: 105 })),
        ),
        -1,
      )
    } else {
      breath.value = 0
      blink.value = 1
    }
    return () => {
      cancelAnimation(breath)
      cancelAnimation(blink)
    }
  }, [quiet, visible, thinking, blink, breath])

  // Composite the moving layers instead of repainting the vector artwork.
  const moving = visible && !quiet
  const layer = moving && Platform.OS === 'web' ? { willChange: 'transform' } : {}
  const body = useAnimatedStyle(() => ({
    transform: [
      { translateY: -size * 0.023 * breath.value },
      { rotate: thinking ? `${(breath.value - 0.5) * 13}deg` : '0deg' },
      { scaleY: 1 + breath.value * 0.021 },
    ],
  }))
  const lids = useAnimatedStyle(() => ({
    transform: [{ translateY: ((1 - blink.value) * -size) / 15 }, { scaleY: blink.value }],
  }))
  return (
    <Animated.View
      ref={ref}
      collapsable={false}
      renderToHardwareTextureAndroid={moving}
      pointerEvents="none"
      style={[{ width: size, height: size, ...layer }, body]}
    >
      <Svg width={size} height={size} viewBox="0 0 180 180">
        <Defs>
          <LinearGradient id={id + 'coat'} x1="25%" y1="0%" x2="65%" y2="100%">
            <Stop offset="0" stopColor={colors.coatLight} />
            <Stop offset=".38" stopColor={colors.coat} />
            <Stop offset="1" stopColor={colors.coatShade} />
          </LinearGradient>
          <LinearGradient id={id + 'mask'} x1="0%" y1="0%" x2="30%" y2="100%">
            <Stop offset="0" stopColor={colors.maskLight} />
            <Stop offset="1" stopColor={colors.maskShade} />
          </LinearGradient>
        </Defs>
        <Path
          fill={colors.feet}
          d="M55 148Q50 162 62 160Q69 164 74 158Q83 156 76 148ZM104 148Q98 159 109 159Q117 164 121 159Q132 160 125 148Z"
        />
        <Path fill={colors.wings} d="M44 83Q10 86 8 135Q24 133 44 114ZM136 83Q170 86 172 135Q156 133 136 114Z" />
        <Path
          fill={`url(#${id}coat)`}
          d="M27 64Q17 45 24 15Q26 8 32 13L64 31Q89 23 116 31L148 13Q154 8 156 15Q163 45 153 64C177 123 141 154 90 154C39 154 3 123 27 64Z"
        />
        <Path fill={colors.ear} d="M33 27L55 39L35 54Q30 44 33 27ZM147 27L125 39L145 54Q150 44 147 27Z" />
        <Path fill={colors.belly} d="M41 117Q90 130 139 117Q132 149 90 151Q48 149 41 117Z" />
        <Path
          d="M67 132L73 136L79 132M101 132L107 136L113 132M84 141L90 145L96 141"
          fill="none"
          stroke={colors.feathers}
          strokeWidth="4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <Path
          fill={`url(#${id}mask)`}
          d="M90 54C60 30 25 49 26 82C26 110 52 126 80 118L90 125L100 118C128 126 154 110 154 82C155 49 120 30 90 54Z"
        />
        <Path d="M90 32Q92 41 100 42Q92 44 90 52Q88 44 80 42Q88 41 90 32" fill={colors.star} />
        <Path fill={colors.beak} d="M80 100Q90 91 100 100L93 110Q90 114 87 110Z" />
        <Path
          d="M44 104L52 106M136 104L128 106"
          fill="none"
          stroke={colors.cheeks}
          strokeWidth="5"
          strokeLinecap="round"
        />
      </Svg>
      <Animated.View style={[StyleSheet.absoluteFill, lids]}>
        <Svg width={size} height={size} viewBox="0 0 180 180">
          <Eyes mood={mood} />
        </Svg>
      </Animated.View>
    </Animated.View>
  )
})

function Eyes({ mood }: { mood: Mood }) {
  const ink = colors.bg
  const cream = colors.eyes
  if (mood === 'mistake' || mood === 'seal' || mood === 'skill') {
    return (
      <Path
        d={
          mood === 'mistake'
            ? 'M46 66L72 78L46 90M134 66L108 78L134 90'
            : mood === 'seal'
              ? 'M45 73Q62 96 79 73M101 73Q118 96 135 73'
              : 'M45 83Q62 56 79 83M101 83Q118 56 135 83'
        }
        stroke={cream}
        strokeWidth="9"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />
    )
  }
  const sad = mood === 'bad_beat'
  const dy = mood === 'thinking' ? -7 : sad ? 7 : -1
  return (
    <>
      <Circle cx="62" cy="78" r="24" fill={cream} />
      {mood === 'luck' ? (
        <Path d="M105 80L132 72M105 80L132 87" stroke={cream} strokeWidth="8" strokeLinecap="round" />
      ) : (
        <Circle cx="118" cy="78" r="24" fill={cream} />
      )}
      <Circle cx="66" cy={78 + dy} r="15" fill={ink} />
      {mood !== 'luck' && <Circle cx="114" cy={78 + dy} r="15" fill={ink} />}
      <Path
        fill={colors.glint}
        transform={`translate(0 ${dy + 1})`}
        d="M70 63Q71 70 78 71Q71 72 70 79Q69 72 62 71Q69 70 70 63ZM118 63Q119 70 126 71Q119 72 118 79Q117 72 110 71Q117 70 118 63Z"
      />
      {sad && <Path fill={colors.beat} d="M134 88Q149 108 134 108Q119 108 134 88Z" />}
    </>
  )
}
