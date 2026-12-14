import { QueryClient, queryOptions } from '@tanstack/react-query'
import { api } from '@/lib/api'

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: { retry: 1, staleTime: 30_000, gcTime: 5 * 60_000, refetchOnWindowFocus: false },
  },
})

export const configQuery = queryOptions({
  queryKey: ['config'],
  queryFn: () => api.config(),
  staleTime: 5 * 60_000,
  retry: false,
})

export const reportQuery = (address: string | null) =>
  queryOptions({
    queryKey: ['report', address],
    queryFn: () => api.report(address!),
    enabled: !!address,
    staleTime: 5 * 60_000,
  })

export const tradesQuery = (address: string | null) =>
  queryOptions({
    queryKey: ['trades', address, 7],
    queryFn: () => api.trades(address!, 7),
    enabled: !!address,
    staleTime: 60_000,
  })
