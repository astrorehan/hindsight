import { QueryClientProvider } from '@tanstack/react-query'
import { PropsWithChildren } from 'react'
import { SafeAreaProvider } from 'react-native-safe-area-context'
import { SeekerWalletProvider } from '@/components/seeker-wallet-provider'
import { queryClient } from '@/lib/queries'

export function AppProviders({ children, painted }: PropsWithChildren<{ painted: boolean }>) {
  return (
    <SafeAreaProvider>
      <QueryClientProvider client={queryClient}>
        <SeekerWalletProvider enabled={painted}>{children}</SeekerWalletProvider>
      </QueryClientProvider>
    </SafeAreaProvider>
  )
}
