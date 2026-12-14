// One lazy entry point keeps the signing and proof dependencies in the same
// chunk. Otherwise Metro hoists the shared SDK into the web startup bundle.
export { verifySealOnChain } from '@/lib/verify'
export {
  createKeyPairSignerFromPrivateKeyBytes,
  getBase58Encoder,
  getTransactionDecoder,
  getTransactionEncoder,
  partiallySignTransaction,
  signBytes,
} from '@solana/kit'
