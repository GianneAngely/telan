import { addDays, cellState, PACK_SIZE, type CellState, type Patient } from './plan'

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

/** One blister. A dose that was taken leaves torn foil; a dose that was not is a pill still in the pack. */
export function Pill({ state, label, pop }: { state: CellState; label?: string; pop?: boolean }) {
  return (
    <svg
      className={`pill is-${state}${pop ? ' pop' : ''}`}
      viewBox="0 0 40 40"
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    >
      {label && <title>{label}</title>}
      <circle className="dome" cx="20" cy="20" r="15.5" />
      {state === 'taken' ? (
        <>
          <path className="tear" d="M20 6 L24 11 L31 9 L30 16 L35 20 L29 24 L31 31 L23 29 L19 35 L16 29 L9 31 L11 24 L5 19 L11 15 L10 9 L16 11Z" />
          <path className="hole" d="M20 11 L23 14 L28 13 L27 18 L30 20 L26 23 L27 28 L22 26 L19 30 L17 26 L12 27 L14 22 L10 19 L14 17 L13 12 L17 14Z" />
        </>
      ) : (
        <g className="tablet">
          <circle className="body" cx="20" cy="20" r="11" />
          <path className="score" d="M12.5 20h15" />
          <path className="shine" d="M13 16.5a8 8 0 0 1 6-4.6" />
        </g>
      )}
      {(state === 'today' || state === 'missed') && <circle className="ring" cx="20" cy="20" r="17.5" />}
    </svg>
  )
}

/** A foil card of 28 doses, four rows of seven. */
export function Pack({ patient, index, today, popDay }: { patient: Patient; index: number; today: string; popDay?: number }) {
  return (
    <div className="pack">
      {Array.from({ length: PACK_SIZE }, (_, i) => {
        const day = index * PACK_SIZE + i + 1
        const state = cellState(patient, day, today)
        return (
          <Pill
            key={day}
            state={state}
            pop={day === popDay}
            label={`Day ${day}, ${shortDate(addDays(patient.start, day - 1))}: ${WORDS[state]}`}
          />
        )
      })}
    </div>
  )
}

/** The last 14 days of a plan, today on the right. */
export function Strip({ patient, today }: { patient: Patient; today: string }) {
  return (
    <div className="strip" aria-hidden="true">
      {Array.from({ length: 14 }, (_, i) => {
        const key = addDays(today, i - 13)
        if (key < patient.start) return <span key={key} className="blank" />
        return <Pill key={key} state={patient.doses[key] ? 'taken' : key === today ? 'today' : 'missed'} />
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
