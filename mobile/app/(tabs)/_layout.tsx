import { createRef, useContext, useMemo, type ComponentRef } from 'react'
import { LinearGradient } from 'expo-linear-gradient'
import { Frost, glassRim, Targets, type Tab } from '@/components/chrome'
import { Redirect, Tabs } from 'expo-router'
import type { BottomTabBarProps } from 'expo-router/js-tabs'
import { StyleSheet, Text, View } from 'react-native'
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated'
import { Glyph, type GlyphName } from '@/components/glyph'
import { Touch, useQuiet } from '@/components/motion'
import { tap } from '@/components/ui'
import { colors, font, radius } from '@/constants/theme'
import { useAppState } from '@/lib/store'

export const unstable_settings = { initialRouteName: 'journal' }

// Each tab keeps its own Android blur target, including while the stack is covered.
function TabBar({ state, descriptors, emitter, navigateToTab, insets }: BottomTabBarProps) {
  const quiet = useQuiet()
  const width = useSharedValue(0)
  const index = state.index
  const count = state.routes.length
  const targets = useContext(Targets)!
  const activeTab = state.routes[index].name as Tab
  const indicator = useAnimatedStyle(() => ({
    width: width.value / count,
    transform: [
      {
        translateX: quiet
          ? (index * width.value) / count
          : withSpring((index * width.value) / count, { stiffness: 320, damping: 28, mass: 0.82 }),
      },
    ],
  }))
  return (
    <View
      pointerEvents="box-none"
      style={[
        s.dock,
        {
          paddingBottom: Math.max(insets.bottom, 10) + 4,
          paddingLeft: insets.left + 16,
          paddingRight: insets.right + 16,
        },
      ]}
    >
      <LinearGradient pointerEvents="none" style={StyleSheet.absoluteFill} colors={['#0D0F1000', '#0D0F10C0']} />
      <View style={s.pill}>
        <Frost target={targets[activeTab]} />
        <View
          style={s.track}
          onLayout={(e) => {
            width.value = e.nativeEvent.layout.width
          }}
        >
          <Animated.View pointerEvents="none" style={[s.indicator, indicator]}>
            <LinearGradient style={StyleSheet.absoluteFill} colors={[colors.buttonLight, colors.accent]} />
          </Animated.View>
          {state.routes.map((route, i) => {
            const active = i === index
            const color = active ? colors.onAccent : colors.muted
            const label = descriptors[route.key].options.title ?? route.name
            return (
              <Touch
                style={s.item}
                key={route.key}
                accessibilityRole="tab"
                accessibilityState={{ selected: active }}
                onLongPress={() => emitter.emit({ type: 'tabLongPress', target: route.key })}
                onPress={() => {
                  const event = emitter.emit({ type: 'tabPress', target: route.key, canPreventDefault: true })
                  if (!active && !event.defaultPrevented) {
                    tap()
                    navigateToTab(route.key)
                  }
                }}
              >
                <Glyph name={route.name as GlyphName} color={color} size={21} />
                <Text style={[s.label, { color }]}>{label}</Text>
              </Touch>
            )
          })}
        </View>
      </View>
    </View>
  )
}

export default function TabsLayout() {
  const onboarded = useAppState((s) => !!s.session?.onboardedAt)
  const targets = useMemo(
    () => ({
      journal: createRef<ComponentRef<typeof View>>(),
      report: createRef<ComponentRef<typeof View>>(),
      insights: createRef<ComponentRef<typeof View>>(),
      profile: createRef<ComponentRef<typeof View>>(),
    }),
    [],
  )
  if (!onboarded) return <Redirect href="/onboarding" />
  return (
    <Targets.Provider value={targets}>
      <Tabs
        tabBar={(props) => <TabBar {...props} />}
        screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: colors.bg } }}
      >
        <Tabs.Screen name="journal" options={{ title: 'Journal' }} />
        <Tabs.Screen name="report" options={{ title: 'Report' }} />
        <Tabs.Screen name="insights" options={{ title: 'Insights' }} />
        <Tabs.Screen name="profile" options={{ title: 'Profile' }} />
      </Tabs>
    </Targets.Provider>
  )
}

const s = StyleSheet.create({
  dock: { position: 'absolute', left: 0, right: 0, bottom: 0, alignItems: 'center', paddingTop: 14 },
  pill: {
    width: '100%',
    maxWidth: 430,
    padding: 5,
    ...glassRim,
  },
  track: { flexDirection: 'row' },
  indicator: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 0,
    borderRadius: radius.pill,
    backgroundColor: colors.accent,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: colors.accent,
    boxShadow: '0 2px 14px -4px #E7BE7C6B',
  },
  item: { flex: 1, minHeight: 54, paddingVertical: 6, alignItems: 'center', justifyContent: 'center', gap: 3 },
  label: { fontSize: 11, fontFamily: font.medium },
})
