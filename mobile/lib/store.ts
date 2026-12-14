// App state: session, theses and personal rules. Kept on the device (AsyncStorage);
// the only copy that leaves the phone is the SHA-256 hash in the on-chain memo.
import AsyncStorage from '@react-native-async-storage/async-storage'
import { useSyncExternalStore } from 'react'
import type { Grade, SeekerStatus, Thesis } from '@/shared/types'

export type TradingSource = 'wallet' | 'pasted' | 'demo'

export const SOURCE_LABEL: Record<TradingSource, string> = {
  wallet: 'Your wallet',
  pasted: 'Watch only · unverified',
  demo: 'Demo wallet',
}

export interface Session {
  /** The wallet that signs seals (Seeker Connect / Fake Wallet / web demo key). */
  owner: string
  walletLabel: string | null
  siws: { verified: boolean; at: string; reason?: string } | null
  seeker: SeekerStatus | null
  /** Mainnet address whose trades feed the report and the inbox. */
  tradingAddress: string | null
  tradingSource: TradingSource | null
  onboardedAt: string | null
}

export type RuleKind = 'avoid_reason' | 'pump_guard'

export interface Rule {
  id: string
  kind: RuleKind
  reasonId?: string
  thresholdPct?: number
  text: string
  createdAt: string
}

export interface AppState {
  hydrated: boolean
  session: Session | null
  theses: Thesis[]
  rules: Rule[]
  dismissedTrades: string[]
}

const STORAGE_KEY = 'hindsight:v1:state'

let state: AppState = { hydrated: false, session: null, theses: [], rules: [], dismissedTrades: [] }
const listeners = new Set<() => void>()
let saveTimer: ReturnType<typeof setTimeout> | null = null

function emit() {
  for (const l of listeners) l()
}

function persist() {
  if (saveTimer) clearTimeout(saveTimer)
  saveTimer = setTimeout(() => {
    const { hydrated: _h, ...rest } = state
    AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(rest)).catch(() => {})
  }, 250)
}

function set(updater: (s: AppState) => Partial<AppState>) {
  state = { ...state, ...updater(state) }
  emit()
  if (state.hydrated) persist()
}

export async function hydrate(): Promise<void> {
  if (state.hydrated) return
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY)
    const saved = raw ? (JSON.parse(raw) as Partial<AppState>) : {}
    state = {
      hydrated: true,
      session: saved.session ?? null,
      theses: Array.isArray(saved.theses) ? saved.theses : [],
      rules: Array.isArray(saved.rules) ? saved.rules : [],
      dismissedTrades: Array.isArray(saved.dismissedTrades) ? saved.dismissedTrades : [],
    }
  } catch {
    state = { ...state, hydrated: true }
  }
  emit()
}

export function getState(): AppState {
  return state
}

export function subscribe(listener: () => void): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

// Select existing references or primitives. useSyncExternalStore compares the
// result with Object.is, so updating one thesis doesn't invalidate the router.
export function useAppState<T>(select: (s: AppState) => T): T {
  const snapshot = () => select(state)
  return useSyncExternalStore(subscribe, snapshot, snapshot)
}

export const actions = {
  setSession(session: Session | null) {
    set(() => ({ session }))
  },
  updateSession(patch: Partial<Session>) {
    set((s) => (s.session ? { session: { ...s.session, ...patch } } : {}))
  },
  addThesis(t: Thesis) {
    set((s) => ({ theses: [t, ...s.theses.filter((x) => x.id !== t.id)] }))
  },
  updateThesis(id: string, patch: Partial<Thesis>) {
    set((s) => ({ theses: s.theses.map((t) => (t.id === id ? { ...t, ...patch } : t)) }))
  },
  setGrade(id: string, grade: Grade) {
    set((s) => ({ theses: s.theses.map((t) => (t.id === id ? { ...t, grade } : t)) }))
  },
  removeThesis(id: string) {
    set((s) => ({ theses: s.theses.filter((t) => t.id !== id) }))
  },
  addRule(rule: Omit<Rule, 'id' | 'createdAt'>) {
    set((s) => {
      const dup = s.rules.find((r) => r.kind === rule.kind && r.reasonId === rule.reasonId)
      if (dup) return {}
      return { rules: [...s.rules, { ...rule, id: newId(), createdAt: new Date().toISOString() }] }
    })
  },
  removeRule(id: string) {
    set((s) => ({ rules: s.rules.filter((r) => r.id !== id) }))
  },
  dismissTrade(tradeId: string) {
    set((s) => ({ dismissedTrades: [...s.dismissedTrades.slice(-300), tradeId] }))
  },
  /** Disconnect: forget the session but keep the journal on this device. */
  signOut() {
    set(() => ({ session: null }))
  },
  /** Wipe everything stored by Hindsight on this device. */
  resetAll() {
    set(() => ({ session: null, theses: [], rules: [], dismissedTrades: [] }))
  },
}

export function newId(): string {
  const bytes = new Uint8Array(12)
  globalThis.crypto.getRandomValues(bytes)
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('')
}
