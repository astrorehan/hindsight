// The wallet surface the app uses. Two implementations share it:
//  - seeker-wallet-provider.tsx: Seeker Connect (Mobile Wallet Adapter) on Android.
//  - seeker-wallet-provider.web.tsx: an in-browser demo key, used only for the web dev build and tests.
import type { SeekerSignInPayload, SeekerSignInResult } from '@solana-mobile/seeker-connect-react-native'

export interface WalletAccount {
  address: string
  label: string
}

export type WalletKind = 'seeker-connect' | 'web-demo'

export interface WalletContextValue {
  kind: WalletKind
  /** True once the stored authorization has been read. */
  ready: boolean
  account?: WalletAccount
  availability: () => Promise<'certified' | 'other' | 'none'>
  connect: () => Promise<WalletAccount>
  disconnect: () => Promise<void>
  /** Sign-In-With-Solana; connects in the same wallet session when needed. */
  signIn: (payload?: SeekerSignInPayload) => Promise<SeekerSignInResult>
  /** Signs a serialized transaction without sending it (the Hindsight server pays the fee and submits). */
  signTransaction: (wire: Uint8Array) => Promise<Uint8Array>
  /** Returns the 64-byte ed25519 signature over `message`. */
  signMessage: (message: Uint8Array) => Promise<Uint8Array>
}

/** Wallets return either the bare signature or message||signature for signMessages; normalize to the signature. */
export function extractSignature(signed: Uint8Array): Uint8Array {
  return signed.length === 64 ? signed : signed.slice(signed.length - 64)
}

const CANCEL_CODES = new Set(['cancelled', 'request-declined', 'authorization-declined'])

export function isWalletCancel(e: unknown): boolean {
  const code = (e as { code?: string } | null)?.code
  return typeof code === 'string' && CANCEL_CODES.has(code)
}

export function walletErrorMessage(e: unknown): string {
  const code = (e as { code?: string } | null)?.code
  switch (code) {
    case 'no-wallet-found':
      return 'No Solana wallet found on this device. Install one (for testing: Fake Wallet) and try again.'
    case 'cancelled':
    case 'request-declined':
    case 'authorization-declined':
      return 'You cancelled in the wallet.'
    case 'association-failed':
      return "Couldn't reach the wallet app. Open it once, then try again."
    case 'session-closed':
      return 'The wallet closed the session. Try again.'
    default:
      return e instanceof Error && e.message ? e.message : 'Wallet error. Try again.'
  }
}
