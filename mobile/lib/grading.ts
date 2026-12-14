// Grades sealed theses once their horizon is over (and on demand for a live, interim view).
import { useEffect } from 'react'
import type { Grade, Thesis } from '@/shared/types'
import { api } from '@/lib/api'
import { actions, getState } from '@/lib/store'
import { gradeRequestFor, horizonEndMs, thesisStage } from '@/lib/thesis'

const inFlight = new Map<string, Promise<Grade>>()

export function gradeNow(t: Thesis): Promise<Grade> {
  const running = inFlight.get(t.id)
  if (running) return running
  const p = api
    .grade(gradeRequestFor(t))
    .then((g) => {
      // never replace a final grade with an interim one
      const current = getState().theses.find((x) => x.id === t.id)
      if (!(current?.grade?.status === 'final' && g.status !== 'final')) actions.setGrade(t.id, g)
      return g
    })
    .finally(() => inFlight.delete(t.id))
  inFlight.set(t.id, p)
  return p
}

async function gradeDue() {
  const now = Date.now()
  const due = getState().theses.filter((t) => {
    if (thesisStage(t, now) !== 'ready') return false
    // already asked after the horizon ended and got no final grade: wait 5 minutes before asking again
    const asked = t.grade ? Date.parse(t.grade.gradedAt) : 0
    if (asked >= horizonEndMs(t) + 120_000 && now - asked < 5 * 60_000) return false
    return true
  })
  for (const t of due.slice(0, 4)) {
    await gradeNow(t).catch(() => {})
  }
}

/** Mount once at the root: grades due theses on launch, when the app returns to the foreground, and every minute. */
export function useAutoGrade(enabled: boolean) {
  useEffect(() => {
    if (!enabled) return
    void gradeDue()
    const timer = setInterval(() => void gradeDue(), 60_000)
    return () => clearInterval(timer)
  }, [enabled])
}
