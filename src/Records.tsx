import { useLayoutEffect, useRef, useState } from 'react'
import { addDays, dayKey, PACK_SIZE, PACKS, planDay, type Patient } from './plan'
import { Mini, Pack, SamplePhoto, shortDate } from './Pill'
import { SUPPORTER, time, useToday } from './ui'

/** All six packs, swiped one by one on phones and laid out together on wide screens, then photos and the log. */
export function Records({ p }: { p: Patient }) {
  const today = useToday()
  const now = Math.floor((planDay(p, today) - 1) / PACK_SIZE)
  const [at, setAt] = useState(now)
  const strip = useRef<HTMLDivElement>(null)
  const show = (i: number, behavior: ScrollBehavior) => {
    const el = strip.current!, pack = el.children[i] as HTMLElement
    el.scrollTo({ left: pack.offsetLeft - (el.clientWidth - pack.offsetWidth) / 2, behavior })
  }
  useLayoutEffect(() => show(now, 'instant'), [])
  const settle = () => {
    const el = strip.current!, mid = el.scrollLeft + el.clientWidth / 2
    setAt([...el.children].findIndex((c) => (c as HTMLElement).offsetLeft + (c as HTMLElement).offsetWidth > mid))
  }

  const recent = Object.keys(p.doses).sort().reverse().slice(0, 4)
  const log = [
    ...p.reports.map((r) => ({ at: r.at, text: `Reported: ${r.symptom}` })),
    ...p.contacts.map((c) => ({ at: c.at, text: `${SUPPORTER}: ${c.how.toLowerCase()}` })),
  ].sort((a, b) => (a.at < b.at ? 1 : -1))

  return (
    <>
      <div className="pager" role="group" aria-label="Choose a pack">
        {Array.from({ length: PACKS }, (_, i) => (
          <button key={i} aria-pressed={i === at} aria-label={`Pack ${i + 1}, from ${shortDate(addDays(p.start, i * PACK_SIZE))}`} onClick={() => show(i, 'smooth')}>
            <Mini patient={p} index={i} today={today} />
          </button>
        ))}
      </div>
      <div className="packs" ref={strip} onScroll={settle}>
        {Array.from({ length: PACKS }, (_, i) => <Pack key={i} patient={p} index={i} today={today} />)}
      </div>
      <div className="split">
        <section>
          <h2>Reports and contacts</h2>
          <ul className="log" aria-live="polite">
            {log.length === 0 && <li>No reports or contacts yet.</li>}
            {log.map((l) => (
              <li key={l.at + l.text}><span>{shortDate(dayKey(new Date(l.at)))}, {time(l.at)}</span> {l.text}</li>
            ))}
          </ul>
        </section>
        <section>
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
        </section>
      </div>
    </>
  )
}
