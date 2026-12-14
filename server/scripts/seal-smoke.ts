// End-to-end check of the sponsored seal flow against a running API, with a throwaway keypair
// standing in for the wallet (it holds 0 SOL, exactly like a fresh Fake Wallet).
//   API=http://localhost:8787 npx tsx scripts/seal-smoke.ts
import { createHash } from 'node:crypto'
import {
  generateKeyPairSigner,
  getBase64EncodedWireTransaction,
  getBase64Encoder,
  getBase64Decoder,
  getTransactionDecoder,
  partiallySignTransaction,
  signBytes,
} from '@solana/kit'

const API = process.env.API ?? 'http://localhost:8787'

async function post(path: string, body: unknown) {
  const res = await fetch(API + path, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) })
  const json = await res.json()
  if (!res.ok) throw new Error(`${path} ${res.status}: ${JSON.stringify(json)}`)
  return json
}

const user = await generateKeyPairSigner()
const hash = createHash('sha256').update(`smoke ${Date.now()}`).digest('hex')
const memo = `hindsight:v1:${hash}`
console.log('user (0 SOL):', user.address)

// 1) transaction seal
const prep = await post('/api/seal/prepare', { owner: user.address, memo })
const tx = getTransactionDecoder().decode(new Uint8Array(getBase64Encoder().encode(prep.transaction)))
const signed = await partiallySignTransaction([user.keyPair], tx) // what the wallet's signTransactions does
const sub = await post('/api/seal/submit', { transaction: getBase64EncodedWireTransaction(signed) })
console.log('seal tx:', sub.signature, 'slot', sub.slot)
const v = await (await fetch(`${API}/api/seal/${sub.signature}`)).json()
console.log('verify:', v.memo === memo ? 'memo OK' : `memo MISMATCH ${v.memo}`, '| signers', v.signers)
if (!v.signers.includes(user.address)) throw new Error('user is not a signer')

// replay must fail
const replay = await fetch(`${API}/api/seal/submit`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ transaction: getBase64EncodedWireTransaction(signed) }) })
console.log('replay rejected:', replay.status)

// 2) message fallback
const memo2 = `hindsight:v1:${createHash('sha256').update(`smoke2 ${Date.now()}`).digest('hex')}`
const sig = await signBytes(user.keyPair.privateKey, new TextEncoder().encode(memo2))
const sub2 = await post('/api/seal/message', { owner: user.address, memo: memo2, signature: getBase64Decoder().decode(sig) })
const v2 = await (await fetch(`${API}/api/seal/${sub2.signature}`)).json()
console.log('message seal:', sub2.signature, '| memo starts OK:', String(v2.memo).startsWith(memo2))
console.log(sub.explorerUrl)
