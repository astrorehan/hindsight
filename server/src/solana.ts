// Sponsored seals on Solana (devnet by default; SEAL_CLUSTER=mainnet moves new seals to mainnet).
//
// The judge's Fake Wallet (and most new users) hold 0 devnet SOL, so a seal paid by the user would fail.
// Flow instead:
//   1. POST /api/seal/prepare  -> server builds a v0 tx: fee payer = server, one Memo instruction
//                                 `hindsight:v1:<sha256>` with the user as a required signer.
//   2. app -> wallet signTransactions (Seeker Connect / MWA). The user signs; no SOL needed.
//   3. POST /api/seal/submit   -> server checks the message is exactly one it prepared and that the
//                                 user's signature is valid, adds the fee payer signature, sends it.
import { createHash } from 'node:crypto'
import {
  address,
  appendTransactionMessageInstruction,
  compileTransaction,
  createKeyPairSignerFromBytes,
  createNoopSigner,
  createSolanaRpc,
  createTransactionMessage,
  getBase58Decoder,
  getBase58Encoder,
  getBase64EncodedWireTransaction,
  getBase64Encoder,
  getPublicKeyFromAddress,
  getTransactionDecoder,
  partiallySignTransaction,
  pipe,
  setTransactionMessageFeePayerSigner,
  setTransactionMessageLifetimeUsingBlockhash,
  signatureBytes,
  verifySignature,
  type KeyPairSigner,
  type Signature,
} from '@solana/kit'
import { getAddMemoInstruction, MEMO_PROGRAM_ADDRESS } from '@solana-program/memo'
import { MEMO_RE } from '../../shared/canonical'
import { CLUSTER_NAME, explorerTxUrl } from '../../shared/cluster'
import type { SealCluster, SealPrepareResponse, SealSubmitResponse, SealVerifyResponse } from '../../shared/types'
import { TtlCache } from './cache'
import { config, loadFeePayerBytes, rpcUrl } from './config'
import { isAddress } from './market'

export class SealError extends Error {
  constructor(
    message: string,
    public status = 400,
  ) {
    super(message)
  }
}

const CLUSTER = config.sealCluster
const rpcs = { devnet: createSolanaRpc(rpcUrl('devnet')), mainnet: createSolanaRpc(rpcUrl('mainnet')) }
/** New seals go to the configured cluster. */
const rpc = rpcs[CLUSTER]
const NET = CLUSTER_NAME[CLUSTER]
let feePayerPromise: Promise<KeyPairSigner> | null = null
export function feePayer(): Promise<KeyPairSigner> {
  feePayerPromise ??= createKeyPairSignerFromBytes(loadFeePayerBytes())
  return feePayerPromise
}

interface Pending {
  owner: string
  memo: string
  expiresAt: number
}
const pending = new TtlCache<Pending>(5000)
const PENDING_TTL_MS = 3 * 60_000

const sha256Hex = (b: Uint8Array) => createHash('sha256').update(b).digest('hex')
export const explorerTx = (sig: string, cluster: SealCluster = CLUSTER) => explorerTxUrl(sig, cluster)

// The server pays every seal fee, so on mainnet each wallet gets a daily cap (config.sealDailyLimitPerWallet).
const sealsPerDay = new TtlCache<number>(20_000)
const dayKey = (owner: string) => `${owner}:${new Date().toISOString().slice(0, 10)}`
function checkDailyLimit(owner: string): void {
  const limit = config.sealDailyLimitPerWallet
  if (limit > 0 && (sealsPerDay.get(dayKey(owner)) ?? 0) >= limit) {
    throw new SealError(`This wallet reached today's limit of ${limit} seals. Try again tomorrow (UTC).`, 429)
  }
}
function countSeal(owner: string): void {
  if (config.sealDailyLimitPerWallet > 0) sealsPerDay.set(dayKey(owner), (sealsPerDay.get(dayKey(owner)) ?? 0) + 1, 26 * 3600_000)
}

