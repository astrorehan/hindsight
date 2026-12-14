import { useFonts } from 'expo-font'
import { PerformanceOverlay } from '@/components/performance'
import { ToastProvider } from '@/components/toast'
import { MotionProvider, useForeground, useQuiet } from '@/components/motion'
import { Stack } from 'expo-router'
import * as SplashScreen from 'expo-splash-screen'
import { StatusBar } from 'expo-status-bar'
import { useEffect, useState } from 'react'
import 'react-native-reanimated'
import { AppProviders } from '@/components/app-providers'
import { colors, figureType, font } from '@/constants/theme'
import { useAutoGrade } from '@/lib/grading'
import { useNotificationRouting } from '@/lib/notify'
import { hydrate, useAppState } from '@/lib/store'

SplashScreen.preventAutoHideAsync().catch(() => {})

// Start device storage as soon as the root module loads, alongside font loading.
void hydrate()

export default function RootLayout() {
  const [loaded, fontError] = useFonts({
    [font.display]: require('../assets/fonts/BricolageGrotesque-ExtraBold.ttf'),
    [font.number]: require('../assets/fonts/BricolageGrotesque-Bold.ttf'),
    [font.body]: require('../assets/fonts/DMSans-Regular.ttf'),
    [font.medium]: require('../assets/fonts/DMSans-SemiBold.ttf'),
  })
  const hydrated = useAppState((s) => s.hydrated)
  const [painted, setPainted] = useState(false)
  const ready = hydrated && (loaded || !!fontError)
  useEffect(() => {
    if (!ready) return
    let frame = requestAnimationFrame(() => {
      SplashScreen.hideAsync().catch(() => {})
      frame = requestAnimationFrame(() => setPainted(true))
    })
    return () => cancelAnimationFrame(frame)
  }, [ready])

  if (!ready) return null
  return (
    <MotionProvider>
      <AppProviders painted={painted}>
        <ToastProvider>
          <Navigation />
          {painted && <BackgroundTasks />}
        </ToastProvider>
        <PerformanceOverlay />
        <StatusBar style="light" />
      </AppProviders>
    </MotionProvider>
  )
}

function BackgroundTasks() {
  const signedIn = useAppState((s) => !!s.session)
  const foreground = useForeground()
  useAutoGrade(signedIn && foreground)
  useNotificationRouting()
  return null
}

function Navigation() {
  const quiet = useQuiet()

  return (
    <Stack
      screenOptions={{
        headerShown: false,
        headerTintColor: colors.text,
        headerShadowVisible: false,
        headerTitleStyle: figureType(19),
        contentStyle: { backgroundColor: colors.bg },
        animation: quiet ? 'none' : 'slide_from_right',
      }}
    >
      <Stack.Screen name="index" options={{ headerShown: false }} />
      <Stack.Screen name="onboarding" options={{ headerShown: false, animation: quiet ? 'none' : 'fade' }} />
      <Stack.Screen name="(tabs)" options={{ headerShown: false, animation: quiet ? 'none' : 'fade' }} />
      <Stack.Screen name="new" options={{ title: 'New paper thesis' }} />
      <Stack.Screen name="compose" options={{ title: 'Why are you buying?' }} />
      <Stack.Screen name="thesis/[id]" options={{ title: 'Thesis' }} />
      <Stack.Screen name="rules" options={{ title: 'Your rules' }} />
    </Stack>
  )
}
