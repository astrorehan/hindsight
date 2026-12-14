import { ViewportScroll, useVisible } from '@/components/viewport'
import * as Haptics from 'expo-haptics'
import { Image } from 'expo-image'
import * as WebBrowser from 'expo-web-browser'
import { memo, PropsWithChildren, ReactNode, useContext, useRef, useState, type ComponentRef } from 'react'
import { BlurTargetView } from 'expo-blur'
import { LinearGradient } from 'expo-linear-gradient'
import { Header, GlassFill, ScreenTarget, Targets, type Tab } from '@/components/chrome'
import { NightSky } from '@/components/observatory'
import {
  ActivityIndicator,
  Linking,
  Platform,
  RefreshControl,
  StyleProp,
  StyleSheet,
  Text,
  TextStyle,
  View,
  ViewStyle,
} from 'react-native'
import { SafeAreaView, useSafeAreaInsets, type Edge } from 'react-native-safe-area-context'
import { AppConfig } from '@/constants/app-config'
import {
  colors,
  displayType,
  figureType,
  outline,
  radius,
  space,
  gutter,
  pageWidth,
  font,
  raised,
  numeric,
} from '@/constants/theme'
import { Mark } from '@/components/brand'
import { Glyph, type GlyphName } from '@/components/glyph'
import { PageTransition, Touch, useQuiet } from '@/components/motion'

export function tap(style: 'light' | 'medium' | 'success' | 'warning' = 'light') {
  if (Platform.OS === 'web') return
  try {
    if (style === 'success' || style === 'warning') {
      void Haptics.notificationAsync(
        style === 'success' ? Haptics.NotificationFeedbackType.Success : Haptics.NotificationFeedbackType.Warning,
      )
    } else {
      void Haptics.impactAsync(
        style === 'medium' ? Haptics.ImpactFeedbackStyle.Medium : Haptics.ImpactFeedbackStyle.Light,
      )
    }
  } catch {
    // haptics are best effort
  }
}

export async function openLink(url: string) {
  try {
    await WebBrowser.openBrowserAsync(url, {
      toolbarColor: colors.bg,
      controlsColor: colors.accent,
      enableBarCollapsing: true,
    })
  } catch {
    await Linking.openURL(url).catch(() => {})
  }
}

// ---------------------------------------------------------------- layout

const TargetView = Platform.OS === 'android' && Platform.Version >= 31 ? BlurTargetView : View

export function Screen({
  children,
  scroll = true,
  footer,
  refreshing,
  onRefresh,
  edges = ['top'],
  header,
  tab,
  contentStyle,
  testID,
}: PropsWithChildren<{
  scroll?: boolean
  footer?: ReactNode
  refreshing?: boolean
  onRefresh?: () => void
  edges?: Edge[]
  header?: string
  tab?: Tab
  contentStyle?: StyleProp<ViewStyle>
  testID?: string
}>) {
  const self = useRef<ComponentRef<typeof View>>(null)
  const tabs = useContext(Targets)
  const target = tab && tabs ? tabs[tab] : self
  const [footerHeight, setFooterHeight] = useState(0)
  const insets = useSafeAreaInsets()
  return (
    <SafeAreaView style={styles.screen} edges={header ? ['top', 'bottom'] : edges} testID={testID}>
      <ScreenTarget.Provider value={target}>
        <View style={{ flex: 1 }}>
          <TargetView ref={target} style={{ flex: 1 }} collapsable={false}>
            {(tab || header) && (
              <LinearGradient pointerEvents="none" style={styles.sky} colors={['#1A1C20', colors.bg]} />
            )}
            <PageTransition>
              {scroll ? (
                <ViewportScroll
                  contentContainerStyle={[
                    styles.scrollContent,
                    contentStyle,
                    header && { paddingTop: 86 },
                    tab && { paddingBottom: 110 + insets.bottom },
                    !!footer && { paddingBottom: footerHeight + 18 },
                  ]}
                  showsVerticalScrollIndicator={false}
                  keyboardShouldPersistTaps="handled"
                  refreshControl={
                    onRefresh ? (
                      <RefreshControl
                        refreshing={!!refreshing}
                        onRefresh={onRefresh}
                        progressViewOffset={header ? 75 : 0}
                        tintColor={colors.accent}
                        colors={[colors.accent]}
                        progressBackgroundColor={colors.surface}
                      />
                    ) : undefined
                  }
                >
                  {children}
                </ViewportScroll>
              ) : (
                <View style={[styles.flexContent, contentStyle]}>{children}</View>
              )}
            </PageTransition>
          </TargetView>
          {header && (
            <View pointerEvents="box-none" style={styles.header}>
              <Header title={header} />
            </View>
          )}
          {footer && (
            <View style={styles.footer} onLayout={(e) => setFooterHeight(e.nativeEvent.layout.height)}>
              <GlassFill strength={90} />
              {footer}
            </View>
          )}
        </View>
      </ScreenTarget.Provider>
    </SafeAreaView>
  )
}

