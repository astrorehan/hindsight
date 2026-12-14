// Web build only (expo start --web): Seeker Connect is Android-only, so the browser gets a demo wallet
// backed by a real ed25519 key kept in localStorage. It signs real seal transactions (devnet by default), which lets
// the whole flow be tested end to end in a browser. The shipped APK never uses this file.
import type { SeekerSignInPayload, SeekerSignInResult } from '@solana-mobile/seeker-connect-react-native'
import type { KeyPairSigner } from '@solana/kit'
import { createContext, PropsWithChildren, useContext, useEffect, useMemo, useState } from 'react'
import { AppConfig } from '@/constants/app-config'
import type { WalletAccount, WalletContextValue } from '@/components/wallet-types'

const KEY_STORAGE = 'hindsight:web-demo-wallet'
const CONNECTED_STORAGE = 'hindsight:web-demo-connected'

const WalletContext = createContext<WalletContextValue>({} as WalletContextValue)

export function useSeekerWallet() {
  return useContext(WalletContext)
}

function toHex(b: Uint8Array) {
  return Array.from(b, (x) => x.toString(16).padStart(2, '0')).join('')
}
function fromHex(h: string) {
  return new Uint8Array(h.match(/../g)!.map((x) => parseInt(x, 16)))
}

let signerPromise: Promise<KeyPairSigner> | null = null
function demoSigner(): Promise<KeyPairSigner> {
  if (!signerPromise) {
    let hex = localStorage.getItem(KEY_STORAGE)
    if (!hex || hex.length !== 64) {
      const seed = new Uint8Array(32)
      crypto.getRandomValues(seed)
      hex = toHex(seed)
      localStorage.setItem(KEY_STORAGE, hex)
    }
    const seed = fromHex(hex)
    signerPromise = import('@/lib/solana').then((kit) => kit.createKeyPairSignerFromPrivateKeyBytes(seed))
  }
  return signerPromise
}

/** The Sign-In-With-Solana message format (same layout wallets produce). */
function siwsMessage(address: string, p: SeekerSignInPayload): string {
  const domain = p.domain ?? new URL(AppConfig.identity.uri).host
  const lines = [`${domain} wants you to sign in with your Solana account:`, address]
  if (p.statement) lines.push('', p.statement)
  const fields: [string, string | undefined][] = [
    ['URI', p.uri ?? AppConfig.identity.uri],
    ['Version', p.version ?? '1'],
    ['Chain ID', p.chainId ?? AppConfig.sealCluster],
    ['Nonce', p.nonce],
    ['Issued At', p.issuedAt ?? new Date().toISOString()],
  ]
  const rest = fields.filter(([, v]) => v).map(([k, v]) => `${k}: ${v}`)
  if (rest.length) lines.push('', ...rest)
  return lines.join('\n')
}

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms))

export function SeekerWalletProvider({ children, enabled }: PropsWithChildren<{ enabled: boolean }>) {
  const [account, setAccount] = useState<WalletAccount | undefined>()
  const [ready, setReady] = useState(false)

  useEffect(() => {
    if (!enabled) return
    let alive = true
    ;(async () => {
      if (localStorage.getItem(CONNECTED_STORAGE) === '1') {
        const s = await demoSigner()
        if (alive) setAccount({ address: s.address, label: 'Web demo wallet' })
      }
      if (alive) setReady(true)
    })()
    return () => {
      alive = false
    }
  }, [enabled])

  const value = useMemo<WalletContextValue>(() => {
    async function connectInternal(): Promise<WalletAccount> {
      await wait(400) // stands in for the wallet approval sheet
      const s = await demoSigner()
      localStorage.setItem(CONNECTED_STORAGE, '1')
      const next = { address: s.address, label: 'Web demo wallet' }
      setAccount(next)
      return next
    }
    return {
      kind: 'web-demo',
      ready,
      account,
      async availability() {
        return 'other'
      },
      connect: connectInternal,
      async disconnect() {
        localStorage.removeItem(CONNECTED_STORAGE)
        setAccount(undefined)
      },
      async signIn(payload = {}): Promise<SeekerSignInResult> {
        const acct = account ?? (await connectInternal())
        const s = await demoSigner()
        const message = new TextEncoder().encode(siwsMessage(acct.address, payload))
        const { signBytes, getBase58Encoder } = await import('@/lib/solana')
        const signature = await signBytes(s.keyPair.privateKey, message)
        return {
          address: acct.address,
          publicKey: new Uint8Array(getBase58Encoder().encode(acct.address)),
          signedMessage: message,
          signature: new Uint8Array(signature),
        }
      },
      async signTransaction(wire) {
        if (localStorage.getItem(CONNECTED_STORAGE) !== '1') throw new Error('Connect a wallet first')
        await wait(300)
        const s = await demoSigner()
        const { getTransactionDecoder, getTransactionEncoder, partiallySignTransaction } = await import('@/lib/solana')
        const tx = getTransactionDecoder().decode(wire)
        const signed = await partiallySignTransaction([s.keyPair], tx)
        return new Uint8Array(getTransactionEncoder().encode(signed))
      },
      async signMessage(message) {
        if (localStorage.getItem(CONNECTED_STORAGE) !== '1') throw new Error('Connect a wallet first')
        const s = await demoSigner()
        const { signBytes } = await import('@/lib/solana')
        return new Uint8Array(await signBytes(s.keyPair.privateKey, message))
      },
    }
  }, [account, ready])

  return <WalletContext.Provider value={value}>{children}</WalletContext.Provider>
}
