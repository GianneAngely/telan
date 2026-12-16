import { useContext, useState } from 'react'
import {
  addDays, contactedToday, dayKey, missedRun, openUrgentReport, PACK_SIZE, PACKS, PLAN_DAYS, planDay, statusOf, tally,
  type Contact, type Patient, type Status,
} from './plan'
import { Pack, Pill, SamplePhoto, shortDate, Strip } from './Pill'
import { isUrgent } from './symptoms'
import { update, usePatients } from './store'
import { Deep, SUPPORTER, time, useToday } from './ui'

const ORDER: Status[] = ['clinic', 'follow', 'waiting', 'taken']

const describe = (p: Patient, status: Status, today: string) => {
  switch (status) {
    case 'clinic': return { title: 'Contact clinic now', note: openUrgentReport(p, isUrgent)!.symptom }
    case 'follow': return { title: 'Call or visit', note: `${missedRun(p, today)} days not confirmed` }
    case 'waiting': return { title: 'Waiting', note: 'Not confirmed yet today' }
    case 'taken': return { title: 'Confirmed', note: `Today at ${time(p.doses[today].at)}` }
  }
}

export function SupporterView() {
  const today = useToday()
  const patients = usePatients()
  const [openId, setOpenId] = useState<string>()
  const show = (id?: string) => {
    setOpenId(id)
    scrollTo(0, 0)
  }
  const open = patients.find((p) => p.id === openId)
  const deep = useContext(Deep)

  const rows = patients
    .map((p) => ({ p, status: statusOf(p, today, isUrgent) }))
    .sort((a, b) => ORDER.indexOf(a.status) - ORDER.indexOf(b.status))
  const need = rows.filter((r) => (r.status === 'clinic' || r.status === 'follow') && !contactedToday(r.p, today)).length

  return (
    <section className="supporter" aria-label="Treatment supporter view">
      <div className="board">
      {open ? (
        <Detail p={open} today={today} onBack={() => show()} />
      ) : (
        <>
          <p className="hello">{SUPPORTER}, treatment supporter (PMO in Indonesia)</p>
          <h1>
            {need === 0 ? 'Nobody needs a call right now' : `${need} ${need === 1 ? 'person needs' : 'people need'} you today`}
          </h1>
          {deep ? <Packs rows={rows} today={today} onOpen={show} /> : <>
          <div className="cols" aria-hidden="true">
            <span />
            <div>
              Last 14 days, today on the right
              <div className="dates">
                {Array.from({ length: 14 }, (_, i) => <span key={i}>{Number(addDays(today, i - 13).slice(8))}</span>)}
              </div>
            </div>
            <span />
          </div>
          <ul className="rows">
            {rows.map(({ p, status }) => {
              const d = describe(p, status, today)
              const seen = (status === 'clinic' || status === 'follow') && contactedToday(p, today)
              return (
                <li key={p.id}>
                  <button className={`row s-${status}`} onClick={() => show(p.id)}>
                    <span className="who">
                      <strong>{p.name}</strong>
                      <span>Day {planDay(p, today)}</span>
                    </span>
                    <Strip patient={p} today={today} />
                    <span className="say">
                      <strong>{seen ? 'Contacted today' : d.title}</strong>
                      <span>{d.note}</span>
                    </span>
                  </button>
                </li>
              )
            })}
          </ul>
          </>}
          <p className="legend">
            <Pill state="missed" /> A pill left in the strip is a day nobody confirmed.
          </p>
        </>
      )}
      </div>
    </section>
  )
}

