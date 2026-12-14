import type { Quadrant, Verdict } from '@/shared/types'

// All paints are opaque sRGB hex. The two ends of every wash must work behind text.
export const PALETTES = {
  onyx: {
    bg: '#0D0F10',
    surface: '#191B1C',
    surface2: '#242728',
    border: '#323637',
    borderStrong: '#4B5050',
    text: '#F9F6EE',
    textDim: '#DDDED9',
    muted: '#BABCB8',
    faint: '#9FA39F',
    accent: '#E7BE7C',
    accentDim: '#382C1C',
    accentMid: '#73542C',
    onAccent: '#201A10',
    buttonLight: '#F9E2B3',
    buttonDeep: '#CC9852',
    good: '#71D4AA',
    goodDim: '#153B30',
    gold: '#F4D570',
    goldDim: '#413416',
    beat: '#84C5F2',
    beatDim: '#19364B',
    bad: '#F58E82',
    badDim: '#492724',
    info: '#A3C6CD',
    infoDim: '#24373B',
    sky: '#403222',
    cardLight: '#3B3022',
    cardEdge: '#55452F',
    iconLight: '#58422A',
    iconTip: '#FFF1CB',
    iconBase: '#B77A36',
    moonLight: '#F3D69B',
    moonShade: '#785127',
    maskLight: '#40372B',
    maskShade: '#171917',
  },
  harbor: {
    bg: '#08171E',
    surface: '#112630',
    surface2: '#1A343E',
    border: '#28444D',
    borderStrong: '#41616A',
    text: '#FFF8E9',
    textDim: '#DCE8E7',
    muted: '#AEC4C9',
    faint: '#99B0B8',
    accent: '#FF9554',
    accentDim: '#482D1E',
    accentMid: '#87441E',
    onAccent: '#271406',
    buttonLight: '#FFB261',
    buttonDeep: '#FF793D',
    good: '#71E0A8',
    goodDim: '#103F32',
    gold: '#FFCF63',
    goldDim: '#413314',
    beat: '#7CCAFF',
    beatDim: '#123B59',
    bad: '#FF908B',
    badDim: '#4D2325',
    info: '#83D9D6',
    infoDim: '#123A40',
    sky: '#104653',
    cardLight: '#134350',
    cardEdge: '#2B5965',
    iconLight: '#216071',
    iconTip: '#FFDF8B',
    iconBase: '#EB552B',
    moonLight: '#FFBD65',
    moonShade: '#9B4320',
    maskLight: '#27434A',
    maskShade: '#101E25',
  },
  grove: {
    bg: '#0C1912',
    surface: '#152B20',
    surface2: '#20392A',
    border: '#304D3A',
    borderStrong: '#48684D',
    text: '#F8F9E8',
    textDim: '#E1EAD7',
    muted: '#B8C9B8',
    faint: '#A1B49F',
    accent: '#C3DE78',
    accentDim: '#303B1C',
    accentMid: '#53692A',
    onAccent: '#172309',
    buttonLight: '#DDEA91',
    buttonDeep: '#A3CD58',
    good: '#68E1B4',
    goodDim: '#103D30',
    gold: '#FFD068',
    goldDim: '#40341B',
    beat: '#89CEFF',
    beatDim: '#163A50',
    bad: '#FF9589',
    badDim: '#482A26',
    info: '#94DED2',
    infoDim: '#143B34',
    sky: '#254921',
    cardLight: '#23442B',
    cardEdge: '#40623B',
    iconLight: '#456827',
    iconTip: '#FFF3AB',
    iconBase: '#81B64D',
    moonLight: '#E0EB91',
    moonShade: '#457539',
    maskLight: '#314D35',
    maskShade: '#12251B',
  },
}

// After changing this selection run mobile/scripts/make-icons.mjs for the static assets and public pages.
export const ACTIVE_PALETTE: keyof typeof PALETTES = 'onyx'
const palette = PALETTES[ACTIVE_PALETTE]

export const colors = {
  ...palette,
  transparent: 'transparent',
  shadow: '#00000061',
  scrim: palette.bg + 'C9',
  divider: palette.text + '26',
  rim: '#3C4042',
  // Pip keeps his copper feathers in all three palettes.
  coatLight: '#FBD995',
  coat: '#F3A354',
  coatShade: '#B95225',
  feet: '#FFB751',
  wings: '#913F1F',
  ear: '#D96C35',
  belly: '#FCCA86',
  feathers: '#DE803D',
  star: '#FFF4D6',
  beak: '#FFA233',
  cheeks: '#FF8763',
  eyes: '#FFF2D9',
  glint: '#FFFDF6',
  stencil: '#FFFFFF',
}

export const outline = (color: string) => color + '59'
export const halo = (color: string) => color + '14'

export const radius = { sm: 10, md: 16, lg: 23, xl: 30, pill: 999 }
export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 }
export const gutter = 20
export const pageWidth = 600

export const font = {
  display: 'BricolageGrotesque-ExtraBold',
  number: 'BricolageGrotesque-Bold',
  body: 'DMSans-Regular',
  medium: 'DMSans-SemiBold',
  mono: 'monospace',
}

// Allow room for the typeface’s descenders on Android.
export const figureType = (fontSize: number) => ({
  fontFamily: font.number,
  fontSize,
  lineHeight: Math.ceil(fontSize * 1.24),
  letterSpacing: -fontSize * 0.01,
  includeFontPadding: true,
})
export const displayType = (fontSize: number) => ({
  ...figureType(fontSize),
  fontFamily: font.display,
  letterSpacing: -fontSize * 0.018,
  lineHeight: Math.ceil(fontSize * 1.11),
})

export const numeric = (size: number) => ({
  ...figureType(size),
  fontVariant: ['tabular-nums' as const],
  letterSpacing: -size * 0.026,
})

export const raised = {
  borderRadius: radius.lg,
  borderWidth: 1,
  borderColor: colors.rim,
  backgroundColor: colors.surface,
  boxShadow: '0 5px 14px -5px #0000006B',
} as const

// Local to the diamond. Test text against both ends of each radial fill.
export const facets = {
  skill: { ink: '#CBFFE7', glow: '#086B50', base: '#0B3C30' },
  bad_beat: { ink: '#D1EFFF', glow: '#195E9B', base: '#102F55' },
  luck: { ink: '#FFF0BE', glow: '#895707', base: '#4B300F' },
  mistake: { ink: '#FFDED6', glow: '#9B3939', base: '#552027' },
} as const

export const QUADRANT_STYLE: Record<Quadrant, { fg: string; bg: string }> = {
  skill: { fg: colors.good, bg: colors.goodDim },
  luck: { fg: colors.gold, bg: colors.goldDim },
  bad_beat: { fg: colors.beat, bg: colors.beatDim },
  mistake: { fg: colors.bad, bg: colors.badDim },
  unverified_win: { fg: colors.info, bg: colors.infoDim },
  unverified_loss: { fg: colors.muted, bg: colors.surface2 },
}

export const VERDICT_STYLE: Record<Verdict, { fg: string; label: string; icon: string }> = {
  held: { fg: colors.good, label: 'Held', icon: '✓' },
  failed: { fg: colors.bad, label: 'Failed', icon: '✕' },
  unverifiable: { fg: colors.muted, label: 'Unverifiable', icon: '–' },
  no_data: { fg: colors.muted, label: 'No data', icon: '…' },
}
