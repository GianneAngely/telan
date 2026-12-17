import { useSyncExternalStore } from 'react'
import { addDays, dayKey, type Patient } from './plan'

// Everything lives in this browser. Nothing is sent anywhere.
const KEY = 'telan-v1'
export const ME = 'amara'

const at = (key: string, time: string) => new Date(`${key}T${time}:00`).toISOString()

/** Eight invented patients, dated relative to today so the demo never goes stale. */
export const seed = (now: Date): Patient[] => {
  const today = dayKey(now)
  const ago = (n: number) => addDays(today, -n)
  const make = (
    id: string,
    name: string,
    place: string,
    day: number,
    missedAgo: number[],
    takenToday: boolean,
    extra: Partial<Patient> = {},
  ): Patient => {
    const start = ago(day - 1)
    const doses: Patient['doses'] = {}
    for (let n = day - 1; n >= (takenToday ? 0 : 1); n--) {
      if (missedAgo.includes(n)) continue
      const minute = String((day * 7 + n * 13) % 50 + 10)
      // Before 8 am, today's samples are stamped just after midnight so they are never in the future.
      const hour = n === 0 && now.getHours() < 8 ? '00' : '07'
      doses[ago(n)] = { at: at(ago(n), `${hour}:${minute}`), photo: null }
    }
    return { id, name, place, start, doses, reports: [], contacts: [], nudgedAt: null, ...extra }
  }
  return [
    make('amara', 'Amara', 'Sample community 1', 34, [4], false),
    make('mateo', 'Mateo', 'Sample community 2', 75, [1, 2, 31], false),
    make('mei', 'Mei', 'Sample community 1', 121, [64], true),
    make('omar', 'Omar', 'Sample community 3', 17, [], true, {
      reports: [{ at: at(ago(3), '09:20'), symptom: 'Orange or red urine' }],
    }),
    make('priya', 'Priya', 'Sample community 2', 48, [20], false, {
      reports: [{ at: at(ago(1), '19:05'), symptom: 'Yellow eyes or skin' }],
    }),
    make('tomas', 'Tomas', 'Sample community 4', 93, [1, 2, 3, 4, 40, 41], false, {
      contacts: [{ at: at(ago(1), '16:30'), how: 'Called' }],
    }),
    make('grace', 'Grace', 'Sample community 3', 160, [99], true),
    make('noor', 'Noor', 'Sample community 4', 6, [], false),
  ]
}

/** Saved records keep everything that was logged and take the current sample names. The order never changes. */
export const rename = (saved: Patient[], now: Date): Patient[] => {
  const fresh = seed(now)
  return saved.map((p, i) => ({ ...p, id: fresh[i].id, name: fresh[i].name, place: fresh[i].place }))
}

const read = (): Patient[] => {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) return rename(JSON.parse(raw), new Date())
  } catch {
    // Storage blocked or unreadable: fall through to fresh sample data.
  }
  return seed(new Date())
}

let patients = read()
const listeners = new Set<() => void>()
const emit = () => listeners.forEach((l) => l())

/** Returns false when the browser refuses to store the change. */
const write = (next: Patient[]) => {
  try {
    localStorage.setItem(KEY, JSON.stringify(next))
  } catch {
    return false
  }
  patients = next
  emit()
  return true
}

// Keeps a second window (patient beside supporter) in step.
if (typeof window !== 'undefined') {
  window.addEventListener('storage', () => {
    patients = read()
    emit()
  })
}

export const usePatients = () =>
  useSyncExternalStore(
    (l) => {
      listeners.add(l)
      return () => listeners.delete(l)
    },
    () => patients,
  )

export const update = (id: string, change: (p: Patient) => Patient) =>
  write(patients.map((p) => (p.id === id ? change(p) : p)))

export const reset = () => write(seed(new Date()))
