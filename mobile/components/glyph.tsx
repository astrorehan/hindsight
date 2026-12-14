import Svg, { Path } from 'react-native-svg'
import { colors } from '@/constants/theme'

const lines = {
  info: 'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0ZM12 11v5m0-9v.5',
  back: 'M15 5l-7 7 7 7',
  journal: 'M6 3h12a2 2 0 0 1 2 2v16H6a3 3 0 0 1-3-3V6a3 3 0 0 1 3-3Zm-3 15a3 3 0 0 1 3-3h14M8 8h7M8 11h4',
  report: 'M3 20h18M5 16v-5m7 5V4m7 12V8',
  insights: 'M10 3C9 9 8 10 2 11c6 1 7 2 8 8 1-6 2-7 8-8-6-1-7-2-8-8Zm9 12v6m-3-3h6M18 2v4m-2-2h4',
  profile: 'M16.5 7.5a4.5 4.5 0 1 1-9 0 4.5 4.5 0 0 1 9 0ZM4 21a8 6.5 0 0 1 16 0Z',
  wallet: 'M20 8H5a2 2 0 1 1 0-4h12v4M3 6v12a2 2 0 0 0 2 2h15V8m0 4h-5v4h5',
  arrow: 'M4 12h16m-7-7 7 7-7 7',
  next: 'm9 5 7 7-7 7',
  down: 'm5 9 7 7 7-7',
  up: 'm5 15 7-7 7 7',
  check: 'm4 12 5 5L20 6',
  plus: 'M4 12h16M12 4v16',
  close: 'M6 6l12 12M6 18 18 6',
  link: 'M14 4h6v6M20 4 9 15M9 5H4v15h15v-5',
  lock: 'M5 10h14v11H5zM8 10V7a4 4 0 0 1 8 0v3m-4 4v3',
  search: 'M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0Zm-2 5 6 6',
  clock: 'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0ZM12 7v5l3 2',
  shield: 'm12 2 8 3v6q0 6-8 11-8-5-8-11V5Zm-4 9 3 3 5-5',
  pencil: 'm4 16 12-12a3 3 0 0 1 4 4L8 20l-5 1Zm9-9 4 4',
  focus: 'M9 3H3v6m12-6h6v6M3 15v6h6m6 0h6v-6m-5-3a4 4 0 1 1-8 0 4 4 0 1 1 8 0Z',
  checkCircle: 'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0ZM8 12l3 3 5-6',
  trend: 'm3 18 6-6 4 3 8-10m-7 0h7v7',
  dot: 'M15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
  stack: 'm2 8 10-5 10 5-10 5ZM2 12l10 5 10-5M2 16l10 5 10-5',
  flag: 'M5 21V4q4-2 8 0t7 0v10q-3 2-7 0t-8 0',
  note: 'M5 3h14v13l-5 5H5ZM14 21v-5h5M9 8h6m-6 4h4',
  activity: 'M2 12h5l3-8 4 16 3-8h5',
  refresh: 'M20 10a8 8 0 1 0-1 7m1-13v6h-6',
}
export type GlyphName = keyof typeof lines

export function Glyph({ name, size = 20, color = colors.text }: { name: GlyphName; size?: number; color?: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path d={lines[name]} stroke={color} strokeWidth={1.9} strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  )
}
