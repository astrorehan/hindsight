import { Hono, type Context } from 'hono'
import { cors } from 'hono/cors'
import { getConnInfo } from '@hono/node-server/conninfo'
import { CLUSTER_NAME, parseCluster } from '../../shared/cluster'
import type { ApiConfig } from '../../shared/types'
import { RateLimiter } from './cache'
import { CgError, cacheSize, cgStats } from './cg'
import { config } from './config'
import { GradeInputError, gradeThesis, validateGradeRequest } from './engine/grade'
import { buildReport } from './engine/report'
import { buildSnapshot, isAddress, normalizedTrades, searchTokens, tokenWithTopPool, trendingTokens } from './market'
import { pageAssets } from './page-assets'
import { ICON_PNG_BASE64 } from './icon-png'
import { ICON_SVG, landingPage, privacyPage, termsPage, verifyPage } from './pages'
import { QUADRANT_COPY, REASONS } from '../../shared/reasons'
import { seekerStatus } from './seeker'
import { SealError, feePayer, feePayerBalance, prepareSeal, sealWithMessage, submitSeal, verifySeal, verifySiws } from './solana'

const VERSION = '0.1.0'
const apiLimiter = new RateLimiter(120, 60_000)
const sealLimiter = new RateLimiter(20, 10 * 60_000)

function clientIp(c: Context): string {
  const fwd = c.req.header('x-forwarded-for')
  if (fwd) return fwd.split(',')[0].trim()
  try {
    return getConnInfo(c).remote.address ?? 'unknown'
  } catch {
    return 'unknown'
  }
}

async function jsonBody(c: Context): Promise<Record<string, any>> {
  const b = await c.req.json().catch(() => null)
  return b && typeof b === 'object' ? (b as Record<string, any>) : {}
}

