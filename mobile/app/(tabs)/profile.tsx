import { Loadable } from '@/components/skeleton'
import Constants from 'expo-constants'
import { LinearGradient } from 'expo-linear-gradient'
import { router } from 'expo-router'
import { useState } from 'react'
import { Confirm } from '@/components/sheet'
import { Pressable, StyleSheet, Text, useWindowDimensions } from 'react-native'
import { useSeekerWallet } from '@/components/seeker-wallet-provider'
import {
  Attribution,
  Badge,
  Body,
  Button,
  Col,
  Card,
  Tile,
  Status,
  H1,
  H3,
  KV,
  Muted,
  Row,
  Screen,
  openLink,
  tap,
} from '@/components/ui'
import { AppConfig } from '@/constants/app-config'
import { GradingInfo, Info } from '@/components/details'
import { Mark } from '@/components/brand'
import { Landscape } from '@/components/observatory'
import { togglePerformance } from '@/components/performance'
import { useToast } from '@/components/toast'
import { Rise } from '@/components/motion'
import { colors, figureType, font, radius, space } from '@/constants/theme'
import { api, explorerAddressUrl } from '@/lib/api'
import { shortAddr } from '@/lib/format'
import { actions, SOURCE_LABEL, useAppState } from '@/lib/store'

export default function ProfileScreen() {
  const session = useAppState((s) => s.session)
  const theses = useAppState((s) => s.theses)
  const ruleCount = useAppState((s) => s.rules.length)
  const wallet = useSeekerWallet()
  const toast = useToast()
  const [checking, setChecking] = useState(false)
  const mine = theses.filter((t) => t.owner === session?.owner)

  async function recheckSeeker() {
    if (!session) return
    setChecking(true)
    try {
      actions.updateSession({ seeker: await api.seeker(session.owner) })
      tap('success')
      toast('Seeker status updated')
    } catch {
      tap('warning')
      toast('Couldn’t check Seeker. Try again.')
    } finally {
      setChecking(false)
    }
  }

  async function disconnect() {
    await wallet.disconnect().catch(() => {})
    actions.signOut()
    router.replace('/onboarding')
  }

  const [confirming, setConfirming] = useState(false)
  async function eraseAll() {
    await wallet.disconnect().catch(() => {})
    actions.resetAll()
    router.replace('/onboarding')
  }

  const width = useWindowDimensions().width
  const sgt = session?.seeker?.sgt
  return (
    <Screen tab="profile" testID="profile-screen">
      <Row style={{ justifyContent: 'space-between' }}>
        <H1>Profile</H1>
        <Mark size={38} />
      </Row>
      <Rise
        style={{
          borderRadius: radius.xl,
          borderWidth: 1,
          borderColor: colors.cardEdge,
          boxShadow: '0 5px 14px -5px #0000006B',
          padding: 20,
          gap: 12,
          overflow: 'hidden',
        }}
      >
        <Landscape />
        <LinearGradient
          pointerEvents="none"
          colors={['#10101277', '#101012AA', '#10101222']}
          locations={[0, 0.51, 1]}
          style={StyleSheet.absoluteFill}
        />
        <Row style={{ justifyContent: 'space-between', flexWrap: 'wrap' }}>
          <Row gap={7}>
            <H3>Signing wallet</H3>
            <Info title="Signing wallet">
              <Body>
                You sign each seal. Hindsight pays the {AppConfig.sealNetworkName} fee and publishes only the thesis
                hash.
              </Body>
            </Info>
          </Row>
          <Status
            label={session?.siws?.verified ? 'Signed in' : 'Unverified'}
            color={session?.siws?.verified ? colors.good : colors.gold}
          />
        </Row>
        <Text
          selectable
          numberOfLines={1}
          adjustsFontSizeToFit
          style={{
            color: colors.text,
            ...figureType(Math.min(24, (width - 86) / 12.8)),
            fontFamily: font.mono,
            letterSpacing: -0.6,
          }}
        >
          {shortAddr(session?.owner, 8)}
        </Text>
        <Muted style={{ color: colors.textDim }}>
          {wallet.kind === 'web-demo' ? 'Browser demo key' : 'Seeker Connect (MWA)'} · {AppConfig.sealNetworkName}
        </Muted>
      </Rise>

      <Card>
        <Row>
          <Tile name="shield" size={35} />
          <H3 style={{ flex: 1 }}>Seeker</H3>
          <Row>
            {sgt && <Badge label="GENESIS HOLDER" fg={colors.accent} bg={colors.accentDim} />}
            <Info title="Seeker status">
              <Body>
                We check Solana mainnet for your Genesis Token and .skr name. Holders get a badge on shared theses.
              </Body>
            </Info>
          </Row>
        </Row>
        <Loadable layout="seeker" loading={checking}>
          <Col gap={12}>
            <KV
              k="Seeker Genesis Token"
              v={sgt === true ? 'Found ✓' : sgt === false ? 'Not found' : 'Unknown'}
              color={sgt ? colors.good : undefined}
            />
            <KV
              k=".skr domain"
              v={session?.seeker?.skrDomain ?? 'None'}
              color={session?.seeker?.skrDomain ? colors.accent : undefined}
            />
          </Col>
        </Loadable>
        <Button
          title="Check again"
          variant="secondary"
          size="sm"
          style={{ alignSelf: 'flex-start' }}
          onPress={recheckSeeker}
          loading={checking}
        />
      </Card>
      <Card>
        <Row>
          <Tile name="wallet" size={35} />
          <H3>Trading address</H3>
        </Row>
        <KV k="Address" v={shortAddr(session?.tradingAddress, 8)} mono />
        <KV k="Source" v={session?.tradingSource ? SOURCE_LABEL[session.tradingSource] : '—'} />
        <Row gap={space.sm} style={{ flexWrap: 'wrap' }}>
          <Button
            title="Change"
            variant="secondary"
            size="sm"
            onPress={() => {
              actions.updateSession({ onboardedAt: null })
              router.replace('/onboarding')
            }}
            testID="change-trading"
          />
          {session?.tradingAddress ? (
            <Button
              title="Explorer"
              variant="ghost"
              size="sm"
              onPress={() => openLink(explorerAddressUrl(session.tradingAddress!))}
            />
          ) : null}
        </Row>
      </Card>
      <Card>
        <Row>
          <Tile name="journal" size={35} />
          <H3>Journal</H3>
        </Row>
        <KV k="Theses on this device" v={String(mine.length)} />
        <KV k="Sealed" v={String(mine.filter((t) => t.seal).length)} />
        <KV k="Graded" v={String(mine.filter((t) => t.grade?.status === 'final').length)} />
        <Row style={{ justifyContent: 'space-between' }}>
          <Muted>Rules</Muted>
          <Text style={{ color: colors.accent, fontFamily: font.medium }} onPress={() => router.push('/rules')}>
            {ruleCount} active ›
          </Text>
        </Row>
      </Card>

      <GradingInfo label="How grading works" />
      <Row gap={space.lg} style={{ justifyContent: 'center', marginTop: space.md }}>
        <Text
          style={{ fontFamily: font.medium, color: colors.muted, textDecorationLine: 'underline' }}
          onPress={() => openLink(AppConfig.links.privacy)}
        >
          Privacy
        </Text>
        <Text
          style={{ fontFamily: font.medium, color: colors.muted, textDecorationLine: 'underline' }}
          onPress={() => openLink(AppConfig.links.terms)}
        >
          Terms
        </Text>
        <Text
          style={{ fontFamily: font.medium, color: colors.muted, textDecorationLine: 'underline' }}
          onPress={() => openLink(AppConfig.links.site)}
        >
          Website
        </Text>
      </Row>

      <Col gap={space.sm} style={{ marginTop: space.md }}>
        <Button title="Disconnect wallet" variant="secondary" onPress={disconnect} testID="disconnect" />
        <Button title="Erase all data on this device" variant="danger" size="md" onPress={() => setConfirming(true)} />
        {confirming && (
          <Confirm
            title="Erase everything?"
            message="Every thesis and setting on this device will be deleted. Seals stay on-chain."
            action="Erase"
            onClose={() => setConfirming(false)}
            onConfirm={eraseAll}
          />
        )}
      </Col>
      <Pressable onLongPress={togglePerformance}>
        <Muted style={{ textAlign: 'center' }}>
          Hindsight {Constants.expoConfig?.version ?? ''} · not financial advice
        </Muted>
      </Pressable>
      <Attribution />
    </Screen>
  )
}
