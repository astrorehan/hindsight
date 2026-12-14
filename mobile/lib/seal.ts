// Sealing a thesis on Solana (the cluster is AppConfig.sealCluster: devnet unless the build says otherwise).
//
// 1. The app hashes the thesis (SHA-256 of its canonical JSON) -> memo `hindsight:v1:<hash>`.
// 2. The server builds a memo transaction where it is the fee payer and the user is a required signer.
// 3. The user's wallet co-signs (no SOL needed), the server adds its signature and submits.
// Fallback for wallets that refuse to co-sign a transaction they don't pay for: the user signs the memo
// text as a message and the server anchors memo|owner|signature on-chain.
import { utf8ToBytes } from '@noble/hashes/utils.js'
import { fromUint8Array, toUint8Array } from 'js-base64'
import { AppConfig } from '@/constants/app-config'
import type { ThesisSeal } from '@/shared/types'
import { configQuery, queryClient } from '@/lib/queries'
import { api, ApiError } from '@/lib/api'
import { isWalletCancel, type WalletContextValue } from '@/components/wallet-types'

export type SealStep = 'hash' | 'prepare' | 'sign' | 'sign_message' | 'submit' | 'done'

export const SEAL_STEP_LABEL: Record<SealStep, string> = {
  hash: 'Hashing your thesis',
  prepare: 'Preparing the seal (Hindsight pays the fee)',
  sign: 'Approve in your wallet',
  sign_message: 'Approve the message in your wallet',
  submit: `Writing to ${AppConfig.sealNetworkName}`,
  done: 'Sealed',
}

export async function sealMemo(
  wallet: WalletContextValue,
  owner: string,
  memo: string,
  onStep: (s: SealStep) => void,
): Promise<ThesisSeal> {

  onStep('prepare')
  // The wallet signs for AppConfig.chain; refuse if the server would write somewhere else.
  const server = await queryClient.fetchQuery(configQuery)
  if (server.cluster !== AppConfig.sealCluster) {
    throw new Error(`This app seals on ${AppConfig.sealNetworkName}, but the server is set to ${server.cluster}. Update the app.`)
  }
  const prep = await api.sealPrepare(owner, memo)

  onStep('sign')
  let signed: Uint8Array | null = null
  try {
    signed = await wallet.signTransaction(toUint8Array(prep.transaction))
  } catch (e) {
    if (isWalletCancel(e)) throw e
    signed = null // wallet refused to co-sign: use the message fallback below
  }

  if (signed) {
    onStep('submit')
    try {
      const res = await api.sealSubmit(fromUint8Array(signed))
      onStep('done')
      return { signature: res.signature, sealedAt: new Date().toISOString(), memo, method: 'transaction', cluster: res.cluster ?? AppConfig.sealCluster }
    } catch (e) {
      // 4xx means the wallet changed or mis-signed the transaction; anything else is a real failure.
      if (!(e instanceof ApiError) || e.status < 400 || e.status >= 500 || e.status === 429) throw e
    }
  }

  onStep('sign_message')
  const signature = await wallet.signMessage(utf8ToBytes(memo))
  onStep('submit')
  const res = await api.sealMessage(owner, memo, fromUint8Array(signature))
  onStep('done')
  return { signature: res.signature, sealedAt: new Date().toISOString(), memo, method: 'message', cluster: res.cluster ?? AppConfig.sealCluster }
}
