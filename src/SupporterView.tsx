import { addDays, contactedToday, missedRun, openUrgentReport, PACK_SIZE, PLAN_DAYS, planDay, statusOf, tally, type Patient, type Status } from './plan'
import { Mini, Pill, Strip } from './Pill'
import { Records } from './Records'
import { isUrgent } from './symptoms'
import { update, usePatients } from './store'
import { go, open, say } from './nav'
import { Icon } from './Icon'
import { SUPPORTER, time, useToday } from './ui'

const ORDER: Status[] = ['clinic', 'follow', 'waiting', 'taken']

const describe = (p: Patient, status: Status, today: string) => {
  switch (status) {
    case 'clinic': return { title: 'Contact clinic now', note: openUrgentReport(p, isUrgent)!.symptom }
    case 'follow': return { title: 'Call or visit', note: `${missedRun(p, today)} days not confirmed` }
    case 'waiting': return { title: 'Waiting', note: 'Not confirmed yet today' }
    case 'taken': return { title: 'Confirmed', note: `Today at ${time(p.doses[today].at)}` }
  }
}

/** Everybody with their status, the people who need somebody first. */
export const useRows = () => {
  const today = useToday()
  return usePatients()
    .map((p) => {
      const status = statusOf(p, today, isUrgent), asks = status === 'clinic' || status === 'follow', seen = contactedToday(p, today)
      const d = describe(p, status, today)
      return { p, status, need: asks && !seen, title: asks && seen ? 'Contacted today' : d.title, note: d.note }
    })
    .sort((a, b) => ORDER.indexOf(a.status) - ORDER.indexOf(b.status))
}

/** Everybody's current pack on the table, the ones that need somebody lifted to the front. */
export function Board() {
  const today = useToday()
  const rows = useRows()
  const need = rows.filter((r) => r.need)
  return (
    <div className="board">
      <p className="hello">{SUPPORTER}, treatment supporter (PMO in Indonesia)</p>
      <h2 className="count">
        {need.length === 0 ? 'Nobody needs a call right now' : `${need.length} ${need.length === 1 ? 'person needs' : 'people need'} you today`}
      </h2>
      <div className="lay">
        {[need, rows.filter((r) => !r.need)].map((list, i) => list.length > 0 && (
          <ul key={i} className={i ? 'rest' : 'urgent'}>
            {list.map(({ p, status, title, note }) => {
              const day = planDay(p, today), index = Math.floor((day - 1) / PACK_SIZE)
              return (
                <li key={p.id}>
                  <button className={`row s-${status}`} data-id={p.id} onClick={() => go({ who: p.id })}>
                    {/* The scene fills the slot. Where there is none, the small drawing stands in. */}
                    <span className="slot" data-pack={`${p.id}:${index}`} data-mode={i ? 'lie' : 'up'} />
                    <Mini patient={p} index={index} today={today} />
                    <span className="who"><strong>{p.name}</strong><span>Day {day}</span></span>
                    <span className="say"><strong>{title}</strong><span>{note}</span></span>
                    <Icon name="next" />
                  </button>
                </li>
              )
            })}
          </ul>
        ))}
      </div>
      <p className="legend"><Pill state="missed" /> A pill left in the strip is a day nobody confirmed.</p>
    </div>
  )
}

/** Everybody by name, with their last two weeks. */
export function People() {
  const today = useToday()
  const rows = useRows().sort((a, b) => a.p.name.localeCompare(b.p.name))
  return (
    <div className="people">
      <div className="cols" aria-hidden="true">
        <span />
        <div>
          Last 14 days, today on the right
          <div className="dates">
            {Array.from({ length: 14 }, (_, i) => <span key={i}>{Number(addDays(today, i - 13).slice(8))}</span>)}
          </div>
        </div>
      </div>
      <ul className="list">
        {rows.map(({ p, status, title, note }) => (
          <li key={p.id}>
            <button className={`row s-${status}`} data-id={p.id} onClick={() => go({ who: p.id })}>
              <span className="who"><strong>{p.name}</strong><span>Day {planDay(p, today)}</span></span>
              <Strip patient={p} today={today} />
              <span className="say"><strong>{title}</strong><span>{note}</span></span>
              <Icon name="next" />
            </button>
          </li>
        ))}
      </ul>
    </div>
  )
}

export function Detail({ p }: { p: Patient }) {
  const today = useToday()
  const { title, note, need } = useRows().find((r) => r.p.id === p.id)!
  const { past, taken } = tally(p, today)
  const nudge = () => {
    if (update(p.id, (x) => ({ ...x, nudgedAt: new Date().toISOString() }))) say(`Nudge sent to ${p.name}`)
  }
  return (
    <div className="record">
      <div className="facts">
        <p className={need ? 'flag asks' : 'flag'}><strong>{title}</strong><span>{note}</span></p>
        <p>{p.place}. Day {planDay(p, today)} of {PLAN_DAYS}. {taken} of {past} past doses confirmed.</p>
        <div className="buttons">
          <button className="primary" onClick={() => open('contact')}>Log a contact</button>
          {!p.doses[today] && (
            <button className="secondary" disabled={!!p.nudgedAt} onClick={nudge}>{p.nudgedAt ? 'Nudge sent' : 'Send a nudge'}</button>
          )}
        </div>
      </div>
      <Records p={p} />
    </div>
  )
}
