import { Image, useImage } from 'expo-image'
import { LinearGradient } from 'expo-linear-gradient'
import { useVisible } from '@/components/viewport'
import { memo, useEffect } from 'react'
import { Platform, StyleSheet, useWindowDimensions, View, type ViewStyle } from 'react-native'
import Animated, {
  cancelAnimation,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated'
import Svg, { Circle, Defs, G, Path, RadialGradient, Stop } from 'react-native-svg'
import { Pip, usePaintId, type Mood } from '@/components/brand'
import { useQuiet } from '@/components/motion'
import { colors, pageWidth } from '@/constants/theme'

const plate = require('../assets/images/observatory.webp')

// expo-image does not downsample contentFit="fill". Bound the Android
// decode instead, keeping the original stretch, position and single WebP.
function AndroidPlate({ full }: { full: boolean }) {
  const { width, scale } = useWindowDimensions()
  const logicalWidth = Math.min(pageWidth, width)
  const maxWidth = Math.min(1800, Math.ceil(Math.max(logicalWidth * 1.06, full ? 480 / 0.9 : 0) * scale))
  const image = useImage(plate, { maxWidth, maxHeight: Math.ceil(maxWidth * 0.9) }, [maxWidth])
  return (
    image && (
      <Image
        source={image}
        style={full ? StyleSheet.absoluteFill : s.crop}
        contentFit={full ? 'cover' : 'fill'}
        contentPosition={{ top: '58%', left: '50%' }}
      />
    )
  )
}

// Use the full valley in the introduction. Elsewhere just let the horizon
// show through the right side, leaving a dark field for figures and labels.
export const Landscape = memo(function Landscape({ full = false }: { full?: boolean }) {
  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, { overflow: 'hidden' }]}>
      {Platform.OS === 'android' ? (
        <AndroidPlate full={full} />
      ) : (
        <Image
          source={plate}
          cachePolicy="memory-disk"
          style={full ? StyleSheet.absoluteFill : s.crop}
          contentFit={full ? 'cover' : 'fill'}
          contentPosition={{ top: '58%', left: '50%' }}
        />
      )}
      {full ? (
        <LinearGradient
          style={StyleSheet.absoluteFill}
          colors={[colors.bg, '#0D0F1000', '#0D0F1000', colors.bg]}
          locations={[0, 0.23, 0.72, 1]}
        />
      ) : (
        <>
          <LinearGradient
            style={StyleSheet.absoluteFill}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            colors={['#15171AFD', '#15171AE8', '#15171A10']}
            locations={[0, 0.36, 0.92]}
          />
          <LinearGradient
            style={StyleSheet.absoluteFill}
            colors={['#1012154D', '#14161900', '#17191B']}
            locations={[0, 0.48, 1]}
          />
        </>
      )}
    </View>
  )
})

const sightTicks = Array.from({ length: 36 }, (_, i) => {
  const a = (i * Math.PI) / 18
  const at = (r: number) => [120 + r * Math.cos(a), 120 + r * Math.sin(a)].join(' ')
  return 'M' + at(107) + 'L' + at(i % 3 === 0 ? 99 : 104)
}).join('')

// Brass sight, with the two arcs of the horizon-eye mark.
const Sight = memo(function Sight({ size }: { size: number }) {
  const id = usePaintId()
  return (
    <Svg width={size} height={size} viewBox="0 0 240 240">
      <Defs>
        <RadialGradient id={id}>
          <Stop offset="0" stopColor="#FFEAC0" stopOpacity={0.68} />
          <Stop offset=".7" stopColor="#FFCE7F" stopOpacity={0.27} />
          <Stop offset="1" stopColor="#FDC471" stopOpacity={0} />
        </RadialGradient>
      </Defs>
      <Circle cx={120} cy={120} r={120} fill={`url(#${id})`} />
      <G stroke={colors.iconTip} fill="none">
        <Circle cx={120} cy={120} r={110} strokeWidth={0.7} opacity={0.62} />
        <Circle cx={120} cy={120} r={94} strokeWidth={1} opacity={0.85} />
        <Path d={sightTicks} opacity={0.62} />
        <Path d="M4 120 Q120 -15 236 120 Q120 255 4 120Z" strokeWidth={0.6} opacity={0.75} />
      </G>
      <Path
        fill={colors.iconTip}
        d="M120 0L123 10L120 20L117 10Z M120 220L123 230L120 240L117 230Z M1 120L10 117L19 120L10 123Z M221 120L230 117L239 120L230 123Z"
      />
    </Svg>
  )
})

export function NightSky({
  height,
  mood = 'idle',
  size,
  motion,
}: {
  height: number
  mood?: Mood
  size: number
  motion?: ReturnType<typeof useAnimatedStyle<ViewStyle>>
}) {
  const quiet = useQuiet()
  const { ref, visible } = useVisible()
  const drift = useSharedValue(0)
  useEffect(() => {
    if (visible && !quiet) drift.value = withRepeat(withTiming(1, { duration: 2800 }), -1, true)
    else drift.value = 0
    return () => cancelAnimation(drift)
  }, [quiet, visible, drift])
  const shimmer = useAnimatedStyle(() => ({
    opacity: 0.75 + 0.25 * drift.value,
    transform: [{ scale: 1 + drift.value * 0.04 }],
  }))
  const hover = useAnimatedStyle(() => ({
    transform: [{ translateY: -drift.value * size * 0.04 }, { rotate: `${3 - drift.value * 4}deg` }],
  }))
  return (
    <View
      ref={ref}
      collapsable={false}
      style={{ height, alignItems: 'center', justifyContent: 'center' }}
      pointerEvents="none"
    >
      <Landscape full />
      {height <= 220 && (
        <LinearGradient
          style={StyleSheet.absoluteFill}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          colors={[colors.bg, '#0D0F1000', '#0D0F1000', colors.bg]}
          locations={[0, 0.14, 0.86, 1]}
        />
      )}
      <Animated.View style={[{ alignItems: 'center', justifyContent: 'center', marginBottom: height * 0.17 }, motion]}>
        <Animated.View renderToHardwareTextureAndroid={visible && !quiet} style={[s.reticle, shimmer]}>
          <Sight size={size * 1.38} />
        </Animated.View>
        <Animated.View style={hover}>
          <Pip size={size} mood={mood} />
        </Animated.View>
      </Animated.View>
    </View>
  )
}

const s = StyleSheet.create({
  crop: { position: 'absolute', right: '-17%', width: '106%', height: '122%', top: '-30%' },
  reticle: { position: 'absolute', alignItems: 'center', justifyContent: 'center' },
})