/** Everybody's current pack on the table, the ones that need somebody lifted to the front. */
function Packs({ rows, today, onOpen }: { rows: { p: Patient; status: Status }[]; today: string; onOpen: (id: string) => void }) {
  const urgent = rows.filter((r) => (r.status === 'clinic' || r.status === 'follow') && !contactedToday(r.p, today))
  const rest = rows.filter((r) => !urgent.includes(r))
  return (
    <div className="lay">
      {[urgent, rest].map((list, i) => list.length > 0 && (
        <ul key={i} className={i ? 'rest' : 'urgent'}>
          {list.map(({ p, status }) => {
            const d = describe(p, status, today)
            const day = planDay(p, today)
            const seen = status !== 'taken' && status !== 'waiting' && i === 1
            return (
              <li key={p.id}>
                <button className={`row s-${status}`} onClick={() => onOpen(p.id)}>
                  <span className="sr">{p.name}, day {day}. </span>
                  <span className="slot" data-pack={`${p.id}:${Math.floor((day - 1) / PACK_SIZE)}`} data-mode={i ? 'lie' : 'up'} />
                  <span className="say">
                    <strong>{seen ? 'Contacted today' : d.title}</strong>
                    <span>{d.note}</span>
                  </span>
                </button>
              </li>
            )
          })}
        </ul>
      ))}
    </div>
  )
}

function Detail({ p, today, onBack }: { p: Patient; today: string; onBack: () => void }) {
  const status = statusOf(p, today, isUrgent)
  const d = describe(p, status, today)
  const { past, taken } = tally(p, today)
  const recent = Object.keys(p.doses).sort().reverse().slice(0, 4)
  const log = [
    ...p.reports.map((r) => ({ at: r.at, text: `Reported: ${r.symptom}` })),
    ...p.contacts.map((c) => ({ at: c.at, text: `${SUPPORTER}: ${c.how.toLowerCase()}` })),
  ].sort((a, b) => (a.at < b.at ? 1 : -1))

  const contact = (how: Contact['how']) =>
    update(p.id, (x) => ({ ...x, contacts: [...x.contacts, { at: new Date().toISOString(), how }] }))

  return (
    <>
      <button className="link back" onClick={onBack}>All patients</button>
      <div className="detail-head">
        <div>
          <h1>{p.name}</h1>
          <p>{p.place}. Day {planDay(p, today)} of {PLAN_DAYS}. {taken} of {past} past doses confirmed.</p>
        </div>
        <p className={`flag s-${status}`}><strong>{d.title}</strong>{d.note}</p>
      </div>

      <div className="packs">
        {Array.from({ length: PACKS }, (_, i) => <Pack key={i} patient={p} index={i} today={today} />)}
      </div>

      <div className="split">
        <div>
          <h2>Latest photos</h2>
          <div className="photos">
            {recent.map((key) => (
              <figure key={key}>
                {p.doses[key].photo ? <img src={p.doses[key].photo!} alt={`Dose photo, ${shortDate(key)}`} /> : <SamplePhoto />}
                <figcaption>{shortDate(key)}, {time(p.doses[key].at)}</figcaption>
              </figure>
            ))}
          </div>
          <p className="fine">A photo shows the pills, not the swallow. It starts a conversation, it does not replace one.</p>
        </div>
        <div>
          <h2>Contact</h2>
          <div className="buttons">
            <button onClick={() => contact('Called')}>I called</button>
            <button onClick={() => contact('Visited')}>I visited</button>
            <button onClick={() => contact('Went to clinic')}>We went to the clinic</button>
            {!p.doses[today] && (
              <button
                disabled={!!p.nudgedAt}
                onClick={() => update(p.id, (x) => ({ ...x, nudgedAt: new Date().toISOString() }))}
              >
                {p.nudgedAt ? 'Nudge sent' : 'Send a nudge'}
              </button>
            )}
          </div>
          <ul className="log" aria-live="polite">
            {log.length === 0 && <li>No reports or contacts yet.</li>}
            {log.map((l) => (
              <li key={l.at + l.text}><span>{shortDate(dayKey(new Date(l.at)))}, {time(l.at)}</span> {l.text}</li>
            ))}
          </ul>
        </div>
      </div>
    </>
  )
}
