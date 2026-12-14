# Hindsight mobile app

Expo SDK 58 / React Native 0.88 app, started from the Solana Mobile `expo-kit-minimal` template.
See the [project README](../README.md) for what the app does and how CoinGecko and Solana Mobile are used.

```bash
npm install
npm run web          # browser preview (an in-browser demo key stands in for the wallet)
npm test             # unit tests (hashing parity with the server, insights, formatting)
npm run typecheck
npx eas-cli build -p android --profile preview   # installable APK
```

| Path | What |
|---|---|
| `app/` | Screens (expo-router): onboarding, journal, report, insights, profile, compose, thesis detail |
| `components/seeker-wallet-provider.tsx` | Seeker Connect: sign-in, connect, co-sign seal transactions |
| `components/seeker-wallet-provider.web.tsx` | Web-only demo wallet (never in the APK) |
| `lib/seal.ts` | Sponsored seal flow (server pays the fee, wallet co-signs) |
| `lib/verify.ts` | On-chain verification straight from Solana RPC |
| `lib/insights.ts` | Skill/luck stats, reason scores, conviction calibration, personal rules |
| `shared/` | Copy of `../shared` (types, reasons, canonical hashing), kept in sync by `npm run sync-shared` |
| `scripts/make-icons.mjs` | Renders the icon set to PNG with no dependencies |
