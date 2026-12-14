import { useCallback, useEffect, useRef, useState } from 'react'
import { Text, View } from 'react-native'
import { useFrameCallback, useSharedValue, type FrameInfo } from 'react-native-reanimated'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { scheduleOnRN } from 'react-native-worklets'
import { useForeground } from '@/components/motion'
import { font } from '@/constants/theme'

export default function Counters() {
  const active = useForeground()
  return active ? <FrameProbe /> : null
}

function FrameProbe() {
  const { top } = useSafeAreaInsets()
  const [label, setLabel] = useState('JS —   UI —   Dropped —')
  const js = useRef({ start: 0, frames: 0 })
  const start = useSharedValue(0)
  const frames = useSharedValue(0)
  const dropped = useSharedValue(0)

  useEffect(() => {
    js.current.start = performance.now()
    let frame: number
    function count() {
      js.current.frames++
      frame = requestAnimationFrame(count)
    }
    frame = requestAnimationFrame(count)
    return () => cancelAnimationFrame(frame)
  }, [])

  const publish = useCallback((uiFps: number, drops: number) => {
    const now = performance.now()
    const jsFps = Math.round((js.current.frames * 1000) / (now - js.current.start))
    js.current = { start: now, frames: 0 }
    setLabel(`JS ${jsFps}   UI ${uiFps} FPS   Dropped ${drops}`)
  }, [])

  // UI deltas are independent of JS stalls. Count missed 60 Hz intervals,
  // even on devices whose display can refresh faster than our target.
  const sample = useCallback(
    ({ timestamp, timeSincePreviousFrame: delta }: FrameInfo) => {
      'worklet'
      if (delta === null) {
        start.set(timestamp)
        return
      }
      frames.set(frames.value + 1)
      if (delta >= 25) dropped.set(dropped.value + Math.round((delta * 60) / 1000) - 1)
      const elapsed = timestamp - start.value
      if (elapsed < 1000) return
      scheduleOnRN(publish, Math.round((frames.value * 1000) / elapsed), dropped.value)
      frames.set(0)
      start.set(timestamp)
    },
    [start, frames, dropped, publish],
  )
  useFrameCallback(sample)

  return (
    <View pointerEvents="none" style={{ position: 'absolute', top: top + 5, alignSelf: 'center', zIndex: 1000 }}>
      <Text style={{ color: 'white', backgroundColor: '#000D', fontFamily: font.mono, fontSize: 12, padding: 6 }}>
        {label}
      </Text>
    </View>
  )
}
