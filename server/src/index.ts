import { serve } from '@hono/node-server'
import { createApp } from './app'
import { config } from './config'
import { feePayer } from './solana'

const app = createApp()

serve({ fetch: app.fetch, port: config.port, hostname: '0.0.0.0' }, async (info) => {
  const payer = await feePayer().catch((e) => {
    console.error('Fee payer keypair could not be loaded:', e.message)
    return null
  })
  console.log(`hindsight-api listening on :${info.port} (fee payer ${payer?.address ?? 'MISSING'})`)
})
