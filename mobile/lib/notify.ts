// Local notification when a thesis horizon ends ("your $PUNCH thesis is ready to grade").
// Scheduled on the device; no push server involved.
import { router } from 'expo-router'
import { useEffect } from 'react'
import { Platform } from 'react-native'
import { colors } from '@/constants/theme'
import type { Thesis } from '@/shared/types'
import { horizonEndMs } from '@/lib/thesis'

const notifications = () => import('expo-notifications')

async function ensurePermission(): Promise<boolean> {
  try {
    const Notifications = await notifications()
    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync('grades', {
        name: 'Thesis grades',
        importance: Notifications.AndroidImportance.HIGH,
        lightColor: colors.accent,
      })
    }
    const current = await Notifications.getPermissionsAsync()
    if (current.granted) return true
    if (!current.canAskAgain) return false
    const asked = await Notifications.requestPermissionsAsync()
    return asked.granted
  } catch {
    return false
  }
}

export async function scheduleHorizonNotification(t: Thesis): Promise<void> {
  const at = horizonEndMs(t) + 3 * 60_000 // final grades need a couple of minutes of closed candles
  if (at <= Date.now() + 30_000) return
  if (!(await ensurePermission())) return
  try {
    const Notifications = await notifications()
    await Notifications.scheduleNotificationAsync({
      identifier: `thesis-${t.id}`,
      content: {
        title: `Your $${t.symbol} thesis is ready`,
        body: 'The horizon is over. See whether your reasons held up, or whether it was luck.',
        data: { thesisId: t.id },
      },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: new Date(at), channelId: 'grades' },
    })
  } catch {
    // best effort
  }
}

export async function cancelHorizonNotification(id: string): Promise<void> {
  const Notifications = await notifications()
  await Notifications.cancelScheduledNotificationAsync(`thesis-${id}`).catch(() => {})
}

/** Tapping the notification opens the thesis. */
export function useNotificationRouting() {
  useEffect(() => {
    let disposed = false
    let subscription: { remove(): void } | undefined
    void notifications().then((Notifications) => {
      if (disposed) return
      Notifications.setNotificationHandler({
        handleNotification: async () => ({
          shouldShowBanner: true,
          shouldShowList: true,
          shouldPlaySound: false,
          shouldSetBadge: false,
        }),
      })
      const open = (data: unknown) => {
        const id = (data as { thesisId?: string } | null)?.thesisId
        if (id) router.push(`/thesis/${id}`)
      }
      const last = Notifications.getLastNotificationResponse()
      if (last) open(last.notification.request.content.data)
      subscription = Notifications.addNotificationResponseReceivedListener((r) =>
        open(r.notification.request.content.data),
      )
    })
    return () => {
      disposed = true
      subscription?.remove()
    }
  }, [])
}