export function Tile({ name, color = colors.accent, size = 40 }: { name: GlyphName; color?: string; size?: number }) {
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size * 0.32,
        justifyContent: 'center',
        alignItems: 'center',
        borderWidth: 1,
        borderColor: outline(color),
        overflow: 'hidden',
      }}
    >
      <LinearGradient style={StyleSheet.absoluteFill} colors={[color + '42', color + '12']} />
      <Glyph name={name} size={size * 0.49} color={color} />
    </View>
  )
}

export function Status({ label, color = colors.accent }: { label: string; color?: string }) {
  return (
    <View style={[styles.status, { borderColor: color + '40', backgroundColor: '#101215CC' }]}>
      <View
        style={{ width: 6, height: 6, borderRadius: 4, backgroundColor: color, boxShadow: '0 0 6px ' + color + 'AA' }}
      />
      <Text style={[styles.badgeText, { color }]}>{label}</Text>
    </View>
  )
}

export function CardLight({ tint = colors.text }: { tint?: string }) {
  return (
    <LinearGradient
      pointerEvents="none"
      style={StyleSheet.absoluteFill}
      start={{ x: 0.25, y: 0 }}
      end={{ x: 0.8, y: 1 }}
      colors={[tint + '0C', tint + '00', '#00000018']}
    />
  )
}

export function Card({
  children,
  style,
  onPress,
  tone,
  testID,
}: PropsWithChildren<{
  style?: StyleProp<ViewStyle>
  onPress?: () => void
  tone?: 'accent' | 'good' | 'bad'
  testID?: string
}>) {
  const toneStyle =
    tone === 'accent'
      ? { borderColor: outline(colors.accent) }
      : tone === 'good'
        ? { borderColor: outline(colors.good) }
        : tone === 'bad'
          ? { borderColor: outline(colors.bad) }
          : null
  const light = <CardLight tint={tone ? colors[tone] : colors.text} />
  if (onPress) {
    return (
      <Touch
        testID={testID}
        onPress={() => {
          tap()
          onPress()
        }}
        style={[styles.card, toneStyle, style]}
      >
        {light}
        {children}
      </Touch>
    )
  }
  return (
    <View testID={testID} style={[styles.card, toneStyle, style]}>
      {light}
      {children}
    </View>
  )
}

type BoxProps = PropsWithChildren<{ style?: StyleProp<ViewStyle>; gap?: number; testID?: string }>

export function Row({ children, style, gap = space.sm, testID }: BoxProps) {
  return (
    <View testID={testID} style={[{ flexDirection: 'row', alignItems: 'center', gap }, style]}>
      {children}
    </View>
  )
}

export function Col({ children, style, gap = space.sm, testID }: BoxProps) {
  return (
    <View testID={testID} style={[{ gap }, style]}>
      {children}
    </View>
  )
}

// ---------------------------------------------------------------- text

type TP = PropsWithChildren<{
  style?: StyleProp<TextStyle>
  numberOfLines?: number
  testID?: string
  selectable?: boolean
}>

export const H1 = ({ children, style, ...p }: TP) => (
  <Text {...p} style={[styles.h1, style]}>
    {children}
  </Text>
)
export const H2 = ({ children, style, ...p }: TP) => (
  <Text {...p} style={[styles.h2, style]}>
    {children}
  </Text>
)
export const H3 = ({ children, style, ...p }: TP) => (
  <Text {...p} style={[styles.h3, style]}>
    {children}
  </Text>
)
export const Body = ({ children, style, ...p }: TP) => (
  <Text {...p} style={[styles.body, style]}>
    {children}
  </Text>
)
export const Muted = ({ children, style, ...p }: TP) => (
  <Text {...p} style={[styles.muted, style]}>
    {children}
  </Text>
)
export const Label = ({ children, style, ...p }: TP) => (
  <Text {...p} style={[styles.label, style]}>
    {children}
  </Text>
)
// ---------------------------------------------------------------- controls

function BusyIndicator({ color }: { color: string }) {
  const { ref, visible } = useVisible()
  return (
    <View ref={ref} collapsable={false}>
      <ActivityIndicator animating={visible} color={color} size="small" />
    </View>
  )
}

