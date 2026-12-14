# Hindsight

![Hindsight: seal why you bought on Solana, let the market grade your reasons](docs/dapp-store/banner-1200x600.png)

**Write down why you buy. Seal it on Solana. Let CoinGecko data grade your reasons, not just your P&L.**

Hindsight is an Android app for the Solana Seeker. It is a 10-second trading journal that you can't cheat:

1. You pick the reasons behind a buy (for example "holders are growing" or "volume is ramping"), a conviction level, and a plan: target, stop and horizon.
2. The app hashes the thesis together with a CoinGecko market snapshot. Your wallet co-signs a Solana memo containing that hash, so the timestamp proves you wrote it **before** the market answered. Hindsight pays the fee, so your wallet needs no SOL.
3. When the horizon ends, Hindsight grades two things separately with CoinGecko on-chain data:
   - **Outcome**: did price hit your target or your stop first? It replays the candles from your entry onward.
   - **Reasons**: did each reason you picked actually hold? Holder growth, liquidity pulls, volume follow-through, token security, pool age, trending rank.
4. Every thesis lands in a quadrant: **Skill** (reasons held, trade won), **Luck** (won, but the reasons failed), **Bad beat** (reasons held, still lost) or **Mistake**. Over time, Insights show which of your reasons actually make you money, and whether your 5/5 conviction means anything.

> Two traders can both make +40% on the same token and get different report cards. That is the point.

