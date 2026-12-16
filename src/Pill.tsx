import { useContext } from 'react'
import { addDays, cellState, PACK_SIZE, PACKS, planDay, type CellState, type Patient } from './plan'
import { Deep } from './ui'

const WORDS: Record<CellState, string> = {
  taken: 'dose confirmed',
  missed: 'not confirmed',
  today: "today's dose, not confirmed yet",
  future: 'still to come',
}

export const shortDate = (key: string) => {
  const [y, m, d] = key.split('-').map(Number)
  return new Date(y, m - 1, d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })
}

export const weekday = (key: string) => {
  const [y, m, d] = key.split('-').map(Number)
  return new Date(y, m - 1, d).toLocaleDateString('en-GB', { weekday: 'short' })
}

/** Gradients shared by every blister on the page. */
export function FoilDefs() {
  return (
    <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden="true">
      <defs>
        <radialGradient id="cavity" cx=".5" cy=".42" r=".6">
          <stop offset=".55" stopColor="#f4f8f7" />
          <stop offset=".82" stopColor="#b9c7c4" />
          <stop offset="1" stopColor="#f8fbfa" />
        </radialGradient>
        <radialGradient id="tablet" cx=".36" cy=".3" r=".8">
          <stop offset="0" stopColor="#e0704f" />
          <stop offset=".5" stopColor="#c4472b" />
          <stop offset="1" stopColor="#8f2f1a" />
        </radialGradient>
        <radialGradient id="depth" cx=".5" cy=".6" r=".6">
          <stop offset="0" stopColor="#35524d" />
          <stop offset="1" stopColor="#0f2a26" />
        </radialGradient>
        <linearGradient id="flap" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset="1" stopColor="#a5b6b2" />
        </linearGradient>
      </defs>
    </svg>
  )
}

/** Foil flaps left around a burst cavity. Their lengths differ so no tear looks stamped. */
const FLAPS = [6.2, 4.1, 7, 5.1, 3.6, 6.6, 4.6, 5.8]

/** One blister. A dose that was taken leaves torn foil; a dose that was not is a pill still in the pack. */
export function Pill({ state, label, pop, turn = 0 }: { state: CellState; label?: string; pop?: boolean; turn?: number }) {
  return (
    <svg
      className={`pill is-${state}${pop ? ' pop' : ''}`}
      viewBox="0 0 40 40"
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    >
      {label && <title>{label}</title>}
      <circle className="cavity" cx="20" cy="20" r="16.5" />
      {state === 'taken' && (
        <g transform={`translate(20 20) rotate(${turn * 37})`}>
          <circle className="hole" r="12" />
          {FLAPS.map((h, i) => (
            <g key={i} transform={`rotate(${i * 45})`}>
              <path className="flap" d={`M-5.2 11.8 L${i % 2 ? 1.4 : -1.2} ${11.8 - h} L5.2 11.8Z`} style={{ '--shut': 11.8 / h } as React.CSSProperties} />
            </g>
          ))}
          <path className="crease" d="M-14.5 -3.5 L-12.4 -1 M9.5 -11.5 L11 -8.6 M4 14.6 L6.6 12.6" />
          {pop && [20, 95, 150, 215, 290, 335].map((a) => (
            <g key={a} transform={`rotate(${a})`}><path className="shard" d="M-1.3 10 L.4 7.6 L1.5 10.4Z" /></g>
          ))}
        </g>
      )}
      {(state !== 'taken' || pop) && (
        <g className="tablet">
          <circle className="body" cx="20" cy="20" r="11" />
          <path className="score" d="M12 20.4h16" />
          <path className="groove" d="M12 21.6h16" />
          <path className="shine" d="M12.4 15.6a9 9 0 0 1 6-4.5" />
        </g>
      )}
      <path className="gloss" d="M7.5 15.5A13.4 13.4 0 0 1 17 7" />
      {(state === 'today' || state === 'missed') && <circle className="ring" cx="20" cy="20" r="18" />}
    </svg>
  )
}

/** True in the moments after a confirmation, on both sides and in a second window. */
const justTaken = (patient: Patient, key: string) =>
  !!patient.doses[key] && Math.abs(Date.now() - new Date(patient.doses[key].at).getTime()) < 3000

export function PackHead({ patient, index }: { patient: Patient; index: number }) {
  return (
    <div className="pack-head">
      <strong>Pack {index + 1} of {PACKS}</strong>
      <span>
        {shortDate(addDays(patient.start, index * PACK_SIZE))} to {shortDate(addDays(patient.start, (index + 1) * PACK_SIZE - 1))}
      </span>
    </div>
  )
}