export function Button({
  title,
  onPress,
  variant = 'primary',
  loading,
  disabled,
  icon,
  style,
  testID,
  size = 'lg',
}: {
  title: string
  onPress: () => void
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger'
  loading?: boolean
  disabled?: boolean
  icon?: ReactNode
  style?: StyleProp<ViewStyle>
  testID?: string
  size?: 'lg' | 'md' | 'sm'
}) {
  const v = buttonVariants[variant]
  const off = disabled || loading
  const primary = variant === 'primary'
  const chip = primary && size !== 'sm' && !loading
  const diameter = size === 'lg' ? 36 : 30
  return (
    <Touch
      testID={testID}
      accessibilityRole="button"
      accessibilityState={{ disabled: !!off, busy: !!loading }}
      disabled={off}
      onPress={() => {
        tap(variant === 'primary' ? 'medium' : 'light')
        onPress()
      }}
      style={[
        styles.button,
        size === 'md' && styles.buttonMd,
        size === 'sm' && styles.buttonSm,
        { backgroundColor: v.bg, borderColor: v.border },
        primary && styles.primary,
        chip && { paddingVertical: 7, paddingRight: 8, paddingLeft: 22, gap: 12 },
        off && !loading && styles.disabled,
        style,
      ]}
    >
      {primary && (
        <LinearGradient
          style={StyleSheet.absoluteFill}
          colors={['#FFE7BC', '#F1CA8D', '#E4B571']}
          locations={[0, 0.4, 1]}
        />
      )}
      <View style={[styles.buttonGroup, chip && styles.buttonGroupFill]}>
        {loading ? <BusyIndicator color={v.fg} /> : icon ? <View>{icon}</View> : null}
        <Text style={[styles.buttonText, size === 'sm' && styles.buttonTextSm, { color: v.fg }]}>{title}</Text>
      </View>
      {chip && (
        <View style={[styles.arrow, { width: diameter, height: diameter }]}>
          <Glyph name="arrow" color={colors.buttonLight} size={diameter * 0.56} />
        </View>
      )}
    </Touch>
  )
}

const buttonVariants = {
  primary: { bg: colors.accent, fg: colors.onAccent, border: colors.accent },
  secondary: { bg: '#FFFFFF08', fg: colors.text, border: '#FFFFFF3A' },
  ghost: { bg: colors.transparent, fg: colors.accent, border: colors.transparent },
  danger: { bg: colors.transparent, fg: colors.bad, border: outline(colors.bad) },
}

export function Chip({
  label,
  selected,
  onPress,
  disabled,
  testID,
  tone,
  compact,
  showCheck,
  narrow,
}: {
  label: string
  selected?: boolean
  onPress?: () => void
  disabled?: boolean
  testID?: string
  tone?: string
  compact?: boolean
  showCheck?: boolean
  narrow?: boolean
}) {
  return (
    <Touch
      testID={testID}
      accessibilityRole="button"
      accessibilityState={{ selected: !!selected, disabled: !!disabled }}
      disabled={disabled}
      onPress={() => {
        tap()
        onPress?.()
      }}
      style={[
        styles.chip,
        compact && styles.chipCompact,
        showCheck && { width: '48.5%', paddingHorizontal: 10 },
        narrow && { paddingHorizontal: 7, gap: 3, maxWidth: '48.5%' },
        selected && { backgroundColor: (tone ?? colors.accent) + '20', borderColor: tone ?? colors.accent },
        tone && !selected ? { borderColor: outline(tone) } : null,
        disabled && !selected && { opacity: 0.72 },
      ]}
    >
      {showCheck ? (
        <View
          style={{
            width: 16,
            height: 16,
            borderRadius: 9,
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: selected ? colors.accent : colors.transparent,
          }}
        >
          <Glyph
            name={selected ? 'check' : 'plus'}
            size={selected ? 12 : 14}
            color={selected ? colors.onAccent : colors.muted}
          />
        </View>
      ) : null}
      <Text style={[styles.chipText, narrow && { fontSize: 12 }, selected && { color: tone ?? colors.buttonLight }]}>
        {label}
      </Text>
    </Touch>
  )
}

export function Badge({
  label,
  fg = colors.textDim,
  bg = colors.surface2,
  testID,
}: {
  label: string
  fg?: string
  bg?: string
  testID?: string
}) {
  return (
    <View testID={testID} style={[styles.badge, { backgroundColor: bg, borderColor: fg + '36' }]}>
      <Text style={[styles.badgeText, { color: fg }]}>{label}</Text>
    </View>
  )
}

