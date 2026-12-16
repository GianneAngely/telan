import { useContext } from 'react'
import { dayKey, PACK_SIZE, PLAN_DAYS, planDay, tally } from './plan'
import { Pack, shortDate } from './Pill'
import { Records } from './Records'
import { SYMPTOMS } from './symptoms'
import { ME, update, usePatients } from './store'
import { open } from './nav'
import { Row } from './Icon'
import { Deep, SUPPORTER, time, useToday } from './ui'

const greeting = () => {
  const h = new Date().getHours()
  return h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening'
}

const useMe = () => usePatients().find((p) => p.id === ME)!

export function Today() {
  const me = useMe()
  const today = useToday()
  const deep = useContext(Deep)
  const day = planDay(me, today)
  const dose = me.doses[today]
  const left = PLAN_DAYS - day + (dose ? 0 : 1)

  const undo = () => {
    update(me.id, (p) => {
      const { [today]: _, ...doses } = p.doses
      return { ...p, doses }
    })
    // Undo is gone afterwards, so keyboard focus moves to the button in its place.
    requestAnimationFrame(() => document.querySelector<HTMLElement>('.act button')?.focus({ preventScroll: true }))
  }

  return (
    <div className="patient">
      <div className="top">
        <p className="hello">{greeting()}, {me.name}</p>
        <h2><span>Day</span> {day} <small>of {PLAN_DAYS}</small></h2>
      </div>

      {me.nudgedAt && !dose && (
        <p className="nudge" role="status">{SUPPORTER} is thinking of you. Have you taken today’s dose?</p>
      )}

      <Pack patient={me} index={Math.floor((day - 1) / PACK_SIZE)} today={today} printed />
      {/* Holding today's pill does what the button below does, so assistive tech only meets the button. */}
      {deep && !dose && <button className="press" data-press hidden tabIndex={-1} aria-hidden="true" onContextMenu={(e) => e.preventDefault()} />}

      <div className="act" aria-live="polite">
        {dose ? (
          <div className="done">
            <div>
              <strong>Confirmed at {time(dose.at)}</strong>
              <span>{left === 0 ? 'That was the last one.' : `${left} to go. See you tomorrow.`}</span>
            </div>
            <button className="secondary" onClick={undo}>Undo</button>
          </div>
        ) : (
          <button className="primary" onClick={() => open('dose')}>Take today’s dose</button>
        )}
      </div>
    </div>
  )
}

export function History() {
  const me = useMe()
  const today = useToday()
  const { past, taken, missed } = tally(me, today)
  return (
    <div className="record">
      <div className="facts">
        <h2>{taken} of {past} past doses confirmed</h2>
        <p>Day {planDay(me, today)} of {PLAN_DAYS}. {missed === 0 ? 'No day is missing.' : `${missed} ${missed === 1 ? 'day' : 'days'} not confirmed.`}</p>
      </div>
      <Records p={me} />
    </div>
  )
}

export function Feel() {
  const me = useMe()
  const today = useToday()
  const last = me.reports.at(-1)
  const report = (symptom: string) => {
    const saved = update(me.id, (p) => ({ ...p, reports: [...p.reports, { at: new Date().toISOString(), symptom }] }))
    open('feel', { symptom, saved })
  }
  return (
    <div className="plainly beside">
      <div>
        <h2>What are you noticing?</h2>
        <ul className="list">
          {SYMPTOMS.map((s) => <Row key={s.name} title={s.name} onClick={() => report(s.name)} />)}
        </ul>
        {last && <p className="fine">Last report: {last.symptom}, {shortDate(dayKey(new Date(last.at)))}, {time(last.at)}.</p>}
        <p className="fine">Not on this list? Tell your treatment supporter or clinic directly.</p>
      </div>
      <span className="slot" data-pack={`${me.id}:${Math.floor((planDay(me, today) - 1) / PACK_SIZE)}`} data-mode="lie" />
    </div>
  )
}
