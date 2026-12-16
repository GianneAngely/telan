import { useContext, useEffect, useRef, useState } from 'react'
import { PACK_SIZE, PACKS, PLAN_DAYS, planDay, reminderFile, tally } from './plan'
import { Journey, Pack, SamplePhoto } from './Pill'
import { SYMPTOMS } from './symptoms'
import { ME, update, usePatients } from './store'
import { Deep, SUPPORTER, time, useToday } from './ui'

/** Redrawing on a canvas shrinks the photo and drops its metadata, including any GPS position. */
const shrink = async (file: File) => {
  const image = await createImageBitmap(file)
  const scale = Math.min(1, 320 / Math.max(image.width, image.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(image.width * scale)
  canvas.height = Math.round(image.height * scale)
  canvas.getContext('2d')!.drawImage(image, 0, 0, canvas.width, canvas.height)
  return canvas.toDataURL('image/jpeg', 0.7)
}

const greeting = () => {
  const h = new Date().getHours()
  return h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening'
}

type Sheet = 'feel' | 'remind' | null

export function PatientView({ dosing, setDosing }: { dosing: boolean; setDosing: (on: boolean) => void }) {
  const me = usePatients().find((p) => p.id === ME)!
  const today = useToday()
  const deep = useContext(Deep)
  const [sheet, setSheet] = useState<Sheet>(null)

  const close = () => {
    setDosing(false)
    setSheet(null)
  }

  const day = planDay(me, today)
  const dose = me.doses[today]
  const { missed } = tally(me, today)
  const pack = Math.floor((day - 1) / PACK_SIZE)
  const left = PLAN_DAYS - day + (dose ? 0 : 1)

  // The button that was used is gone afterwards, so keyboard focus moves to the one in its place.
  const act = useRef<HTMLDivElement>(null)
  const refocus = () => requestAnimationFrame(() => act.current?.querySelector('button')?.focus({ preventScroll: true }))

  const confirm = (photo: string | null) =>
    update(me.id, (p) => ({
      ...p,
      nudgedAt: null,
      doses: { ...p.doses, [today]: { at: new Date().toISOString(), photo } },
    }))
  const undo = () => {
    update(me.id, (p) => {
      const { [today]: _, ...doses } = p.doses
      return { ...p, doses }
    })
    refocus()
  }

  return (
    <section className="patient" aria-label="Patient view">
      <div className="top">
        <p className="hello">{greeting()}, {me.name}</p>
        <h1>
          <span>Day</span> {day} <small>of {PLAN_DAYS}</small>
        </h1>
      </div>

      {me.nudgedAt && !dose && (
        <p className="nudge" role="status">
          {SUPPORTER} is thinking of you. Have you taken today’s dose?
        </p>
      )}

      <Pack patient={me} index={pack} today={today} printed />
      {/* Holding today's pill does what the button below does, so assistive tech only meets the button. */}
      {deep && !dose && <button className="press" data-press hidden tabIndex={-1} aria-hidden="true" onContextMenu={(e) => e.preventDefault()} />}

      <div className="act" aria-live="polite" ref={act}>
        {dose ? (
          <div className="done">
            <div>
              <strong>Confirmed at {time(dose.at)}</strong>
              <span>{left === 0 ? 'That was the last one.' : `${left} to go. See you tomorrow.`}</span>
            </div>
            <button className="link" onClick={undo}>Undo</button>
          </div>
        ) : (
          <button className="primary" onClick={() => setDosing(true)}>Take today’s dose</button>
        )}
      </div>

      <Journey patient={me} today={today} label={`Pack ${pack + 1} of ${PACKS}. ${missed} past doses not confirmed.`} />

      <div className="pair">
        <button onClick={() => setSheet('feel')}>Report how I feel</button>
        <button onClick={() => setSheet('remind')}>Daily reminder</button>
      </div>

      <Dialog open={dosing || sheet !== null} onClose={close}>
        {dosing && <DoseSheet onConfirm={confirm} onClose={() => { close(); refocus() }} />}
        {sheet === 'feel' && (
          <FeelSheet
            onReport={(symptom) =>
              update(me.id, (p) => ({ ...p, reports: [...p.reports, { at: new Date().toISOString(), symptom }] }))
            }
          />
        )}
        {sheet === 'remind' && <RemindSheet onSave={(t) => reminderFile(me, new Date(), t)} />}
      </Dialog>
    </section>
  )
}

function Dialog({ open, onClose, children }: { open: boolean; onClose: () => void; children: React.ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    if (open) ref.current?.showModal()
    else ref.current?.close()
  }, [open])
  return (
    <dialog ref={ref} className="sheet" onClose={onClose} onClick={(e) => e.target === ref.current && onClose()}>
      <div className="sheet-in">
        {children}
        <button className="link close" onClick={onClose}>Close</button>
      </div>
    </dialog>
  )
}

function DoseSheet({ onConfirm, onClose }: { onConfirm: (photo: string | null) => boolean; onClose: () => void }) {
  // undefined = nothing chosen yet, null = the illustrated sample
  const [photo, setPhoto] = useState<string | null>()
  const [error, setError] = useState('')

  const pick = async (file?: File) => {
    if (!file) return
    try {
      setPhoto(await shrink(file))
      setError('')
    } catch {
      setError('That file could not be opened as a photo. Try another one.')
    }
  }

  return (
    <>
      <h2>{photo === undefined ? 'Show the pills in your hand' : 'Now swallow them'}</h2>
      {photo === undefined ? (
        <>
          <p>Take the photo before you swallow. Keep your face out of it. The photo stays on this device.</p>
          <label className="primary">
            Take a photo
            <input type="file" accept="image/*" capture="environment" onChange={(e) => pick(e.target.files?.[0])} />
          </label>
          <button className="secondary" onClick={() => setPhoto(null)}>No pills here? Use a sample picture</button>
        </>
      ) : (
        <>
          <div className="preview">{photo ? <img src={photo} alt="Your photo of today’s dose" /> : <SamplePhoto />}</div>
          <button
            className="primary"
            onClick={() => (onConfirm(photo) ? onClose() : setError('This browser has no room left to save the dose.'))}
          >
            I’ve swallowed them
          </button>
          <button className="secondary" onClick={() => setPhoto(undefined)}>Retake</button>
        </>
      )}
      {error && <p role="alert" className="error">{error}</p>}
    </>
  )
}

function FeelSheet({ onReport }: { onReport: (symptom: string) => boolean }) {
  const [name, setName] = useState('')
  const [saved, setSaved] = useState(true)
  const picked = SYMPTOMS.find((s) => s.name === name)
  if (!picked)
    return (
      <>
        <h2>What are you noticing?</h2>
        <div className="choices">
          {SYMPTOMS.map((s) => (
            <button
              key={s.name}
              onClick={() => {
                setSaved(onReport(s.name))
                setName(s.name)
              }}
            >
              {s.name}
            </button>
          ))}
        </div>
        <p className="fine">Not on this list? Tell your treatment supporter or clinic directly.</p>
      </>
    )
  return (
    <>
      <h2>{picked.name}</h2>
      <p className={picked.urgent ? 'reply urgent' : 'reply'} role="status">{picked.reply}</p>
      {!saved && <p role="alert" className="error">The report could not be saved here. Tell your supporter directly.</p>}
      <p className="fine">Source: <a href={picked.source.url} target="_blank" rel="noreferrer">{picked.source.label}</a></p>
    </>
  )
}

function RemindSheet({ onSave }: { onSave: (time: string) => string }) {
  const [at, setAt] = useState('07:00')
  const download = () => {
    const url = URL.createObjectURL(new Blob([onSave(at)], { type: 'text/calendar' }))
    const a = document.createElement('a')
    a.href = url
    a.download = 'daily-reminder.ics'
    a.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }
  return (
    <>
      <h2>Remind me every day</h2>
      <p>Adds an alarm to your phone’s own calendar, until the last dose. It works offline and only says “Daily reminder”, so nobody reading your screen learns why.</p>
      <label className="time">
        Time
        <input type="time" required value={at} onChange={(e) => e.target.value && setAt(e.target.value)} />
      </label>
      <button className="primary" onClick={download}>Add to calendar</button>
    </>
  )
}
