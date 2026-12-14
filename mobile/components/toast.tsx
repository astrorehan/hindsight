import { createContext, useCallback, useContext, useEffect, useState, type PropsWithChildren } from 'react'
import { StyleSheet, Text, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { scheduleOnRN } from 'react-native-worklets'
import Animated, { cancelAnimation, FadeOut, ReduceMotion, useSharedValue, withTiming } from 'react-native-reanimated'
import { Glyph } from '@/components/glyph'
import { Rise, useForeground, useQuiet } from '@/components/motion'
import { colors, font, raised } from '@/constants/theme'

const Toast = createContext<(message: string) => void>(() => {})
export const useToast = () => useContext(Toast)

export function ToastProvider({ children }: PropsWithChildren) {
  const [notice, setNotice] = useState<{ message: string } | null>(null)
  const quiet = useQuiet()
  const active = useForeground()
  const lifetime = useSharedValue(0)
  const show = useCallback((message: string) => setNotice({ message }), [])
  const { bottom } = useSafeAreaInsets()
  useEffect(() => {
    if (!notice || !active) return
    lifetime.set(0)
    lifetime.set(
      withTiming(1, { duration: 2300, reduceMotion: ReduceMotion.Never }, (done) => {
        if (done) scheduleOnRN(setNotice, null)
      }),
    )
    return () => cancelAnimation(lifetime)
  }, [notice, active, lifetime])
  return (
    <Toast.Provider value={show}>
      {children}
      {notice && (
        <Animated.View
          pointerEvents="none"
          style={[s.position, { bottom: bottom + 102 }]}
          exiting={quiet ? undefined : FadeOut.duration(180)}
        >
          <Rise key={notice.message}>
            <View style={s.toast} accessibilityLiveRegion="polite">
              <Glyph name="info" size={18} color={colors.accent} />
              <Text style={s.text}>{notice.message}</Text>
            </View>
          </Rise>
        </Animated.View>
      )}
    </Toast.Provider>
  )
}
const s = StyleSheet.create({
  position: { position: 'absolute', left: 16, right: 16, alignItems: 'center' },
  toast: {
    ...raised,
    backgroundColor: '#242629',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 13,
    gap: 9,
  },
  text: { fontSize: 14, fontFamily: font.medium, color: colors.text, flexShrink: 1 },
})
