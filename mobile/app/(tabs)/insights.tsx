import { Loadable } from '@/components/skeleton'
import { router } from 'expo-router'
import { startTransition, useEffect, useMemo, useState } from 'react'
import { StyleSheet, Text, View } from 'react-native'
import {
  Body,
  Button,
  Card,
  Col,
  Empty,
  H1,
  H3,
  Label,
  Muted,
  Row,
  Screen,
  SectionTitle,
  Stat,
  tap,
} from '@/components/ui'
import { GradingInfo, Info } from '@/components/details'
import { VerdictMix } from '@/components/verdict-mix'
import { Segments } from '@/components/meter'
import { colors, figureType, font, space } from '@/constants/theme'
import { pct, plural } from '@/lib/format'
import { computeInsights, suggestedRules } from '@/lib/insights'
import { actions, useAppState } from '@/lib/store'
import { isPreOutcome, thesisStage } from '@/lib/thesis'

export default function InsightsScreen() {
  // Let the screen paint before aggregating the local journal. A tab revisit
  // can reuse the mounted content without replaying a loading state.
  const [ready, setReady] = useState(false)
  useEffect(() => {
    const frame = requestAnimationFrame(() => startTransition(() => setReady(true)))
    return () => cancelAnimationFrame(frame)
  }, [])
  return (
    <Screen tab="insights" testID="insights-screen">
      <Row style={{ justifyContent: 'space-between' }}>
        <H1>Insights</H1>
        <GradingInfo />
      </Row>

      <Loadable layout="insights" loading={!ready}>
        <InsightsBody />
      </Loadable>
    </Screen>
  )
}

function InsightsBody() {
  const owner = useAppState((s) => s.session?.owner)
  const theses = useAppState((s) => s.theses)
  const rules = useAppState((s) => s.rules)
  const mine = useMemo(() => theses.filter((t) => t.owner === owner), [theses, owner])
  const i = useMemo(() => computeInsights(mine), [mine])
  const suggestions = useMemo(() => suggestedRules(i, rules), [i, rules])
  const pending = useMemo(
    () => mine.filter((t) => isPreOutcome(t) && ['live', 'ready'].includes(thesisStage(t))).length,
    [mine],
  )
  const pendingNote = pending ? `${plural(pending, 'thesis', 'theses')} will count when graded.` : ''

  return (
    <Col gap={14}>
      <VerdictMix counts={i.quadrants} />

      {i.counted === 0 ? (
        <Empty
          title={pending ? 'Theses in progress' : 'No skill stats yet'}
          body={
            pendingNote ||
            (i.graded ? 'Demo and late entries are excluded.' : 'Seal a thesis to start tracking your decisions.')
          }
          action={<Button title="Write a paper thesis" onPress={() => router.push('/new')} />}
        />
      ) : (
        <>
          {i.headlines.length ? (
            <Card tone="accent">
              <Row style={{ alignItems: 'flex-start' }}>
                <Body style={{ flex: 1, color: colors.text }}>{i.headlines[0]}</Body>
                {i.headlines.length > 1 && (
                  <Info title="More patterns">
                    {i.headlines.slice(1).map((line, k) => (
                      <Body key={k}>{line}</Body>
                    ))}
                  </Info>
                )}
              </Row>
            </Card>
          ) : null}

          <Row gap={space.sm}>
            <Stat
              label="COUNTED"
              value={String(i.counted)}
              sub={i.excludedLate ? `${i.excludedLate} excluded` : undefined}
            />
            <Stat
              label="WIN RATE"
              value={i.winRate !== null ? `${i.winRate}%` : '—'}
              color={(i.winRate ?? 0) >= 50 ? colors.good : colors.bad}
            />
            <Stat
              label="AVG ON PLAN"
              value={pct(i.avgPlanReturnPct)}
              color={(i.avgPlanReturnPct ?? 0) >= 0 ? colors.good : colors.bad}
            />
          </Row>

          <SectionTitle title="By reason" />
          <Col gap={space.lg}>
            {i.reasons.map((r) => (
              <Col key={r.id} gap={4}>
                <Row style={{ justifyContent: 'space-between' }}>
                  <H3 style={{ ...figureType(15), flex: 1 }}>{r.label}</H3>
                  <Muted>
                    {r.wins}/{r.n} won
                  </Muted>
                </Row>
                <Segments
                  parts={[
                    [r.held, colors.good],
                    [r.failed, colors.bad],
                    [r.n - r.held - r.failed, colors.faint],
                  ]}
                  label={`${r.held} held, ${r.failed} failed`}
                />
                <Muted style={{ fontSize: 12 }}>
                  {r.holdRate !== null ? `${r.held} held · ${r.failed} failed · ${r.holdRate}% held` : 'Unverified'}
                </Muted>
              </Col>
            ))}
          </Col>

          <SectionTitle title="Wins by conviction" />
          <Card>
            <Row gap={space.sm} style={{ alignItems: 'flex-end', minHeight: 140, marginTop: space.sm }}>
              {i.conviction.map((c) => (
                <View key={c.level} style={{ flex: 1, alignItems: 'center', gap: 4 }}>
                  <Muted style={{ fontSize: 11 }}>{c.winRate !== null ? `${c.winRate}%` : '—'}</Muted>
                  <View
                    style={{
                      width: '70%',
                      height: Math.max(4, ((c.winRate ?? 0) / 100) * 80),
                      backgroundColor: c.n ? colors.accent : colors.surface2,
                      borderRadius: 4,
                    }}
                  />
                  <Label>{c.level}/5</Label>
                  <Muted style={{ fontSize: 10 }}>n={c.n}</Muted>
                </View>
              ))}
            </Row>
          </Card>
        </>
      )}

      <SectionTitle
        title="Your rules"
        right={
          <Text style={s.link} onPress={() => router.push('/rules')}>
            Manage
          </Text>
        }
      />
      {suggestions.map((r) => (
        <Card key={r.reasonId} tone="bad">
          <Body>{r.text}</Body>
          <Button
            title="Make it a rule"
            size="sm"
            variant="secondary"
            style={{ alignSelf: 'flex-start' }}
            onPress={() => {
              actions.addRule(r)
              tap('success')
            }}
          />
        </Card>
      ))}
      {rules.length === 0 && suggestions.length === 0 ? (
        <Muted>Add a rule to get a reminder as you write.</Muted>
      ) : (
        rules.map((r) => (
          <Card key={r.id} style={{ padding: space.md }}>
            <Row gap={space.sm}>
              <Text style={{ color: colors.good }}>●</Text>
              <Body style={{ flex: 1 }}>{r.text}</Body>
            </Row>
          </Card>
        ))
      )}
    </Col>
  )
}

const s = StyleSheet.create({
  link: { color: colors.accent, fontSize: 13, fontFamily: font.medium },
})
