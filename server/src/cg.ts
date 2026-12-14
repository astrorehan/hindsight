// CoinGecko Pro API client. The API key only ever lives here (server env), never in the app.
import { TtlCache } from './cache'
import { config } from './config'

export class CgError extends Error {
  constructor(
    public status: number,
    public body: string,
    public path: string,
  ) {
    super(`CoinGecko ${status} on ${path}: ${body.slice(0, 160)}`)
  }
}

type Params = Record<string, string | number | boolean | undefined | null>

const cache = new TtlCache<unknown>(3000)
const inflight = new Map<string, Promise<unknown>>()

export const cgStats = { calls: 0, cacheHits: 0, errors: 0 }

function buildUrl(path: string, params: Params): string {
  const qs = new URLSearchParams()
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== null && v !== '') qs.set(k, String(v))
  }
  const q = qs.toString()
  return `${config.cgBase}${path}${q ? `?${q}` : ''}`
}

async function fetchJson(url: string, path: string): Promise<unknown> {
  for (let attempt = 0; attempt < 3; attempt++) {
    const res = await fetch(url, {
      headers: { 'x-cg-pro-api-key': config.cgKey, accept: 'application/json' },
      signal: AbortSignal.timeout(20_000),
    })
    cgStats.calls++
    if (res.status === 429 || res.status >= 500) {
      if (attempt < 2) {
        await new Promise((r) => setTimeout(r, 800 * (attempt + 1)))
        continue
      }
    }
    if (!res.ok) {
      cgStats.errors++
      throw new CgError(res.status, await res.text().catch(() => ''), path)
    }
    return res.json()
  }
  throw new CgError(503, 'retries exhausted', path)
}

/**
 * GET a CoinGecko Pro endpoint with caching and in-flight de-duplication.
 * `ttlMs` of 0 disables caching for that call.
 */
export async function cg<T = any>(path: string, params: Params = {}, ttlMs = 60_000): Promise<T> {
  const url = buildUrl(path, params)
  const hit = cache.get(url)
  if (hit !== undefined) {
    cgStats.cacheHits++
    return hit as T
  }
  const pending = inflight.get(url)
  if (pending) return pending as Promise<T>
  const p = fetchJson(url, path)
    .then((json) => {
      if (ttlMs > 0) cache.set(url, json, ttlMs)
      return json
    })
    .finally(() => inflight.delete(url))
  inflight.set(url, p)
  return p as Promise<T>
}

/** Same as cg() but returns null on 404 instead of throwing. */
export async function cgOrNull<T = any>(path: string, params: Params = {}, ttlMs = 60_000): Promise<T | null> {
  try {
    return await cg<T>(path, params, ttlMs)
  } catch (e) {
    if (e instanceof CgError && (e.status === 404 || e.status === 400)) return null
    throw e
  }
}

export function cacheSize(): number {
  return cache.size
}
