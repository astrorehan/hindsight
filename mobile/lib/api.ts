// Thin client for the Hindsight API (server/). The CoinGecko key lives only on the server;
// the app never talks to CoinGecko directly.
import type {
  ApiConfig,
  Grade,
  GradeRequest,
  Report,
  SealCluster,
  SealPrepareResponse,
  SealSubmitResponse,
  SealVerifyResponse,
  SeekerStatus,
  Snapshot,
  TokenSummary,
  WalletTrade,
} from '@/shared/types'

export const API_URL = (process.env.EXPO_PUBLIC_API_URL || 'https://hindsight.astro.ai.id').replace(/\/$/, '')

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message)
  }
}

async function request<T>(path: string, init?: RequestInit & { timeoutMs?: number }): Promise<T> {
  const ctrl = new AbortController()
  const timer = setTimeout(() => ctrl.abort(), init?.timeoutMs ?? 30_000)
  let res: Response
  try {
    res = await fetch(API_URL + path, {
      ...init,
      signal: ctrl.signal,
      headers: { accept: 'application/json', ...(init?.body ? { 'content-type': 'application/json' } : {}), ...init?.headers },
    })
  } catch {
    throw new ApiError(ctrl.signal.aborted ? 'The request timed out. Check your connection.' : 'Network error. Check your connection.', 0)
  } finally {
    clearTimeout(timer)
  }
  const body = await res.json().catch(() => null)
  if (!res.ok) throw new ApiError((body && typeof body.error === 'string' && body.error) || `Request failed (${res.status})`, res.status)
  return body as T
}

const post = <T>(path: string, data: unknown, timeoutMs?: number) =>
  request<T>(path, { method: 'POST', body: JSON.stringify(data), timeoutMs })

export const api = {
  config: () => request<ApiConfig>('/api/config'),
  trending: () => request<{ tokens: TokenSummary[] }>('/api/trending').then((r) => r.tokens),
  search: (q: string) => request<{ tokens: TokenSummary[] }>(`/api/search?q=${encodeURIComponent(q)}`).then((r) => r.tokens),
  token: (mint: string) => request<{ token: TokenSummary }>(`/api/token/${mint}`).then((r) => r.token),
  snapshot: (mint: string) => request<{ snapshot: Snapshot }>(`/api/token/${mint}/snapshot`).then((r) => r.snapshot),
  trades: (address: string, days = 7) =>
    request<{ trades: WalletTrade[]; truncated: boolean }>(`/api/wallet/${address}/trades?days=${days}`, { timeoutMs: 45_000 }),
  report: (address: string) =>
    request<{ report: Report }>(`/api/wallet/${address}/report`, { timeoutMs: 60_000 }).then((r) => r.report),
  grade: (req: GradeRequest) => post<{ grade: Grade }>('/api/grade', req, 45_000).then((r) => r.grade),
  sealPrepare: (owner: string, memo: string) => post<SealPrepareResponse>('/api/seal/prepare', { owner, memo }),
  sealSubmit: (transaction: string) => post<SealSubmitResponse>('/api/seal/submit', { transaction }, 45_000),
  sealMessage: (owner: string, memo: string, signature: string) =>
    post<SealSubmitResponse>('/api/seal/message', { owner, memo, signature }, 45_000),
  sealVerify: (signature: string, cluster: SealCluster) => request<SealVerifyResponse>(`/api/seal/${signature}?cluster=${cluster}`),
  siws: (address: string, signedMessage: string, signature: string) =>
    post<{ verified: boolean; reason?: string; seeker: SeekerStatus | null }>('/api/auth/siws', {
      address,
      signedMessage,
      signature,
    }),
  seeker: (address: string) => request<SeekerStatus>(`/api/seeker/${address}`),
}

export { explorerTxUrl } from '@/shared/cluster'

export function explorerAddressUrl(address: string, cluster: 'devnet' | 'mainnet' = 'mainnet'): string {
  return `https://explorer.solana.com/address/${address}${cluster === 'devnet' ? '?cluster=devnet' : ''}`
}

export function geckoTerminalUrl(poolOrToken: string, kind: 'pools' | 'tokens' = 'tokens'): string {
  return `https://www.geckoterminal.com/solana/${kind}/${poolOrToken}`
}
