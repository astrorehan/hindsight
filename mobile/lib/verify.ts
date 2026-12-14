// Verify a seal straight from a Solana RPC node, without trusting the Hindsight server:
// read the transaction, recompute the thesis hash on the phone, compare, and check who signed.
import {
  address,
  createSolanaRpc,
  getBase58Encoder,
  getPublicKeyFromAddress,
  signature as toSignature,
  verifySignature,
  type SignatureBytes,
} from '@solana/kit'
import { utf8ToBytes } from '@noble/hashes/utils.js'
import { AppConfig } from '@/constants/app-config'
import { hashFromMemo } from '@/shared/canonical'
import { sealClusterOf } from '@/shared/cluster'
import type { Thesis } from '@/shared/types'
import { horizonEndMs, thesisHash } from '@/lib/thesis'

const rpcs = { devnet: createSolanaRpc(AppConfig.rpcUrl.devnet), mainnet: createSolanaRpc(AppConfig.rpcUrl.mainnet) }

export interface SealVerification {
  found: boolean
  memo: string | null
  hashMatches: boolean
  ownerSigned: boolean
  method: 'transaction' | 'message' | null
  blockTime: string | null
  slot: number | null
  /** Seconds from the thesis entry to the block that holds the seal. */
  sealDelaySeconds: number | null
  sealedBeforeHorizonEnd: boolean | null
}

export async function verifySealOnChain(t: Thesis): Promise<SealVerification> {
  const empty: SealVerification = {
    found: false,
    memo: null,
    hashMatches: false,
    ownerSigned: false,
    method: null,
    blockTime: null,
    slot: null,
    sealDelaySeconds: null,
    sealedBeforeHorizonEnd: null,
  }
  if (!t.seal) return empty
  const tx = (await rpcs[sealClusterOf(t.seal)]
    .getTransaction(toSignature(t.seal.signature), {
      encoding: 'jsonParsed',
      maxSupportedTransactionVersion: 0,
      commitment: 'confirmed',
    })
    .send()) as any
  if (!tx) return empty

  const msg = tx.transaction.message
  const memoIx = (msg.instructions as any[]).find((ix) => ix.program === 'spl-memo' && typeof ix.parsed === 'string')
  const memo: string | null = memoIx ? memoIx.parsed : null
  const signers: string[] = (msg.accountKeys as any[]).filter((k) => k.signer).map((k) => String(k.pubkey))
  const hashMatches = hashFromMemo(memo) === thesisHash(t)

  let ownerSigned = false
  let method: SealVerification['method'] = null
  if (memo && signers.includes(t.owner)) {
    ownerSigned = true
    method = 'transaction'
  } else if (memo) {
    // Message fallback: memo is `hindsight:v1:<hash>|<owner>|<base58 signature of the first part>`.
    const [sealed, owner, sigB58] = memo.split('|')
    if (owner === t.owner && sigB58) {
      method = 'message'
      try {
        const key = await getPublicKeyFromAddress(address(owner))
        const sig = new Uint8Array(getBase58Encoder().encode(sigB58)) as SignatureBytes
        ownerSigned = await verifySignature(key, sig, utf8ToBytes(sealed))
      } catch {
        ownerSigned = false
      }
    }
  }

  const blockTimeMs = tx.blockTime ? Number(tx.blockTime) * 1000 : null
  const entryMs = Date.parse(t.entry.time)
  return {
    found: true,
    memo,
    hashMatches,
    ownerSigned,
    method,
    blockTime: blockTimeMs ? new Date(blockTimeMs).toISOString() : null,
    slot: tx.slot !== undefined ? Number(tx.slot) : null,
    sealDelaySeconds: blockTimeMs ? Math.round((blockTimeMs - entryMs) / 1000) : null,
    sealedBeforeHorizonEnd: blockTimeMs ? blockTimeMs < horizonEndMs(t) : null,
  }
}
