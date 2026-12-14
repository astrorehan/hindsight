import { useEffect, useRef, useState } from 'react'
import { FlatList, ScrollView, type View } from 'react-native'
import { useScreenActive } from '@/components/motion'

export { FlatList as ViewportList, ScrollView as ViewportScroll }

export function useVisible() {
  const active = useScreenActive()
  const ref = useRef<View>(null)
  const [visible, setVisible] = useState(true)
  useEffect(() => {
    const node = ref.current
    if (!active || !node || typeof IntersectionObserver === 'undefined') return
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting))
    observer.observe(node as unknown as Element)
    return () => observer.disconnect()
  }, [active])
  return { ref, visible: active && visible }
}
