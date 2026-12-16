// Dose plan rules. Pure functions, no browser APIs, covered by plan.test.ts.

export const PACK_SIZE = 28
export const PACKS = 6
export const PLAN_DAYS = PACK_SIZE * PACKS // 168 daily doses
export const INTENSIVE_PACKS = 2

export type Dose = { at: string; photo: string | null } // photo null = illustrated sample
export type Report = { at: string; symptom: string }
export type Contact = { at: string; how: 'Called' | 'Visited' | 'Went to clinic' }

export type Patient = {
  id: string
  name: string
  place: string
  start: string // YYYY-MM-DD, local
  doses: Record<string, Dose> // keyed by local YYYY-MM-DD
  reports: Report[]
  contacts: Contact[]
  nudgedAt: string | null
}

export type CellState = 'taken' | 'missed' | 'today' | 'future'
export type Status = 'clinic' | 'follow' | 'waiting' | 'taken'

export const dayKey = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`

export const addDays = (key: string, n: number) => {
  const [y, m, d] = key.split('-').map(Number)
  return dayKey(new Date(y, m - 1, d + n))
}

const dayNumber = (key: string) => {
  const [y, m, d] = key.split('-').map(Number)
  return Date.UTC(y, m - 1, d) / 86_400_000
}

/** 1-based day of the plan, capped at the last day. */
export const planDay = (p: Patient, today: string) =>
  Math.min(dayNumber(today) - dayNumber(p.start) + 1, PLAN_DAYS)

export const cellState = (p: Patient, day: number, today: string): CellState => {
  const key = addDays(p.start, day - 1)
  if (p.doses[key]) return 'taken'
  if (key === today) return 'today'
  return key < today ? 'missed' : 'future'
}

/** Unconfirmed days in a row, ending yesterday. */
export const missedRun = (p: Patient, today: string) => {
  let n = 0
  for (let key = addDays(today, -1); key >= p.start && !p.doses[key]; key = addDays(key, -1)) n++
  return n
}

export const tally = (p: Patient, today: string) => {
  const past = planDay(p, today) - 1
  let taken = 0
  for (let i = 0; i < past; i++) if (p.doses[addDays(p.start, i)]) taken++
  return { past, taken, missed: past - taken }
}

export const contactedToday = (p: Patient, today: string) =>
  p.contacts.some((c) => dayKey(new Date(c.at)) === today)

/** An urgent report stays open until the supporter logs a contact after it. */
export const openUrgentReport = (p: Patient, isUrgent: (symptom: string) => boolean) =>
  p.reports.find((r) => isUrgent(r.symptom) && !p.contacts.some((c) => c.at >= r.at))

export const statusOf = (
  p: Patient,
  today: string,
  isUrgent: (symptom: string) => boolean,
): Status => {
  if (openUrgentReport(p, isUrgent)) return 'clinic'
  if (p.doses[today]) return 'taken'
  return missedRun(p, today) >= 2 ? 'follow' : 'waiting'
}

/** Calendar file with one alarm a day for the doses that are left. The title is deliberately discreet. */
export const reminderFile = (p: Patient, now: Date, time: string) => {
  const today = dayKey(now)
  const first = p.doses[today] ? addDays(today, 1) : today
  const left = PLAN_DAYS - planDay(p, today) + (p.doses[today] ? 0 : 1)
  const stamp = now.toISOString().replace(/[-:]|\.\d{3}/g, '')
  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Telan//Dose reminder//EN',
    'BEGIN:VEVENT',
    `UID:telan-${p.id}-${stamp}`,
    `DTSTAMP:${stamp}`,
    `DTSTART:${first.replaceAll('-', '')}T${time.replace(':', '')}00`,
    'DURATION:PT5M',
    `RRULE:FREQ=DAILY;COUNT=${left}`,
    'SUMMARY:Daily reminder',
    'BEGIN:VALARM',
    'ACTION:DISPLAY',
    'DESCRIPTION:Daily reminder',
    'TRIGGER:PT0M',
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
    '',
  ].join('\r\n')
}
