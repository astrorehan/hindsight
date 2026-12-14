import { createContext, useContext, useState } from 'react'
import { FlatList, ScrollView, useWindowDimensions, View, type FlatListProps, type ScrollViewProps } from 'react-native'
import {
  measure,
  useAnimatedReaction,
  useAnimatedRef,
  useScrollOffset,
  type SharedValue,
} from 'react-native-reanimated'
import { scheduleOnRN } from 'react-native-worklets'
import { useScreenActive } from '@/components/motion'

const ScrollOffset = createContext<SharedValue<number> | null>(null)

// Register directly with the native scroll view. FlatList keeps its own scroll handler.
export function ViewportList<T>(props: FlatListProps<T>) {
  const ref = useAnimatedRef<FlatList<T>>()
  const offset = useScrollOffset(ref)
  return (
    <ScrollOffset.Provider value={offset}>
      <FlatList ref={ref} {...props} />
    </ScrollOffset.Provider>
  )
}

export function ViewportScroll(props: ScrollViewProps) {
  const ref = useAnimatedRef<ScrollView>()
  const offset = useScrollOffset(ref)
  return (
    <ScrollOffset.Provider value={offset}>
      <ScrollView ref={ref} {...props} />
    </ScrollOffset.Provider>
  )
}

// Only scrolling or a layout change needs a visibility check. Only crossing a
// viewport edge needs to reach React. Use a non-collapsible native anchor.
export function useVisible() {
  const active = useScreenActive()
  const offset = useContext(ScrollOffset)
  const ref = useAnimatedRef<View>()
  const { height } = useWindowDimensions()
  const [visible, setVisible] = useState(true)
  useAnimatedReaction(
    () => {
      if (!active || !offset) return null
      // Measuring on the UI thread avoids a scroll event per frame on JS.
      void offset.value
      const box = measure(ref)
      return box ? box.pageY < height && box.pageY + box.height > 0 : null
    },
    (next, previous) => {
      if (next !== null && next !== previous) scheduleOnRN(setVisible, next)
    },
  )
  return { ref, visible: active && visible }
}
