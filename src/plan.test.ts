import { describe, expect, it } from 'vitest'
import { addDays, cellState, missedRun, planDay, PLAN_DAYS, reminderFile, statusOf, tally } from './plan'
import { rename, seed } from './store'
import { isUrgent } from './symptoms'

const now = new Date(2026, 11, 23, 9, 0)
const today = '2026-12-23'
const by = (id: string) => seed(now).find((p) => p.id === id)!
const take = (p: ReturnType<typeof by>, key: string) => ({
  ...p,
  doses: { ...p.doses, [key]: { at: now.toISOString(), photo: null } },
})

describe('dates', () => {
  it('crosses month, year and leap day', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01')
    expect(addDays('2028-03-01', -1)).toBe('2028-02-29')
  })
})

describe('plan', () => {
  it('counts the day from the start date and stops at the last dose', () => {
    expect(planDay(by('amara'), today)).toBe(34)
    expect(planDay(by('amara'), '2028-01-01')).toBe(PLAN_DAYS)
  })
  it('reads each cell as taken, missed, today or future', () => {
    const p = by('amara')
    expect(cellState(p, 1, today)).toBe('taken')
    expect(cellState(p, 30, today)).toBe('missed')
    expect(cellState(p, 34, today)).toBe('today')
    expect(cellState(p, 35, today)).toBe('future')
  })
  it('does not count today as missed', () => {
    expect(tally(by('amara'), today)).toEqual({ past: 33, taken: 32, missed: 1 })
    expect(missedRun(by('noor'), today)).toBe(0)
  })
})

describe('status', () => {
  const s = (id: string) => statusOf(by(id), today, isUrgent)
  it('flags two missed days in a row, not one', () => {
    expect(missedRun(by('mateo'), today)).toBe(2)
    expect(s('mateo')).toBe('follow')
    const one = take(by('mateo'), addDays(today, -2))
    expect(statusOf(one, today, isUrgent)).toBe('waiting')
  })
  it('clears the flag when today is confirmed', () => {
    expect(statusOf(take(by('mateo'), today), today, isUrgent)).toBe('taken')
  })
  it('puts an urgent symptom first, even after a confirmed dose, until a contact is logged', () => {
    const priya = take(by('priya'), today)
    expect(statusOf(priya, today, isUrgent)).toBe('clinic')
    const seen = { ...priya, contacts: [{ at: now.toISOString(), how: 'Called' as const }] }
    expect(statusOf(seen, today, isUrgent)).toBe('taken')
  })
  it('does not treat orange urine as urgent', () => expect(s('omar')).toBe('taken'))
})

describe('reminder file', () => {
  it('covers exactly the doses that are left and never names the illness', () => {
    const before = reminderFile(by('amara'), now, '07:00')
    expect(before).toContain('DTSTART:20261223T070000')
    expect(before).toContain('COUNT=135')
    expect(before).not.toMatch(/TB|tubercul|medic|pill/i)
    const after = reminderFile(take(by('amara'), today), now, '07:00')
    expect(after).toContain('DTSTART:20261224T070000')
    expect(after).toContain('COUNT=134')
  })
})

describe('sample data', () => {
  it('gives records saved under earlier names the current ones and keeps everything logged', () => {
    const old = seed(now).map((p, i) => ({ ...take(p, today), id: `old${i}`, name: `Old ${i}`, place: 'Elsewhere', nudgedAt: now.toISOString() }))
    const next = rename(old, new Date(2027, 0, 5))
    expect(next.map((p) => p.name)).toEqual(seed(now).map((p) => p.name))
    next.forEach((p, i) => expect(p).toEqual({ ...old[i], id: p.id, name: p.name, place: seed(now)[i].place }))
  })
  it('never has a dose in the future, even just after midnight', () => {
    for (const hour of [1, 7, 8, 23]) {
      const at = new Date(2026, 11, 23, hour, 0)
      for (const p of seed(at))
        for (const d of Object.values(p.doses)) expect(new Date(d.at) <= at).toBe(true)
    }
  })
})