/** A printed card holding a foil sheet of 28 doses, four tear-off weeks of seven. */
export function Pack({ patient, index, today, printed }: { patient: Patient; index: number; today: string; printed?: boolean }) {
  const first = index * PACK_SIZE
  if (useContext(Deep))
    // The scene draws the pack here. The same 28 days stay in the page as text for screen readers.
    return (
      <div className="slot" data-pack={`${patient.id}:${index}`} data-mode={printed ? 'hero' : 'sheet'}>
        <ul className="sr" aria-label={`Pack ${index + 1} of ${PACKS}`}>
          {Array.from({ length: PACK_SIZE }, (_, i) => {
            const day = first + i + 1
            return <li key={day}>Day {day}, {shortDate(addDays(patient.start, day - 1))}: {WORDS[cellState(patient, day, today)]}</li>
          })}
        </ul>
      </div>
    )
  return (
    <div className={printed ? 'card printed' : 'card'}>
      <PackHead patient={patient} index={index} />
      {printed && (
        <div className="weekdays" aria-hidden="true">
          {Array.from({ length: 7 }, (_, i) => <span key={i}>{weekday(addDays(patient.start, i))}</span>)}
        </div>
      )}
      <div className="pack">
        {[0, 1, 2, 3].map((week) => (
          <div className="week" key={week}>
            {Array.from({ length: 7 }, (_, i) => {
              const day = first + week * 7 + i + 1
              const key = addDays(patient.start, day - 1)
              const state = cellState(patient, day, today)
              return (
                <div className={`cell c-${state}`} key={day}>
                  <Pill state={state} turn={day} pop={justTaken(patient, key)} label={`Day ${day}, ${shortDate(key)}: ${WORDS[state]}`} />
                  {printed && <span aria-hidden="true">{day}</span>}
                </div>
              )
            })}
          </div>
        ))}
      </div>
    </div>
  )
}

/** All six packs at a glance. */
export function Journey({ patient, today, label }: { patient: Patient; today: string; label: string }) {
  const now = Math.floor((planDay(patient, today) - 1) / PACK_SIZE)
  return (
    <div className="journey" role="img" aria-label={label}>
      {Array.from({ length: PACKS }, (_, p) => (
        <svg key={p} viewBox="0 0 58 34" className={p === now ? 'now' : undefined}>
          <rect className="sheet-bg" x=".75" y=".75" width="56.5" height="32.5" rx="3.5" />
          {Array.from({ length: PACK_SIZE }, (_, i) => (
            <circle key={i} className={`dot d-${cellState(patient, p * PACK_SIZE + i + 1, today)}`} cx={8 + (i % 7) * 7} cy={6.5 + Math.floor(i / 7) * 7} r="2.35" />
          ))}
        </svg>
      ))}
      <em>First 2 months</em>
      <em>Next 4 months</em>
    </div>
  )
}

/** The last 14 days cut from a plan, today on the right. */
export function Strip({ patient, today }: { patient: Patient; today: string }) {
  return (
    <div className="strip" aria-hidden="true">
      {Array.from({ length: 14 }, (_, i) => {
        const key = addDays(today, i - 13)
        if (key < patient.start) return <span key={key} className="blank" />
        const state = patient.doses[key] ? 'taken' : key === today ? 'today' : 'missed'
        return <span key={key} className="foil"><Pill state={state} turn={i + patient.name.length} pop={justTaken(patient, key)} /></span>
      })}
    </div>
  )
}

/** Stands in for a photo in sample records. */
export function SamplePhoto() {
  return (
    <svg className="sample-photo" viewBox="0 0 160 120" role="img" aria-label="Illustration of three tablets in an open hand">
      <rect width="160" height="120" fill="#b9c9c6" />
      <g fill="none" stroke="#a9745a" strokeWidth="17" strokeLinecap="round">
        <path d="M54 66 43 26M71 60 67 14M90 60 93 15M107 66 117 29" />
        <path d="M44 100C34 90 26 80 19 66" strokeWidth="18" />
      </g>
      <path d="M36 120C36 92 38 70 52 60h56c12 10 14 32 12 60Z" fill="#a9745a" />
      <path d="M44 84c18-12 50-14 74-2M54 104c14-12 34-18 54-14" fill="none" stroke="#8a5a43" strokeWidth="2" strokeLinecap="round" />
      {[[66, 78], [88, 72], [84, 93]].map(([x, y]) => (
        <g key={x}>
          <ellipse cx={x} cy={y + 2} rx="10" ry="7.5" fill="#6d2213" />
          <ellipse cx={x} cy={y} rx="10" ry="7.5" fill="#c4472b" />
          <path d={`M${x - 6} ${y}h12`} stroke="#8f2f1a" strokeWidth="1.4" />
        </g>
      ))}
    </svg>
  )
}
