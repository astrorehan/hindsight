import { useState, type PropsWithChildren } from 'react'
import { StyleSheet, Text } from 'react-native'
import { Sheet } from '@/components/sheet'
import { Glyph, type GlyphName } from '@/components/glyph'
import { Rise, Touch } from '@/components/motion'
import { Body, Col, H3, Muted, Tile, tap } from '@/components/ui'
import { colors, font, QUADRANT_STYLE, radius, space } from '@/constants/theme'
import { QUADRANT_COPY } from '@/shared/reasons'

// Keep explanations close to the choice they describe without pushing controls down.
export function Info({
  title,
  label,
  children,
  badge = false,
}: PropsWithChildren<{
  title: string
  label?: string
  badge?: boolean
}>) {
  const [open, setOpen] = useState(false)
  const close = () => setOpen(false)
  return (
    <>
      <Touch
        accessibilityLabel={title}
        accessibilityState={{ expanded: open }}
        hitSlop={8}
        style={[s.trigger, badge && s.badge]}
        onPress={() => {
          tap()
          setOpen(true)
        }}
      >
        {label && <Text style={[s.link, badge && s.badgeText]}>{label}</Text>}
        <Glyph name="info" size={badge ? 15 : 18} color={badge ? colors.accent : colors.muted} />
      </Touch>
      {open && (
        <Sheet title={title} onClose={close}>
          {children}
        </Sheet>
      )}
    </>
  )
}

export function Disclosure({
  title,
  summary,
  icon,
  children,
  testID,
}: PropsWithChildren<{
  title: string
  summary?: string
  icon?: GlyphName
  testID?: string
}>) {
  const [expanded, setExpanded] = useState(false)
  return (
    <Col gap={space.sm}>
      <Touch
        style={s.toggle}
        accessibilityLabel={title}
        accessibilityState={{ expanded }}
        accessibilityValue={summary && !expanded ? { text: summary } : undefined}
        testID={testID}
        onPress={() => {
          tap()
          setExpanded(!expanded)
        }}
      >
        {icon && <Tile name={icon} size={34} />}
        <H3 style={{ flex: 1, ...(icon ? { fontSize: 16 } : {}) }}>{title}</H3>
        {summary && !expanded && <Muted style={{ color: colors.accent }}>{summary}</Muted>}
        <Glyph name={expanded ? 'up' : 'down'} size={17} color={colors.muted} />
      </Touch>
      {expanded && <Rise style={{ gap: space.md }}>{children}</Rise>}
    </Col>
  )
}

export function GradingInfo({ label }: { label?: string }) {
  return (
    <Info title="How grading works" label={label}>
      {(['skill', 'luck', 'bad_beat', 'mistake'] as const).map((q) => (
        <Col key={q} gap={2}>
          <H3 style={{ color: QUADRANT_STYLE[q].fg }}>{QUADRANT_COPY[q].title}</H3>
          <Muted>{QUADRANT_COPY[q].line}</Muted>
        </Col>
      ))}
      <Body>At least half your checkable reasons must hold. A win means your plan made a profit.</Body>
      <Muted>
        Demo buys and theses written over 15 minutes after entry get graded but don’t count toward skill stats.
      </Muted>
    </Info>
  )
}

const s = StyleSheet.create({
  trigger: {
    flexDirection: 'row',
    gap: 6,
    alignItems: 'center',
    alignSelf: 'center',
    minHeight: 28,
    paddingHorizontal: 2,
  },
  link: { color: colors.muted, fontFamily: font.medium, fontSize: 13 },
  badge: {
    borderWidth: 1,
    borderColor: colors.accent + '36',
    backgroundColor: colors.accentDim,
    borderRadius: radius.pill,
    paddingHorizontal: 10,
  },
  badgeText: { color: colors.accent, fontSize: 12 },
  toggle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    borderTopWidth: 1,
    borderColor: colors.border,
    paddingTop: space.sm,
    minHeight: 46,
  },
})
