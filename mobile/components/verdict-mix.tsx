import { memo } from 'react'
import { StyleSheet, Text, View, useWindowDimensions } from 'react-native'
import { Mark, Wash } from '@/components/brand'
import { CountUp, Segments } from '@/components/meter'
import { Rise } from '@/components/motion'
import { Col, Label, Muted, Row } from '@/components/ui'
import { colors, facets, figureType, font, gutter, QUADRANT_STYLE } from '@/constants/theme'
import { QUADRANT_COPY } from '@/shared/reasons'
import type { Quadrant } from '@/shared/types'

// The same held/failed × won/lost matrix turned clockwise by 45 degrees.
// Coordinates are in quarters of the full diagonal. Only the fills rotate.
const positions = [
  ['skill', 1, 0, 'Held · Won'],
  ['bad_beat', 2, 1, 'Held · Lost'],
  ['luck', 0, 1, 'Failed · Won'],
  ['mistake', 1, 2, 'Failed · Lost'],
] as const

export const VerdictDiamond = memo(function VerdictDiamond({ counts }: { counts?: Record<Quadrant, number> }) {
  const { width, fontScale } = useWindowDimensions()
  const size = Math.min(386, width - 2 * gutter)
  const side = (size / 2 - 4) / Math.SQRT2
  const badge = Math.round(size * 0.155)
  const compact = size < 325
  const legend = fontScale > 1.14 || size < 275
  return (
    <Col gap={10}>
      <View style={[s.board, { width: size, height: size }]}>
        {positions.map(([q, x, y, detail], index) => {
          const { ink, glow, base } = facets[q]
          const title = QUADRANT_COPY[q].title
          const count = counts?.[q] ?? 0
          const digits = String(count).length
          const numberSize = Math.min(compact ? 29 : 35, size / (3 * digits)) / (legend ? fontScale : 1)
          const position = { left: (x * size) / 4, top: (y * size) / 4 }
          const tile = { width: side, height: side, borderRadius: size * 0.048 }
          if (!counts) {
            return (
              <View key={q} style={[s.facet, position]}>
                <View style={[s.cut, tile, { backgroundColor: colors.border, borderColor: colors.rim }]} />
              </View>
            )
          }
          return (
            <Rise key={q} index={index} style={[s.facet, position]}>
              <View style={[s.cut, tile, { backgroundColor: base, borderColor: QUADRANT_STYLE[q].fg }]}>
                <Wash radial from={glow} to={base} />
              </View>
              <View
                accessible
                accessibilityLabel={`${title}, ${count}. ${detail}`}
                style={{ alignItems: 'center', marginBottom: legend ? 0 : 7 }}
              >
                <CountUp key={count} value={count} color={ink} size={numberSize} />
                {!legend && (
                  <>
                    <Text style={[figureType(compact ? 15 : 18), { color: ink }]}>{title}</Text>
                    <Text style={{ fontFamily: font.medium, fontSize: compact ? 11 : 12, color: ink }}>{detail}</Text>
                  </>
                )}
              </View>
            </Rise>
          )
        })}
        <View style={[s.eye, { width: badge, height: badge }]}>{counts && <Mark size={badge * 0.72} />}</View>
      </View>
      {legend &&
        counts &&
        positions.map(([q, , , detail]) => (
          <Row key={q} style={{ justifyContent: 'space-between', flexWrap: 'wrap' }}>
            <Text style={[figureType(16), { color: QUADRANT_STYLE[q].fg }]}>
              {QUADRANT_COPY[q].title} · {counts[q]}
            </Text>
            <Muted>{detail}</Muted>
          </Row>
        ))}
    </Col>
  )
})

export const VerdictMix = memo(function VerdictMix({ counts }: { counts: Record<Quadrant, number> }) {
  const verified = positions.reduce((total, [q]) => total + counts[q], 0)
  return (
    <Col gap={12} testID="quadrant-grid">
      <Row style={{ justifyContent: 'space-between' }}>
        <Label>VERDICT MIX</Label>
        <Muted>{verified} graded with checks</Muted>
      </Row>
      <Segments
        parts={positions.map(([q]) => [counts[q], QUADRANT_STYLE[q].fg])}
        label={positions.map(([q]) => QUADRANT_COPY[q].title + ' ' + counts[q]).join(', ')}
      />
      <VerdictDiamond counts={counts} />
      {counts.unverified_win + counts.unverified_loss > 0 ? (
        <Muted style={{ fontSize: 12 }}>
          + {counts.unverified_win} unverified win{counts.unverified_win === 1 ? '' : 's'}, {counts.unverified_loss}{' '}
          unverified loss
          {counts.unverified_loss === 1 ? '' : 'es'}
        </Muted>
      ) : null}
    </Col>
  )
})

const s = StyleSheet.create({
  board: { alignSelf: 'center', alignItems: 'center', justifyContent: 'center' },
  facet: { position: 'absolute', width: '50%', height: '50%', alignItems: 'center', justifyContent: 'center' },
  cut: {
    position: 'absolute',
    transform: [{ rotate: '45deg' }],
    borderWidth: 1,
    overflow: 'hidden',
    boxShadow: '0 6px 15px -6px #0008',
  },
  eye: {
    position: 'absolute',
    borderWidth: 1,
    borderColor: colors.accent,
    borderRadius: 60,
    backgroundColor: colors.bg,
    alignItems: 'center',
    justifyContent: 'center',
    boxShadow: '0 3px 12px #0008',
  },
})
