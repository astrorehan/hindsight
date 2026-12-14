import { BlurView } from 'expo-blur'
import { LinearGradient } from 'expo-linear-gradient'
import { router } from 'expo-router'
import { createContext, useContext, type RefObject, type ComponentRef } from 'react'
import { Platform, StyleSheet, Text, View } from 'react-native'
import { Mark } from '@/components/brand'
import { Glyph } from '@/components/glyph'
import { Touch, useScreenActive } from '@/components/motion'
import { colors, figureType, pageWidth, radius } from '@/constants/theme'

export type GlassTarget = RefObject<ComponentRef<typeof View> | null>
export type Tab = 'journal' | 'report' | 'profile' | 'insights'
export const Targets = createContext<Record<Tab, GlassTarget> | null>(null)
export const ScreenTarget = createContext<GlassTarget | null>(null)

export function Frost({ target, strength = 75 }: { target?: GlassTarget; strength?: number }) {
  const active = useScreenActive()
  const screen = useContext(ScreenTarget)
  const blurTarget = target ?? screen
  // Avoid allocating the Android BlurView at all on the old RenderScript path.
  if (!active || (Platform.OS === 'android' && (Platform.Version < 31 || !blurTarget))) {
    return <GlassFill strength={strength} />
  }
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <BlurView
        tint="dark"
        intensity={strength}
        style={StyleSheet.absoluteFill}
        {...(Platform.OS === 'android' && blurTarget ? { blurMethod: 'dimezisBlurViewSdk31Plus', blurTarget } : {})}
      />
      <LinearGradient style={StyleSheet.absoluteFill} colors={['#2A2C2F65', '#111315A6']} />
    </View>
  )
}

// The fixed bars use the same dark tint and rim without a second Android
// capture of the scrolling screen. On web the backdrop is a compositor filter.
export function GlassFill({ strength = 75 }: { strength?: number }) {
  // Web composites the gradient after the backdrop. Keeping the layers
  // separate preserves the exact colors when text scrolls under a bar.
  if (Platform.OS === 'web') {
    const blur = `saturate(180%) blur(${strength * 0.2}px)`
    const backdrop = {
      backgroundColor: `rgba(25,25,25,${(strength / 100) * 0.78})`,
      backdropFilter: blur,
      WebkitBackdropFilter: blur,
    }
    return (
      <View pointerEvents="none" style={StyleSheet.absoluteFill}>
        <View style={[StyleSheet.absoluteFill, backdrop]} />
        <LinearGradient style={StyleSheet.absoluteFill} colors={['#2A2C2F65', '#111315A6']} />
      </View>
    )
  }
  return (
    <LinearGradient
      pointerEvents="none"
      style={[StyleSheet.absoluteFill, { backgroundColor: `rgba(25,25,25,${(strength * 0.69) / 100})` }]}
      colors={['#2A2C2F65', '#111315A6']}
    />
  )
}

export function Header({ title }: { title: string }) {
  return (
    <View style={s.bar}>
      <GlassFill />
      <Touch
        accessibilityLabel="Back"
        style={s.back}
        hitSlop={5}
        onPress={() => (router.canGoBack() ? router.back() : router.replace('/journal'))}
      >
        <Glyph name="back" size={20} />
      </Touch>
      <Text numberOfLines={1} adjustsFontSizeToFit style={s.title}>
        {title}
      </Text>
      <View style={s.mark}>
        <Mark size={27} />
      </View>
    </View>
  )
}

export const glassRim = {
  borderWidth: 1,
  borderColor: colors.borderStrong,
  borderRadius: radius.pill,
  boxShadow: '0 8px 25px -4px #00000094',
  overflow: 'hidden',
} as const
const s = StyleSheet.create({
  bar: {
    ...glassRim,
    height: 56,
    alignSelf: 'center',
    width: '100%',
    maxWidth: pageWidth - 32,
    paddingHorizontal: 6,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  back: {
    borderRadius: 22,
    width: 42,
    height: 42,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF0D',
    borderWidth: 1,
    borderColor: '#FFFFFF18',
  },
  mark: { width: 42, alignItems: 'center' },
  title: { ...figureType(18), color: colors.text, flexShrink: 1 },
})
