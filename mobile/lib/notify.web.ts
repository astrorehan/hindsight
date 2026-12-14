// Local horizon reminders only exist on the phone. Keep the native module
// and its event handlers out of the browser build.
import type { Thesis } from '@/shared/types'

export async function scheduleHorizonNotification(_thesis: Thesis) {}
export async function cancelHorizonNotification(_id: string) {}
export function useNotificationRouting() {}