export function createApp() {
  const app = new Hono()

  app.use(
    '/api/*',
    cors({
      origin: (origin) => (!origin || config.corsOrigins.includes(origin) ? origin : null),
      allowMethods: ['GET', 'POST', 'OPTIONS'],
      allowHeaders: ['content-type'],
      maxAge: 600,
    }),
  )

  app.use('/api/*', async (c, next) => {
    if (c.req.method === 'OPTIONS') return next()
    const ip = clientIp(c)
    const r = (c.req.path.startsWith('/api/seal') && c.req.method === 'POST' ? sealLimiter : apiLimiter).take(ip)
    if (!r.ok) {
      c.header('retry-after', String(r.retryAfterSec))
      return c.json({ error: 'Too many requests, slow down.' }, 429)
    }
    await next()
  })

  app.onError((err, c) => {
    if (err instanceof GradeInputError || (err instanceof SealError && err.status < 500)) {
      return c.json({ error: err.message }, (err instanceof SealError ? err.status : 400) as 400)
    }
    if (err instanceof SealError) return c.json({ error: err.message }, 502)
    if (err instanceof CgError) {
      console.error('[cg]', err.message)
      const status = err.status === 429 ? 503 : 502
      return c.json({ error: 'Market data is temporarily unavailable.', upstream: err.status }, status)
    }
    console.error('[api]', err)
    return c.json({ error: 'Internal error' }, 500)
  })

  // ---------------------------------------------------------------- pages
  for (const { path, bytes, type } of Object.values(pageAssets)) {
    app.get(path, (c) => c.body(bytes, 200, {
      'content-type': type,
      'cache-control': 'public, max-age=31536000, immutable',
    }))
  }
  app.get('/', (c) => c.html(landingPage()))
  app.get('/privacy', (c) => c.html(privacyPage()))
  app.get('/terms', (c) => c.html(termsPage()))
  const reasonLabels = Object.fromEntries(REASONS.map((r) => [r.id, r.label]))
  app.get('/v/:signature', (c) => {
    const sig = c.req.param('signature')
    if (!/^[1-9A-HJ-NP-Za-km-z]{64,90}$/.test(sig)) return c.html('Not found', 404)
    const cluster = parseCluster(c.req.query('cluster')) ?? 'devnet'
    return c.html(verifyPage(sig, reasonLabels, QUADRANT_COPY, cluster))
  })
  app.get('/icon.svg', (c) => c.body(ICON_SVG, 200, { 'content-type': 'image/svg+xml', 'cache-control': 'public, max-age=86400' }))
  app.get('/favicon.ico', (c) => c.body(ICON_SVG, 200, { 'content-type': 'image/svg+xml' }))
  const iconPng = Buffer.from(ICON_PNG_BASE64, 'base64')
  app.get('/icon.png', (c) => c.body(iconPng, 200, { 'content-type': 'image/png', 'cache-control': 'public, max-age=86400' }))

  // ---------------------------------------------------------------- meta
  app.get('/api/health', async (c) =>
    c.json({
      ok: true,
      version: VERSION,
      cache: cacheSize(),
      coingecko: cgStats,
      sealCluster: config.sealCluster,
      feePayerSol: await feePayerBalance(),
    }),
  )

  app.get('/api/config', async (c) => {
    const body: ApiConfig = {
      cluster: config.sealCluster,
      feePayer: (await feePayer()).address,
      demoWallet: config.demoWallet,
      explorerBase: 'https://explorer.solana.com',
      attribution: { coingecko: 'https://www.coingecko.com/en/api', geckoterminal: 'https://www.geckoterminal.com' },
    }
    return c.json(body)
  })

  // ---------------------------------------------------------------- market data
  app.get('/api/trending', async (c) => c.json({ tokens: await trendingTokens() }))

  app.get('/api/search', async (c) => {
    const q = (c.req.query('q') ?? '').slice(0, 64)
    return c.json({ tokens: await searchTokens(q) })
  })

  app.get('/api/token/:mint', async (c) => {
    const mint = c.req.param('mint')
    if (!isAddress(mint)) return c.json({ error: 'invalid mint' }, 400)
    const t = await tokenWithTopPool(mint)
    if (!t) return c.json({ error: 'Token not found on GeckoTerminal' }, 404)
    return c.json({ token: t.summary })
  })

  app.get('/api/token/:mint/snapshot', async (c) => {
    const mint = c.req.param('mint')
    if (!isAddress(mint)) return c.json({ error: 'invalid mint' }, 400)
    const snap = await buildSnapshot(mint)
    if (!snap) return c.json({ error: 'Token not found on GeckoTerminal' }, 404)
    return c.json({ snapshot: snap })
  })

  app.get('/api/wallet/:address/trades', async (c) => {
    const addr = c.req.param('address')
    if (!isAddress(addr)) return c.json({ error: 'invalid address' }, 400)
    const days = Math.min(30, Math.max(1, Number(c.req.query('days') ?? 7) || 7))
    return c.json(await normalizedTrades(addr, days))
  })

  app.get('/api/wallet/:address/report', async (c) => {
    const addr = c.req.param('address')
    if (!isAddress(addr)) return c.json({ error: 'invalid address' }, 400)
    return c.json({ report: await buildReport(addr) })
  })

  app.post('/api/grade', async (c) => {
    const req = validateGradeRequest(await c.req.json().catch(() => null))
    return c.json({ grade: await gradeThesis(req) })
  })

  // ---------------------------------------------------------------- Solana
  app.post('/api/seal/prepare', async (c) => {
    const body = await jsonBody(c)
    return c.json(await prepareSeal(String(body.owner ?? ''), String(body.memo ?? '')))
  })

  app.post('/api/seal/submit', async (c) => {
    const body = await jsonBody(c)
    return c.json(await submitSeal(String(body.transaction ?? '')))
  })

  app.post('/api/seal/message', async (c) => {
    const body = await jsonBody(c)
    return c.json(await sealWithMessage(String(body.owner ?? ''), String(body.memo ?? ''), String(body.signature ?? '')))
  })

  app.get('/api/seal/:signature', async (c) => {
    const cluster = parseCluster(c.req.query('cluster')) ?? config.sealCluster
    const v = await verifySeal(c.req.param('signature'), cluster)
    if (!v) return c.json({ error: `Seal not found on ${CLUSTER_NAME[cluster]} (yet)` }, 404)
    return c.json(v)
  })

  app.post('/api/auth/siws', async (c) => {
    const body = await jsonBody(c)
    const owner = String(body.address ?? '')
    const result = await verifySiws(owner, String(body.signedMessage ?? ''), String(body.signature ?? ''))
    const seeker = result.verified ? await seekerStatus(owner).catch(() => null) : null
    return c.json({ ...result, seeker })
  })

  app.get('/api/seeker/:address', async (c) => {
    const addr = c.req.param('address')
    if (!isAddress(addr)) return c.json({ error: 'invalid address' }, 400)
    return c.json(await seekerStatus(addr))
  })

  app.notFound((c) => c.json({ error: 'Not found' }, 404))
  return app
}
