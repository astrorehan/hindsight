import { useToast } from '@/components/toast'
import { Touch } from '@/components/motion'
import { Body, Button, Card, Col, Empty, Muted, Row, Screen, SectionTitle, Tile, tap } from '@/components/ui'
import { colors, raised, space } from '@/constants/theme'
import { REASONS } from '@/shared/reasons'
import { PUMP_GUARD_RULE } from '@/lib/insights'
import { actions, useAppState } from '@/lib/store'

export default function RulesScreen() {
  const toast = useToast()
  const rules = useAppState((s) => s.rules)
  const hasPump = rules.some((r) => r.kind === 'pump_guard')
  const avoidable = REASONS.filter((r) => !rules.some((x) => x.kind === 'avoid_reason' && x.reasonId === r.id))

  return (
    <Screen header="Your rules" testID="rules-screen">
      <Muted>Rules warn you as you write. You can still seal.</Muted>
      <SectionTitle title={`Active (${rules.length})`} />
      {rules.length === 0 ? (
        <Empty title="No rules yet" body="Pick a reminder below." />
      ) : (
        rules.map((r) => (
          <Card key={r.id} style={{ padding: space.md }}>
            <Row gap={space.sm}>
              <Body style={{ flex: 1 }}>{r.text}</Body>
              <Button
                title="Remove"
                variant="danger"
                size="sm"
                onPress={() => {
                  actions.removeRule(r.id)
                  toast('Rule removed')
                }}
              />
            </Row>
          </Card>
        ))
      )}

      <SectionTitle title="Add a rule" />
      <Col>
        {!hasPump ? (
          <Touch
            style={{ ...raised, padding: 12, borderRadius: 17 }}
            onPress={() => {
              actions.addRule(PUMP_GUARD_RULE)
              tap('success')
              toast('Rule added')
            }}
          >
            <Row>
              <Tile name="plus" size={32} />
              <Body style={{ flex: 1, color: colors.text }}>{PUMP_GUARD_RULE.text}</Body>
            </Row>
            <Muted style={{ paddingLeft: 40 }}>Uses the 1h/6h price change in the snapshot.</Muted>
          </Touch>
        ) : null}
        {avoidable.map((r) => (
          <Touch
            style={{ ...raised, padding: 12, borderRadius: 17 }}
            key={r.id}
            onPress={() => {
              actions.addRule({ kind: 'avoid_reason', reasonId: r.id, text: `Don't buy on "${r.label}" alone.` })
              tap('success')
              toast('Rule added')
            }}
          >
            <Row>
              <Tile name="plus" size={32} />
              <Body style={{ flex: 1, color: colors.text }}>Don’t buy on “{r.label}” alone</Body>
            </Row>
          </Touch>
        ))}
      </Col>
    </Screen>
  )
}
