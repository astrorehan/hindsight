// Seeker Connect (Mobile Wallet Adapter) on Android: connect, Sign-In-With-Solana, sign seal transactions.
// Seals never need SOL in the user's wallet: the Hindsight server is the fee payer, the user only co-signs.
import type { StoredAuthorization } from '@solana-mobile/seeker-connect-react-native'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { createContext, PropsWithChildren, useContext, useMemo } from 'react'
import { AppConfig } from '@/constants/app-config'
import { extractSignature, type WalletAccount, type WalletContextValue } from '@/components/wallet-types'

const WalletContext = createContext<WalletContextValue>({} as WalletContextValue)

export function useSeekerWallet() {
  return useContext(WalletContext)
}

const chain = AppConfig.chain
const identity = AppConfig.identity

async function seeker() {
  const { SeekerConnect } = await import('@solana-mobile/seeker-connect-react-native')
  await SeekerConnect.configure({ chain, identity })
  return SeekerConnect
}

export function SeekerWalletProvider({ children, enabled }: PropsWithChildren<{ enabled: boolean }>) {
  const queryClient = useQueryClient()
  const queryKey = useMemo(() => ['seeker-authorization', chain], [])
  const { data: authorization, isFetched } = useQuery({
    queryKey,
    enabled,
    queryFn: async () => {
      const restored = await (await seeker()).restore()
      return restored?.chain === chain ? restored : null
    },
    staleTime: Infinity,
  })

  const value = useMemo<WalletContextValue>(() => {
    const account = toAccount(authorization)

    async function setAuthorization(next: StoredAuthorization | null) {
      await queryClient.cancelQueries({ queryKey })
      queryClient.setQueryData(queryKey, next)
    }

    // Read the address from the SDK when this render's snapshot has none (e.g. right after a reconnect).
    async function currentAddress(): Promise<string> {
      if (account) return account.address
      const restored = await (await seeker()).restore()
      const address = restored?.accounts[0]?.address
      if (!address) throw new Error('Connect a wallet first')
      return address
    }

    return {
      kind: 'seeker-connect',
      ready: isFetched,
      account,
      async availability() {
        return (await seeker()).walletAvailability()
      },
      async connect() {
        const next = await (await seeker()).connect()
        await setAuthorization(next)
        return toAccount(next)!
      },
      async disconnect() {
        await (await seeker()).disconnect()
        await setAuthorization(null)
      },
      async signIn(payload) {
        const client = await seeker()
        const result = await client.signIn(payload)
        await setAuthorization(await client.restore())
        return result
      },
      async signTransaction(wire) {
        const [signed] = await (await seeker()).signTransactions([wire])
        return signed
      },
      async signMessage(message) {
        const address = await currentAddress()
        const [signed] = await (await seeker()).signMessages([address], [message])
        return extractSignature(signed)
      },
    }
  }, [authorization, isFetched, queryClient, queryKey])

  return <WalletContext.Provider value={value}>{children}</WalletContext.Provider>
}

function toAccount(authorization: StoredAuthorization | null | undefined): WalletAccount | undefined {
  const account = authorization?.accounts[0]
  return account ? { address: account.address, label: account.label ?? 'Wallet' } : undefined
}
