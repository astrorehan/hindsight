import { createRef, lazy, Suspense, useImperativeHandle, useState } from 'react'

const Counters = lazy(() => import('./performance-counters'))
const control = createRef<{ toggle: () => void }>()

export function togglePerformance() {
  control.current?.toggle()
}

// Keep the switch outside navigation and persistence. No frame probes, styles,
// or foreground subscriptions are mounted until the first long press.
export function PerformanceOverlay() {
  const [enabled, setEnabled] = useState(false)
  useImperativeHandle(control, () => ({ toggle: () => setEnabled((v) => !v) }), [])
  return enabled ? (
    <Suspense fallback={null}>
      <Counters />
    </Suspense>
  ) : null
}