export function Stat({
  label,
  value,
  sub,
  color,
  compact,
  style,
}: {
  label: string
  value: string
  sub?: string
  color?: string
  /** Smaller value text, for rows of three. */
  compact?: boolean
  style?: StyleProp<ViewStyle>
}) {
  return (
    <View style={[styles.stat, style]}>
      <Text style={styles.statLabel}>{label}</Text>
      <Text
        style={[styles.statValue, compact && styles.statValueCompact, color ? { color } : null]}
        numberOfLines={1}
        adjustsFontSizeToFit
      >
        {value}
      </Text>
      {sub ? <Text style={styles.statSub}>{sub}</Text> : null}
    </View>
  )
}

export function KV({ k, v, color, mono }: { k: string; v: string; color?: string; mono?: boolean }) {
  return (
    <Row style={{ justifyContent: 'space-between' }}>
      <Muted>{k}</Muted>
      <Text
        style={[
          mono ? styles.mono : styles.body,
          {
            textAlign: 'right',
            flexShrink: 1,
            fontVariant: ['tabular-nums'],
            fontFamily: mono ? font.mono : /[0-9$%]/.test(v) ? font.number : font.medium,
            maxWidth: '82%',
          },
          color ? { color } : null,
        ]}
      >
        {v}
      </Text>
    </Row>
  )
}

export function SectionTitle({ title, right }: { title: string; right?: ReactNode }) {
  return (
    <Row style={{ justifyContent: 'space-between', marginTop: space.lg, marginBottom: space.xs }}>
      <Text style={styles.section}>{title}</Text>
      {right}
    </Row>
  )
}

export function Wordmark({ small = false }: { small?: boolean }) {
  return (
    <Row gap={6}>
      <Mark size={small ? 25 : 34} />
      <Text style={[styles.wordmark, small && displayType(16)]}>Hindsight</Text>
    </Row>
  )
}

export function ErrorBox({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <Card tone="bad">
      <Row gap={12}>
        <Tile name="activity" color={colors.bad} />
        <Body style={{ color: colors.textDim, flex: 1 }}>{message}</Body>
      </Row>
      {onRetry ? (
        <Button
          title="Try again"
          variant="secondary"
          size="sm"
          onPress={onRetry}
          style={{ marginTop: space.sm, alignSelf: 'flex-start' }}
        />
      ) : null}
    </Card>
  )
}

export function Empty({ title, body, action }: { title: string; body?: string; action?: ReactNode }) {
  return (
    <View style={styles.empty}>
      <View style={{ width: '100%', maxWidth: 420, marginBottom: -14 }}>
        <NightSky height={144} size={80} />
      </View>
      <H3 style={{ textAlign: 'center' }}>{title}</H3>
      {body ? <Muted style={{ textAlign: 'center', maxWidth: 380 }}>{body}</Muted> : null}
      {action ? <View style={{ marginTop: space.sm }}>{action}</View> : null}
    </View>
  )
}

export const TokenAvatar = memo(function TokenAvatar({
  uri,
  symbol,
  size = 38,
}: {
  uri: string | null | undefined
  symbol: string | null | undefined
  size?: number
}) {
  const quiet = useQuiet()
  const letter = (symbol ?? '?').replace(/^\$/, '').slice(0, 1).toUpperCase()
  return (
    <View style={[styles.avatar, { width: size, height: size, borderRadius: size * 0.34 }]}>
      <Text style={[styles.avatarText, figureType(size * 0.42)]}>{letter}</Text>
      {uri && !uri.includes('missing') ? (
        <Image
          source={{ uri }}
          allowDownscaling
          style={StyleSheet.absoluteFill}
          contentFit="cover"
          recyclingKey={uri}
          cachePolicy="memory-disk"
          transition={quiet ? 0 : 160}
        />
      ) : null}
    </View>
  )
})

/** Required attribution on every screen that shows CoinGecko / GeckoTerminal data. */
export function Attribution({ onchain = true }: { onchain?: boolean }) {
  return (
    <View style={styles.attribution}>
      <Text style={styles.attrText}>
        Data provided by{' '}
        <Text style={styles.attrLink} onPress={() => openLink(AppConfig.links.coingeckoApi)}>
          CoinGecko
        </Text>
      </Text>
      {onchain ? (
        <Text style={styles.attrText}>
          On-chain data provided by{' '}
          <Text style={styles.attrLink} onPress={() => openLink(AppConfig.links.geckoterminal)}>
            GeckoTerminal
          </Text>
        </Text>
      ) : null}
    </View>
  )
}

