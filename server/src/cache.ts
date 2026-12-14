/** Small TTL + LRU cache. Map keeps insertion order, so the first key is the least recently used. */
export class TtlCache<V> {
  private store = new Map<string, { value: V; expires: number }>()

  constructor(private maxEntries = 1000) {}

  get(key: string): V | undefined {
    const hit = this.store.get(key)
    if (!hit) return undefined
    if (hit.expires < Date.now()) {
      this.store.delete(key)
      return undefined
    }
    this.store.delete(key)
    this.store.set(key, hit)
    return hit.value
  }

  set(key: string, value: V, ttlMs: number): void {
    if (this.store.has(key)) this.store.delete(key)
    this.store.set(key, { value, expires: Date.now() + ttlMs })
    while (this.store.size > this.maxEntries) {
      const oldest = this.store.keys().next().value
      if (oldest === undefined) break
      this.store.delete(oldest)
    }
  }

  get size(): number {
    return this.store.size
  }
}

/** Fixed-window rate limiter keyed by client id (IP). */
export class RateLimiter {
  private hits = new Map<string, { count: number; resetAt: number }>()

  constructor(
    private limit: number,
    private windowMs: number,
  ) {}

  take(key: string): { ok: boolean; retryAfterSec: number } {
    const now = Date.now()
    let entry = this.hits.get(key)
    if (!entry || entry.resetAt <= now) {
      entry = { count: 0, resetAt: now + this.windowMs }
      this.hits.set(key, entry)
    }
    entry.count++
    if (this.hits.size > 10_000) {
      for (const [k, v] of this.hits) if (v.resetAt <= now) this.hits.delete(k)
    }
    return { ok: entry.count <= this.limit, retryAfterSec: Math.ceil((entry.resetAt - now) / 1000) }
  }
}
