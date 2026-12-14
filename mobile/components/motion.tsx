import { useIsFocused } from 'expo-router'
import { createContext, useContext, useEffect, useState, useSyncExternalStore, type PropsWithChildren } from 'react'
import {
  AccessibilityInfo,
  AppState,
  Pressable,
  View,
  type PressableProps,
  type StyleProp,
  type ViewStyle,
} from 'react-native'
import Animated, {
  cancelAnimation,
  Easing,
  ReduceMotion,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withSpring,
  withTiming,
} from 'react-native-reanimated'

const Foreground = createContext(true)
export const useForeground = () => useContext(Foreground)

export function useScreenActive() {
  const foreground = useForeground()
  const focused = useIsFocused()
  return foreground && focused
}

const ReducedMotion = createContext(false)
export const useQuiet = () => useContext(ReducedMotion)

function observeAppState(listener: () => void) {
  const sub = AppState.addEventListener('change', listener)
  return () => sub?.remove()
}

const isActive = () => AppState.currentState === 'active'

export function MotionProvider({ children }: PropsWithChildren) {
  const active = useSyncExternalStore(observeAppState, isActive, isActive)
  const [quiet, setQuiet] = useState(useReducedMotion())
  useEffect(() => {
    const subscription = AccessibilityInfo.addEventListener('reduceMotionChanged', setQuiet)
    return () => subscription?.remove()
  }, [])
  return (
    <Foreground.Provider value={active}>
      <ReducedMotion.Provider value={quiet}>{children}</ReducedMotion.Provider>
    </Foreground.Provider>
  )
}

export function Rise(props: PropsWithChildren<{ index?: number; style?: StyleProp<ViewStyle> }>) {
  // Rows beyond the stagger never animate. Avoid mounting a worklet and a shared value for each one.
  if ((props.index ?? 0) > 6) return <View style={props.style}>{props.children}</View>
  return <Entrance {...props} />
}

function Entrance({ children, index = 0, style }: PropsWithChildren<{ index?: number; style?: StyleProp<ViewStyle> }>) {
  const quiet = useQuiet()
  // Animate only paint properties. The containing list stays in normal flow
  // and can remeasure after a disclosure opens or the viewport changes.
  const progress = useSharedValue(0)
  useEffect(() => {
    if (quiet) progress.value = withTiming(1, { duration: 145, reduceMotion: ReduceMotion.Never })
    else {
      progress.value = withDelay(
        index * 45,
        withTiming(1, { duration: 315, easing: Easing.bezier(0.22, 0.74, 0.25, 1) }),
      )
    }
    return () => cancelAnimation(progress)
  }, [progress, index, quiet])
  const appear = useAnimatedStyle(() => ({
    opacity: progress.value,
    transform: [{ translateY: quiet ? 0 : 8 * (1 - progress.value) }],
  }))
  return <Animated.View style={[style, appear]}>{children}</Animated.View>
}

const AnimatedPressable = Animated.createAnimatedComponent(Pressable)

export function Touch({
  style,
  ...props
}: Omit<PressableProps, 'style' | 'onPressIn' | 'onPressOut'> & { style?: StyleProp<ViewStyle> }) {
  const quiet = useQuiet()
  const press = useSharedValue(0)
  const feedback = useAnimatedStyle(() => ({
    transform: [{ translateY: quiet ? 0 : 1.6 * press.value }, { scale: 1 - press.value * (quiet ? 0 : 0.032) }],
    opacity: 1 - press.value * 0.14,
  }))
  return (
    <AnimatedPressable
      accessibilityRole="button"
      {...props}
      onPressIn={() => {
        press.value = withTiming(1, { duration: quiet ? 0 : 75 })
      }}
      onPressOut={() => {
        press.value = quiet ? 0 : withSpring(0, { stiffness: 380, damping: 22, overshootClamping: true })
      }}
      style={[style, !props.disabled && feedback]}
    />
  )
}

// The screen stays mounted between tab visits. Only the focused page animates.
export function PageTransition({ children }: PropsWithChildren) {
  const focused = useIsFocused()
  const quiet = useQuiet()
  const progress = useSharedValue(1)
  useEffect(() => {
    if (focused && !quiet) {
      progress.value = 0
      progress.value = withTiming(1, { duration: 240, easing: Easing.out(Easing.cubic) })
    }
  }, [progress, quiet, focused])
  const animated = useAnimatedStyle(() => ({
    opacity: 0.72 + 0.28 * progress.value,
    transform: [{ translateY: 8 * (1 - progress.value) }],
  }))
  return <Animated.View style={[{ flex: 1 }, animated]}>{children}</Animated.View>
}
