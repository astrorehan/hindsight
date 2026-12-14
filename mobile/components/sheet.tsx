import { useEffect, useRef, type PropsWithChildren } from 'react'
import { Modal, Pressable, ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native'
import { GestureDetector, GestureHandlerRootView, usePanGesture } from 'react-native-gesture-handler'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import Animated, { useSharedValue, useAnimatedStyle, withSpring, withTiming } from 'react-native-reanimated'
import { scheduleOnRN } from 'react-native-worklets'
import { Frost } from '@/components/chrome'
import { Glyph } from '@/components/glyph'
import { Touch, useQuiet } from '@/components/motion'
import { Body, Button, H2, Row, tap } from '@/components/ui'
import { colors, gutter, pageWidth, radius, space } from '@/constants/theme'

type SheetProps = { title: string; onClose: () => void }
const spring = { stiffness: 310, damping: 31, mass: 0.86 }

export function Sheet({ title, onClose, children }: PropsWithChildren<SheetProps>) {
  const { bottom } = useSafeAreaInsets()
  const quiet = useQuiet()
  const { height } = useWindowDimensions()
  const offset = useSharedValue(quiet ? 0 : height * 0.58)
  const opacity = useSharedValue(quiet ? 1 : 0)
  const closing = useRef(false)
  useEffect(() => {
    offset.set(quiet ? 0 : withSpring(0, spring))
    opacity.set(quiet ? 1 : withTiming(1, { duration: 180 }))
  }, [quiet, offset, opacity])
  function close() {
    if (closing.current) return
    closing.current = true
    if (quiet) {
      onClose()
      return
    }
    offset.set(withTiming(height * 0.75, { duration: 245 }))
    opacity.set(
      withTiming(0, { duration: 225 }, (done) => {
        if (done) scheduleOnRN(onClose)
      }),
    )
  }
  const drag = usePanGesture({
    activeOffsetY: 8,
    onUpdate: (e) => {
      'worklet'
      offset.set(Math.max(0, e.translationY))
    },
    onDeactivate: (e) => {
      'worklet'
      if (!e.canceled && (offset.value > 78 || e.velocityY > 700)) scheduleOnRN(close)
      else offset.set(quiet ? 0 : withSpring(0, spring))
    },
  })
  const veil = useAnimatedStyle(() => ({ opacity: opacity.value }))
  const slide = useAnimatedStyle(() => ({ transform: [{ translateY: offset.value }] }))
  return (
    <Modal visible transparent animationType="none" onRequestClose={close} statusBarTranslucent>
      <GestureHandlerRootView style={{ flex: 1 }}>
        <Animated.View style={[s.backdrop, veil]}>
          <Pressable style={StyleSheet.absoluteFill} onPress={close} accessible={false} />
          <Animated.View
            accessibilityViewIsModal
            style={[s.sheet, { paddingBottom: Math.max(bottom, space.xl) }, slide]}
          >
            <Frost strength={95} />
            <GestureDetector gesture={drag}>
              <View style={s.handle} collapsable={false}>
                <View style={s.grabber} />
              </View>
            </GestureDetector>
            <Row>
              <H2 style={{ flex: 1 }}>{title}</H2>
              <Touch accessibilityLabel="Close" onPress={close} style={s.close} hitSlop={6}>
                <Glyph name="close" size={19} />
              </Touch>
            </Row>
            <ScrollView
              contentContainerStyle={{ gap: space.md, paddingBottom: 4 }}
              showsVerticalScrollIndicator={false}
            >
              {children}
            </ScrollView>
          </Animated.View>
        </Animated.View>
      </GestureHandlerRootView>
    </Modal>
  )
}

export function Confirm({
  title,
  onClose,
  message,
  action,
  onConfirm,
}: SheetProps & { message: string; action: string; onConfirm: () => void }) {
  return (
    <Sheet title={title} onClose={onClose}>
      <Body>{message}</Body>
      <Row style={{ marginTop: 8 }}>
        <Button style={{ flex: 1 }} variant="secondary" title="Cancel" onPress={onClose} />
        <Button
          style={{ flex: 1 }}
          variant="danger"
          title={action}
          onPress={() => {
            tap('warning')
            onClose()
            onConfirm()
          }}
        />
      </Row>
    </Sheet>
  )
}
const s = StyleSheet.create({
  backdrop: { flex: 1, justifyContent: 'flex-end', backgroundColor: '#06080BB8' },
  sheet: {
    width: '100%',
    maxWidth: pageWidth,
    alignSelf: 'center',
    maxHeight: '84%',
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    overflow: 'hidden',
    backgroundColor: '#16181BDD',
    paddingHorizontal: gutter,
    gap: space.lg,
  },
  handle: { paddingTop: 11, paddingBottom: 16, marginBottom: -16, alignItems: 'center' },
  grabber: { width: 42, height: 4, borderRadius: 5, backgroundColor: '#FFFFFF55' },
  close: {
    backgroundColor: '#FFFFFF10',
    borderRadius: radius.pill,
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
})