export const listContent = {
  width: '100%',
  maxWidth: pageWidth,
  alignSelf: 'center',
  paddingHorizontal: gutter,
  paddingTop: space.xl,
  paddingBottom: 110,
} as const

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  header: { position: 'absolute', top: 12, left: 16, right: 16 },
  footer: { position: 'absolute', left: 0, right: 0, bottom: 0, borderTopWidth: 1, borderColor: '#FFFFFF21' },
  sky: { position: 'absolute', left: 0, right: 0, top: 0, height: 310 },
  scrollContent: { ...listContent, gap: 14, flexGrow: 1, paddingBottom: 40 },
  flexContent: { flex: 1 },
  card: {
    ...raised,
    overflow: 'hidden',
    padding: 17,
    gap: 12,
  },
  disabled: { opacity: 0.5 },
  divider: { height: 1, backgroundColor: colors.border, marginVertical: space.xs },
  wordmark: { color: colors.text, ...figureType(23) },
  h1: { color: colors.text, ...displayType(43) },
  h2: { color: colors.text, ...displayType(25) },
  h3: {
    color: colors.text,
    ...figureType(18),
    fontVariant: ['tabular-nums'],
    flexShrink: 1,
  },
  body: { color: colors.textDim, fontSize: 15, fontFamily: font.body, lineHeight: 22 },
  muted: { color: colors.muted, fontSize: 13, fontFamily: font.body, lineHeight: 19, flexShrink: 1 },
  label: { color: colors.muted, fontSize: 12, fontFamily: font.medium, letterSpacing: 0.5, flexShrink: 1 },
  mono: {
    color: colors.textDim,
    fontSize: 12,
    fontFamily: Platform.select({ android: font.mono, ios: 'Menlo', default: font.mono }),
  },
  section: { color: colors.text, ...figureType(22), flexShrink: 1 },
  button: {
    minHeight: 56,
    overflow: 'hidden',
    borderRadius: radius.pill,
    borderWidth: 1,
    paddingHorizontal: 21,
    paddingVertical: 9,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: space.sm,
  },
  buttonMd: { minHeight: 48, paddingHorizontal: 14 },
  buttonSm: { minHeight: 40, paddingHorizontal: 14 },
  primary: {
    boxShadow: '0 5px 20px -6px #F0B36466, 0 2px 3px #00000040',
  },
  buttonGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    flexShrink: 1,
  },
  // Only full-width primary buttons grow, to push the arrow to the edge. On Android a growing
  // child makes an auto-width button fill its whole row, which the web does not do.
  buttonGroupFill: { flexGrow: 1 },
  arrow: {
    borderRadius: radius.pill,
    backgroundColor: colors.onAccent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonText: { fontSize: 16, fontFamily: font.medium, flexShrink: 1, textAlign: 'center' },
  buttonTextSm: { fontSize: 13 },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 11,
    minHeight: 40,
    paddingVertical: 7,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    backgroundColor: '#FFFFFF09',
  },
  chipText: { color: colors.textDim, fontSize: 13, fontFamily: font.medium, flexShrink: 1 },
  chipCompact: {
    paddingHorizontal: 5,
    minHeight: 40,
    minWidth: 49,
    flexGrow: 1,
    maxWidth: 78,
    justifyContent: 'center',
  },
  status: {
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 99,
    paddingHorizontal: 10,
    paddingVertical: 5,
    gap: 7,
  },
  badge: {
    borderWidth: 1,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: radius.pill,
    alignSelf: 'flex-start',
    flexShrink: 1,
  },
  badgeText: { fontSize: 11, fontFamily: font.medium, letterSpacing: 0.25 },
  stat: { flex: 1, alignSelf: 'stretch', gap: 3 },
  statLabel: { color: colors.muted, fontSize: 11, fontFamily: font.medium, letterSpacing: 0.35 },
  statValue: {
    color: colors.text,
    ...numeric(26),
  },
  statValueCompact: numeric(19),
  statSub: { color: colors.muted, fontFamily: font.body, fontSize: 12 },
  empty: { alignItems: 'center', paddingVertical: 12, gap: 6 },
  avatar: {
    borderWidth: 1,
    borderColor: '#FFFFFF25',
    backgroundColor: colors.surface2,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  avatarText: { color: colors.muted },
  attribution: { alignItems: 'center', gap: 3, marginTop: space.lg },
  attrText: { color: colors.faint, fontFamily: font.body, fontSize: 11 },
  attrLink: { color: colors.textDim, textDecorationLine: 'underline' },
})