export async function prepareSeal(owner: string, memo: string): Promise<SealPrepareResponse> {
  if (!isAddress(owner)) throw new SealError('owner must be a Solana address')
  if (!MEMO_RE.test(memo)) throw new SealError('memo must be hindsight:v1:<64 hex chars>')
  const payer = await feePayer()
  if (payer.address === owner) throw new SealError('owner cannot be the fee payer')
  checkDailyLimit(owner)
  const { value: blockhash } = await rpc.getLatestBlockhash({ commitment: 'confirmed' }).send()
  const ix = getAddMemoInstruction({ memo, signers: [createNoopSigner(address(owner))] })
  const message = pipe(
    createTransactionMessage({ version: 0 }),
    (m) => setTransactionMessageFeePayerSigner(payer, m),
    (m) => setTransactionMessageLifetimeUsingBlockhash(blockhash, m),
    (m) => appendTransactionMessageInstruction(ix, m),
  )
  const tx = compileTransaction(message)
  const expiresAt = Date.now() + PENDING_TTL_MS
  pending.set(sha256Hex(new Uint8Array(tx.messageBytes)), { owner, memo, expiresAt }, PENDING_TTL_MS)
  return {
    transaction: getBase64EncodedWireTransaction(tx),
    feePayer: payer.address,
    expiresAt: new Date(expiresAt).toISOString(),
  }
}

export async function submitSeal(wireBase64: string): Promise<SealSubmitResponse> {
  let bytes: Uint8Array
  try {
    bytes = new Uint8Array(getBase64Encoder().encode(wireBase64))
  } catch {
    throw new SealError('transaction must be base64')
  }
  let tx
  try {
    tx = getTransactionDecoder().decode(bytes)
  } catch {
    throw new SealError('could not decode transaction')
  }
  const key = sha256Hex(new Uint8Array(tx.messageBytes))
  const p = pending.get(key)
  if (!p) {
    throw new SealError('Unknown or expired seal request. The wallet may have changed the transaction; prepare a new one.', 409)
  }
  const ownerSig = tx.signatures[address(p.owner)]
  if (!ownerSig) throw new SealError('The wallet did not sign the seal transaction')
  const ok = await verifySignature(await getPublicKeyFromAddress(address(p.owner)), ownerSig, tx.messageBytes)
  if (!ok) throw new SealError('Invalid wallet signature')
  const payer = await feePayer()
  const signed = await partiallySignTransaction([payer.keyPair], tx)
  const wire = getBase64EncodedWireTransaction(signed)
  let sig: Signature
  try {
    sig = await rpc.sendTransaction(wire, { encoding: 'base64', preflightCommitment: 'confirmed' }).send()
  } catch (e: any) {
    const msg = String(e?.message ?? e)
    if (/blockhash/i.test(msg)) throw new SealError('The seal request expired before it was signed. Try again.', 409)
    throw new SealError(`${NET} rejected the seal: ${msg.slice(0, 200)}`, 502)
  }
  pending.set(key, { ...p, expiresAt: 0 }, 1) // single use
  countSeal(p.owner)
  const slot = await waitForConfirmation(sig)
  return { signature: sig, slot, explorerUrl: explorerTx(sig), cluster: CLUSTER }
}

async function waitForConfirmation(sig: Signature, timeoutMs = 25_000): Promise<number | null> {
  const start = Date.now()
  while (Date.now() - start < timeoutMs) {
    const { value } = await rpc.getSignatureStatuses([sig]).send()
    const s = value[0]
    if (s?.err) throw new SealError(`Seal transaction failed on ${NET}: ${JSON.stringify(s.err)}`, 502)
    if (s && (s.confirmationStatus === 'confirmed' || s.confirmationStatus === 'finalized')) return Number(s.slot)
    await new Promise((r) => setTimeout(r, 1000))
  }
  return null
}

/**
 * Fallback for wallets that refuse to co-sign a transaction they don't pay for:
 * the user signs the memo text as a message, the server verifies it and anchors
 * `hindsight:v1:<hash>|<owner>|<signature>` on the seal cluster, paying the fee itself.
 */