- **Demo video (≤ 3 min):** https://youtu.be/FkU3yDEIy0o
- **APK:** [hindsight-1.0.0.apk](https://github.com/astrorehan/hindsight/releases/download/v1.0.0/hindsight-1.0.0.apk) (Android 7+, arm64-v8a + x86_64, [release page](https://github.com/astrorehan/hindsight/releases/tag/v1.0.0))
- **Proof page example:** [a 15-minute paper thesis on $BEAT, sealed on devnet and graded "Bad beat"](https://hindsight.astro.ai.id/v/2qauHm9TMsv6uCjsPzLrt1cPB4TwdbfamZhea2SE1GELiniPoRBjqJcb3eM1RCY8ujDh6PrbPmGDNSBRRWvQTJWn#t=eyJ2IjoxLCJpZCI6ImQ3ODI3NDk0NzE2ZDZhMmMwY2ZhODQyYiIsIm93bmVyIjoiQ0FSZ05OWFRES0VrMk5CcXo1WkpEN0d1anplOE1RRFRRUUN0UHRnd01hNjYiLCJ0cmFkaW5nQWRkcmVzcyI6bnVsbCwibW9kZSI6InBhcGVyIiwibWludCI6IjN5RWFpaURYekFzdlNrRXBva3NNSDZVUE1ob015bTFid0RUZnF5ZDRwdW1wIiwiY3JlYXRlZEF0IjoiMjAyNi0xMi0xMlQxODo0Nzo0Ni4zMDFaIiwiZW50cnkiOnsidGltZSI6IjIwMjYtMTItMTJUMTg6NDc6NDUuMDY0WiIsInByaWNlVXNkIjowLjAwMTUxMzI5NDAxNSwic291cmNlIjoic25hcHNob3QiLCJ0eEhhc2giOm51bGx9LCJyZWFzb25zIjpbInRyZW5kaW5nIiwibW9tZW50dW0iLCJsaXF1aWRpdHlfc29saWQiXSwiY29udmljdGlvbiI6NCwidGFyZ2V0UGN0Ijo1MCwic3RvcFBjdCI6MjUsImhvcml6b24iOiIxNW0iLCJub3RlIjoiIiwic25hcHNob3QiOnsidiI6MSwidGFrZW5BdCI6IjIwMjYtMTItMTJUMTg6NDc6NDUuMDY0WiIsIm1pbnQiOiIzeUVhaWlEWHpBc3ZTa0Vwb2tzTUg2VVBNaG9NeW0xYndEVGZxeWQ0cHVtcCIsInN5bWJvbCI6IkJFQVQiLCJuYW1lIjoiSGVhcnRiZWF0IiwiaW1hZ2UiOiJodHRwczovL2Fzc2V0cy5nZWNrb3Rlcm1pbmFsLmNvbS95ZGNjZzM3Y2hyZmJ4MDAzNWNzcWkxbXNmc3NkIiwicHJpY2VVc2QiOjAuMDAxNTEzMjk0MDE1LCJmZHZVc2QiOjE0Mjg5NjguNjg0NTc2NjIsIm1hcmtldENhcFVzZCI6bnVsbCwibGlxdWlkaXR5VXNkIjoxMDUxMTQuNTI4LCJ2b2x1bWUyNGhVc2QiOjExMzM3NzI3LjU3NDA3NzEsInByaWNlQ2hhbmdlUGN0Ijp7Im01IjotMy4zNywiaDEiOi0xMi4zNCwiaDYiOjg1LjgyLCJoMjQiOjU4MjkuNzd9LCJwb29sIjp7ImFkZHJlc3MiOiIxMnkyMk5yV0trRU03ZXZtczU5eHI4VkZjQm9MdTFhcXNwbXR2NzdEUVh2MiIsImRleCI6InB1bXBzd2FwIiwiY3JlYXRlZEF0IjoiMjAyNi0xMi0xMlQwNToxNToxN1oiLCJhZ2VIb3VycyI6MTMuNTR9LCJ0eG5zMWgiOnsiYnV5cyI6NDE3NSwic2VsbHMiOjMwOTQsImJ1eWVycyI6NzU0LCJzZWxsZXJzIjo2NzR9LCJob2xkZXJzIjp7ImNvdW50Ijo2MTIxLCJ0b3AxMFBjdCI6MjAuNjIwM30sImd0U2NvcmUiOjgwLjgsIm1pbnRBdXRob3JpdHkiOiJubyIsImZyZWV6ZUF1dGhvcml0eSI6Im5vIiwiZGV2SG9sZGluZ1BjdCI6MCwiY2F0ZWdvcmllcyI6WyJQdW1wIEZ1biJdLCJ0cmVuZGluZ1JhbmsiOjF9LCJzeW1ib2wiOiJCRUFUIn0). It opens in any browser and checks the seal against Solana directly.
- **API:** https://hindsight.astro.ai.id (landing, privacy, terms)

| Journal | Report card | Insights | Profile |
|---|---|---|---|
| ![Journal: unlogged buys from the demo wallet and graded theses](docs/screenshots/journal.png) | ![Report card: 30-day realized P&L, win rate and what stood out](docs/screenshots/report-card.png) | ![Insights: Skill, Luck, Bad beat and Mistake, plus win rate by reason](docs/screenshots/insights.png) | ![Profile: signing wallet on Solana devnet, Seeker checks and trading address](docs/screenshots/profile.png) |

_Screenshots from the Android emulator (MuMu) with Fake Wallet and the public demo wallet. All grades are real._

## Try it in 2 minutes

1. Install the APK on a Seeker, or on any Android 7+ phone or emulator (arm64-v8a or x86_64).
2. No Seeker wallet? Install [Fake Wallet](https://github.com/solana-mobile/mobile-wallet-adapter/releases/download/%40solana-mobile%2Fwallet-adapter-mobile%402.3.0/fakewallet-v1-release.apk) and keep it as the only wallet app, so Android shows no chooser.
3. Open Hindsight → **Connect wallet & sign in** → approve. Your wallet signs a Sign-In-With-Solana message and never needs SOL.
4. Pick **Use the demo wallet** (a public, active Solana trader, not ours) → **Show my report** to get a report card from real trades right away. You can also paste any Solana address.
5. **Journal** → tap a recent buy → pick up to 3 reasons, conviction and a plan → **Seal on Solana**. Hindsight pays the devnet fee.
6. An old buy is graded at once and labelled "written after the buy". For a thesis that counts, go back to the **Journal** tab and tap **+ Thesis** (top right), pick a trending token and choose the **15m** horizon. A notification fires when its grade is ready, about 17 minutes later.
7. On the thesis screen, tap **Verify on-chain** to check the seal against Solana directly, or open the public proof page.

---

## Why this only makes sense on a phone

- **The moment of the buy is on the phone.** Memecoin trades happen in mobile wallets. Hindsight catches every new buy from your wallet's trade history and asks "Why did you buy $X?" while the reason is still fresh. Writing it takes ten seconds with one thumb.
- **The wallet is the pen.** Seeker Connect (Mobile Wallet Adapter) signs you in and co-signs each seal. There is no account, no password, no seed phrase in the app.
- **It comes back to you.** A local notification fires when the horizon ends ("your $PUNCH thesis is ready"). Your personal rules ("don't buy after a 30% pump") show up as warnings right while you write the next thesis.

## How the CoinGecko API is used

All market data comes from the CoinGecko API (Analyst plan) through the Hindsight server, which keeps the API key and caches responses. The app never sees the key. All 12 endpoints below are called in [`server/src/market.ts`](server/src/market.ts).

| Endpoint | Plan | Used for |
|---|---|---|
| `GET /onchain/networks/solana/wallets/{address}/trades` | Analyst+ | 30-day report card, and the "unlogged buys" inbox that detects new buys |
| `GET /onchain/wallets/{address}/pnl` | Analyst+ | All-time realized P&L, shown under the 30-day figure on the report card |
| `GET /onchain/networks/solana/tokens/{mint}/ohlcv/{timeframe}` | Analyst+ | Grading: target/stop path, horizon return, best/worst excursion, SOL benchmark. Report: "sold too early?" (24h after each exit) and "bought after a pump?" (6h before each entry). Validators: dip buy, volume follow-through |
| `GET /onchain/networks/solana/tokens/{mint}/holders_chart` | Analyst+ | "Holders are growing" validator: holder count from entry to horizon |
| `GET /onchain/networks/solana/pools/{pool}/liquidity_events` | Analyst+ | "Liquidity looks solid" validator: LP removed during the horizon |
| `GET /onchain/networks/solana/tokens/{mint}?include=top_pools` | Demo+ | Snapshot at seal time: price, FDV, market cap, liquidity, volume, price change, 1h buys/sells, pool age |
| `GET /onchain/networks/solana/tokens/{mint}/info` | Demo+ | Snapshot and "clean token" validator: mint/freeze authority, holder distribution, GeckoTerminal score, categories |
| `GET /onchain/networks/solana/trending_pools` | Demo+ | Paper-thesis token picker and the "it's trending" validator |
| `GET /onchain/search/pools` | Demo+ | Token search by name, symbol or mint |
| `GET /onchain/networks/solana/tokens/multi/{mints}` | Demo+ | Names and logos for tokens in a wallet's trades |
| `GET /onchain/networks/solana/tokens/{SOL}/pools` | Demo+ | Finds the busiest SOL/USDC pool for the benchmark (sorted by 24h volume) |
| `GET /onchain/networks/solana/pools/{pool}/ohlcv/{timeframe}` | Demo+ | SOL benchmark: "what if you had just held SOL over the same window?" |

How the pieces fit:
- **Snapshot**: when you seal, the server snapshots the token from 3 endpoints: price, liquidity, volume, holders, token security, pool age and trending rank. The snapshot is part of the hashed thesis, so the conditions at entry are sealed too.
- **Grading** ([`server/src/engine/grade.ts`](server/src/engine/grade.ts)): fetches only the data the selected reasons need, then runs a pure, unit-tested evaluation ([`path.ts`](server/src/engine/path.ts), [`validators.ts`](server/src/engine/validators.ts)). If one candle touches both target and stop, it counts as a stop (the conservative choice). If CoinGecko has no data for a reason, the verdict is "no data", never a guess.
- **SOL benchmark**: token OHLCV comes from a token's "most liquid pool". For wrapped SOL, that list is currently topped by pools that report a multi-billion-dollar reserve but barely trade, so the benchmark reads the busiest SOL/USDC pool instead (pool OHLCV with `token=SOL`).
- **Report card** ([`server/src/engine/report.ts`](server/src/engine/report.ts)): win rate, disposition effect (how long you hold winners vs losers), money left on the table after each exit, and whether chasing pumps hurts your win rate. Multi-hop swaps are netted per transaction so routing hops don't show up as fake trades.

## How Solana Mobile is used

- **Seeker Connect** ([`@solana-mobile/seeker-connect-react-native`](mobile/components/seeker-wallet-provider.tsx)): connect, **Sign-In-With-Solana** (the server verifies the signed message, domain and issue time), and `signTransactions` for seals.
- **Sponsored seals, zero SOL needed**: the server builds a devnet memo transaction where it is the fee payer and the user is a required signer. The wallet only co-signs, the server checks the user's signature and submits ([`server/src/solana.ts`](server/src/solana.ts)). This is why the flow works with a fresh wallet such as Fake Wallet. If a wallet refuses to co-sign a transaction it doesn't pay for, Hindsight falls back to `signMessages` and anchors `memo|owner|signature` instead.
- **Verification without trusting us**: "Verify on-chain" reads the transaction straight from a Solana RPC node, recomputes the thesis hash on the phone and checks the signer ([`mobile/lib/verify.ts`](mobile/lib/verify.ts)). Shared links open a public proof page that does the same in any browser. The thesis travels in the URL fragment, so our server never receives it.
- **Seeker Genesis Token and `.skr`**: after sign-in, the server checks the wallet on mainnet for the Seeker Genesis Token and its primary `.skr` domain (`@solana-mobile/skr-genesis-token`, `@solana-mobile/skr-domain`) and shows them in the profile.
- **Android-native touches**: haptics, local notifications at horizon end, the system share sheet, and an in-app browser for explorer links.

Seals go to **devnet**; reading trades and prices uses mainnet data through CoinGecko. A Solana address is the same keypair on both networks. Moving seals to mainnet is one setting on each side, see [Path to mainnet](#path-to-mainnet).

## Architecture

```
 Android (Expo SDK 58, React Native 0.88)            hindsight.astro.ai.id (Hono on Node 22, Docker, Caddy TLS)
 ├─ Seeker Connect: sign-in, co-sign seals    ─────► ├─ /api/trending, /api/search, /api/token/:mint/snapshot
 ├─ TanStack Query + local storage (journal)         ├─ /api/wallet/:address/trades | /report
 ├─ react-native-svg charts                          ├─ /api/grade        (pure engine + CoinGecko data, cached)
 ├─ expo-notifications (horizon reminders)           ├─ /api/seal/prepare → user co-signs → /api/seal/submit
 └─ @noble/hashes (thesis hash = server's hash)      ├─ /api/auth/siws, /api/seeker/:address (SGT, .skr on mainnet)
                                                     └─ /v/:signature  public proof page
                                                           │                    │
                                                  CoinGecko API (Analyst)   Solana devnet (memo program)
```

- **Your journal stays on your phone.** The server stores nothing about theses. It processes grading requests in memory. Only the SHA-256 hash goes on-chain.
- The canonical JSON and the hash are shared code ([`shared/canonical.ts`](shared/canonical.ts)). A unit test checks that the app's hash equals the server's hash, and another checks the proof page's browser implementation.

## Run it yourself

### Server

```bash
cd server
cp .env.example .env          # set COINGECKO_API_KEY (Analyst plan or above for wallet/OHLCV/holders endpoints)
npm install
# fee payer for sponsored seals (devnet): any 64-byte Solana keypair JSON
#   solana-keygen new -o ../.secrets/fee-payer-devnet.json   then fund it at https://faucet.solana.com
npm run dev                   # http://localhost:8787
npm test                      # engine, canonical hashing, proof page parity
```

Docker: `docker compose -f server/docker-compose.yml up -d --build`. It mounts the fee-payer keypair read-only and joins an external `web` network for the reverse proxy.

### Mobile app

```bash
cd mobile
npm install
EXPO_PUBLIC_API_URL=https://hindsight.astro.ai.id npm run web   # browser preview with an in-browser demo key
npm test && npm run typecheck
```

Android (Seeker Connect is native, so Expo Go won't work):

```bash
npx eas-cli build -p android --profile preview      # APK, built in the cloud
# or locally with Android Studio: npm run android
```

To test with **Fake Wallet** on an emulator: `npx solana-mobile@latest device install fakewallet`, then install the APK.

### Environment

`server/.env.example` documents every variable. `mobile` only needs `EXPO_PUBLIC_API_URL` (default: the hosted API) and `EXPO_PUBLIC_SEAL_CLUSTER` (default: `devnet`, set in `mobile/eas.json`). **The CoinGecko API key never ships in the APK.**

## Honest limits

- **Devnet.** Seals prove timing and authorship, not that funds moved. Devnet can be reset, so devnet proofs are not permanent ([Solana docs: Clusters](https://solana.com/docs/references/clusters)). See [Path to mainnet](#path-to-mainnet).
- **Watch-only addresses.** A pasted trading address is labelled unverified. The demo wallet is a public, active Solana trader, not ours, so theses on its buys are graded but never count toward Insights.
- **Written after the fact.** A thesis written more than 15 minutes after the buy is labelled "written after the buy". It still gets a grade, but it never counts toward Insights. Paper theses use the live price at the moment of sealing, and a snapshot older than 5 minutes is refreshed before sealing.
- **Thin data.** Brand-new tokens can lack candles or holder history. Hindsight then says "no data" instead of grading.

## Path to mainnet

Everything Hindsight reads is already mainnet: prices, candles, holders, liquidity and wallet trades come from CoinGecko's Solana mainnet data, and the Seeker Genesis Token and `.skr` checks read mainnet. Only the seal (a memo holding the thesis hash) is written to devnet, so judges and new users can try the full flow without SOL.

**The switch is built in: one setting on each side, devnet by default.**

| Where | Setting | For mainnet |
|---|---|---|
| Server (`server/.env`) | `SEAL_CLUSTER` | `mainnet` |
| Server | `MAINNET_RPC_URL` | a private RPC endpoint (public endpoints are rate limited; the docs point production apps to RPC providers, [Solana docs: Clusters](https://solana.com/docs/references/clusters)) |
| Server (`server/.env`, read by docker compose) | `FEE_PAYER_FILE` | a separate keypair funded with real SOL |
| Server | `SEAL_DAILY_LIMIT_PER_WALLET` | defaults to 25 on mainnet (0 = no cap, the devnet default) |
| App build (`mobile/eas.json`) | `EXPO_PUBLIC_SEAL_CLUSTER` | `mainnet`, then rebuild the APK |
| App build, optional | `EXPO_PUBLIC_MAINNET_RPC_URL` | RPC the phone uses for **Verify on-chain** |

- Every seal records its cluster, so seals made on devnet before the switch keep verifying against devnet. Proof links for mainnet seals carry `?cluster=mainnet`.
- If the app build and the server disagree on the cluster, the app refuses to seal rather than sign for the wrong network.
- Tested without spending anything: a server started with `SEAL_CLUSTER=mainnet` and an empty throwaway keypair reports `mainnet` in `/api/config`, builds the seal transaction with a mainnet blockhash, and serves proof pages that read mainnet RPC. Nothing was submitted.

**Cost.** Solana charges a base fee of 5,000 lamports per signature ([Solana docs: Fees](https://solana.com/docs/core/fees)). A sponsored seal carries two signatures (fee payer and user): 10,000 lamports, or 0.00001 SOL per seal and 0.01 SOL per 1,000 seals, before any priority fee. The memo creates no accounts, so there is no rent.

**Still needed before real users:**
1. **Abuse limits.** The server pays every fee. Today there are 20 seal requests per 10 minutes per IP and, on mainnet, the per-wallet daily cap. Next: tie seals to the signed-in session, or let users pay their own fee.
2. **Backup.** Theses live only on the phone. Add export/import and optional encrypted sync keyed to the wallet.
3. **Data plan.** The wallet-trades, OHLCV, holders and liquidity endpoints need CoinGecko's Analyst plan or above; the hackathon's free access ends on 31 Dec 2026.
4. **Distribution.** Publish on the Solana dApp Store (listing assets are in `docs/dapp-store/`).

## Roadmap

Not built yet, and not claimed as built:
- **Pro plan**: unlimited theses, weekly insights, and a public verified track record for callers. Paid with USDC or SKR through Mobile Wallet Adapter, with a discount for Seeker Genesis holders.
- **Pre-buy share sheet**: share a token from any wallet app to Hindsight to seal a thesis before buying.
- **Personal rule enforcement**: a warning before buying, based on your own losing patterns.

## Attribution

Data provided by [CoinGecko](https://www.coingecko.com/en/api). On-chain data provided by [GeckoTerminal](https://www.geckoterminal.com).

Built from the official Solana Mobile `expo-kit-minimal` template. Built for the Long Tail hackathon (CoinGecko × Solana Mobile, Seeker track).

## Credits

Hindsight uses [Bricolage Grotesque](https://github.com/google/fonts/tree/main/ofl/bricolagegrotesque) by Mathieu Triay for headings and tabular figures, and [DM Sans](https://github.com/google/fonts/tree/main/ofl/dmsans) by Colophon Foundry for text and controls. Both are distributed under the [SIL Open Font License 1.1](https://openfontlicense.org/). Static Latin subsets and the original licenses are bundled in [mobile/assets/fonts](mobile/assets/fonts).

The horizon eye and Pip, the journal owl, are original Hindsight artwork. Their [SVG sources](docs/brand) include the store banner and icon layers.

[Compare Onyx, Harbor and Grove](docs/preview-web/palette-options.png) or [see the four onboarding steps](docs/preview-web/onboarding-steps.png).

To switch palettes, set `ACTIVE_PALETTE` in [the app theme](mobile/constants/theme.ts) to `'onyx'`, `'harbor'` or `'grove'`. Run `node mobile/scripts/make-icons.mjs` from the repository root with Node 22.18+ and Playwright with Chromium available. This syncs the SVG paints, Expo colours, PNGs, server icon and public page styles. Each SVG’s `data-token` names the theme colour for the adjacent fill, stroke or gradient stop.
