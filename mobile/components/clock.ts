import { useNavigation } from 'expo-router'
import { useCallback, useSyncExternalStore } from 'react'
import {
  cancelAnimation,
  makeMutable,
  ReduceMotion,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated'
import { scheduleOnRN } from 'react-native-worklets'
import { useForeground } from '@/components/motion'

// A timing worklet never drives React on each frame. Only the completion
// crosses threads. Clocks still tell time with reduced motion enabled.
function ticker(ms: number, tick: () => void) {
  return withRepeat(
    withTiming(1, { duration: ms, reduceMotion: ReduceMotion.Never }, (done) => {
      if (done) scheduleOnRN(tick)
    }),
    -1,
    true,
    undefined,
    ReduceMotion.Never,
  )
}

// The journal shares one slow clock. Subscribe to navigation events directly:
// a tab switch alone shouldn't cause a screen render to re-read a stage label.
const listeners = new Set<() => void>()
const notify = () => listeners.forEach((fn) => fn())
let clock: ReturnType<typeof makeMutable<number>> | undefined

export function useTimeLabel<T extends string | number>(read: () => T, active = true) {
  const navigation = useNavigation()
  const foreground = useForeground()
  const subscribe = useCallback(
    (listener: () => void) => {
      if (!foreground || !active) return () => {}
      const start = () => {
        if (!listeners.size) {
          clock ??= makeMutable(0)
          clock.set(ticker(15_000, notify))
        }
        listeners.add(listener)
        listener()
      }
      const stop = () => {
        if (listeners.delete(listener) && !listeners.size && clock) cancelAnimation(clock)
      }
      const focus = navigation.addListener('focus', start)
      const blur = navigation.addListener('blur', stop)
      if (navigation.isFocused()) start()
      return () => {
        focus()
        blur()
        stop()
      }
    },
    [active, foreground, navigation],
  )
  return useSyncExternalStore(subscribe, read, read)
}

// Reading the remaining seconds as the snapshot also catches up immediately
// on refocus. No JS timer and no render of the enclosing thesis or live card.
export function useCountdown(end: number, visible: boolean) {
  const phase = useSharedValue(0)
  const read = useCallback(() => Math.max(0, Math.ceil((end - Date.now()) / 1000)), [end])
  const subscribe = useCallback(
    (listener: () => void) => {
      if (!visible) return () => {}
      let delay = 0
      let subscribed = true
      function tick() {
        if (!subscribed) return
        const left = read()
        const ms = !left ? 0 : left < 60 ? 1000 : 15_000
        if (delay !== ms) {
          delay = ms
          if (ms) phase.set(ticker(ms, tick))
          else cancelAnimation(phase)
        }
        listener()
      }
      tick()
      return () => {
        subscribed = false
        cancelAnimation(phase)
      }
    },
    [phase, read, visible],
  )
  return useSyncExternalStore(subscribe, read, read)
}