export async function sealWithMessage(owner: string, memo: string, signatureB64: string): Promise<SealSubmitResponse> {
  if (!isAddress(owner)) throw new SealError('owner must be a Solana address')
  if (!MEMO_RE.test(memo)) throw new SealError('memo must be hindsight:v1:<64 hex chars>')
  const sigBytes = new Uint8Array(getBase64Encoder().encode(signatureB64))
  if (sigBytes.length !== 64) throw new SealError('signature must be 64 bytes')
  const ok = await verifySignature(
    await getPublicKeyFromAddress(address(owner)),
    signatureBytes(sigBytes),
    new TextEncoder().encode(memo),
  )
  if (!ok) throw new SealError('Invalid message signature')
  checkDailyLimit(owner)
  const payer = await feePayer()
  const { value: blockhash } = await rpc.getLatestBlockhash({ commitment: 'confirmed' }).send()
  const anchored = `${memo}|${owner}|${getBase58Decoder().decode(sigBytes)}`
  const message = pipe(
    createTransactionMessage({ version: 0 }),
    (m) => setTransactionMessageFeePayerSigner(payer, m),
    (m) => setTransactionMessageLifetimeUsingBlockhash(blockhash, m),
    (m) => appendTransactionMessageInstruction(getAddMemoInstruction({ memo: anchored }), m),
  )
  const signed = await partiallySignTransaction([payer.keyPair], compileTransaction(message))
  const sig = await rpc.sendTransaction(getBase64EncodedWireTransaction(signed), { encoding: 'base64' }).send()
  countSeal(owner)
  const slot = await waitForConfirmation(sig)
  return { signature: sig, slot, explorerUrl: explorerTx(sig), cluster: CLUSTER }
}

/** Read a seal back from its cluster (default: where new seals go): the memo text and who signed. */
export async function verifySeal(sig: string, cluster: SealCluster = CLUSTER): Promise<SealVerifyResponse | null> {
  if (!/^[1-9A-HJ-NP-Za-km-z]{64,90}$/.test(sig)) throw new SealError('invalid signature')
  const tx: any = await rpcs[cluster]
    .getTransaction(sig as Signature, { encoding: 'jsonParsed', maxSupportedTransactionVersion: 0, commitment: 'confirmed' })
    .send()
  if (!tx) return null
  const msg = tx.transaction.message
  const memoIx = (msg.instructions as any[]).find((ix) => ix.programId === MEMO_PROGRAM_ADDRESS || ix.program === 'spl-memo')
  const memo: string | null = memoIx ? (typeof memoIx.parsed === 'string' ? memoIx.parsed : null) : null
  const signers = (msg.accountKeys as any[]).filter((k) => k.signer).map((k) => String(k.pubkey))
  return {
    signature: sig,
    memo,
    signers,
    slot: tx.slot !== undefined ? Number(tx.slot) : null,
    blockTime: tx.blockTime ? new Date(Number(tx.blockTime) * 1000).toISOString() : null,
    explorerUrl: explorerTx(sig, cluster),
    cluster,
  }
}

/** Verify a Sign-In-With-Solana result produced by the wallet (Seeker Connect signIn). */
export async function verifySiws(owner: string, signedMessageB64: string, signatureB64: string): Promise<{ verified: boolean; reason?: string }> {
  if (!isAddress(owner)) return { verified: false, reason: 'bad address' }
  const msgBytes = new Uint8Array(getBase64Encoder().encode(signedMessageB64))
  const sigBytes = new Uint8Array(getBase64Encoder().encode(signatureB64))
  if (sigBytes.length !== 64) return { verified: false, reason: 'bad signature length' }
  const ok = await verifySignature(await getPublicKeyFromAddress(address(owner)), signatureBytes(sigBytes), msgBytes)
  if (!ok) return { verified: false, reason: 'signature does not match' }
  const text = new TextDecoder().decode(msgBytes)
  if (!text.includes(owner)) return { verified: false, reason: 'message is for another address' }
  if (!text.startsWith(`${config.siwsDomain} wants you to sign in`)) {
    return { verified: false, reason: `message is not for ${config.siwsDomain}` }
  }
  const issued = text.match(/Issued At: (\S+)/)?.[1]
  if (issued && Math.abs(Date.now() - Date.parse(issued)) > 15 * 60_000) return { verified: false, reason: 'message too old' }
  return { verified: true }
}

export async function feePayerBalance(): Promise<number | null> {
  try {
    const payer = await feePayer()
    const { value } = await rpc.getBalance(payer.address).send()
    return Number(value) / 1e9
  } catch {
    return null
  }
}

export const _test = { sha256Hex, getBase58Encoder }
