import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    // Unit tests never call CoinGecko; config.ts only needs the variable to exist.
    env: { COINGECKO_API_KEY: 'test-key-not-used' },
    include: ['test/**/*.test.ts'],
  },
})
