import { useEffect, useRef, useState, type ReactNode } from 'react'
import { reminderFile, type Contact } from './plan'
import { SamplePhoto } from './Pill'
import { LEAFLET, NHS, SYMPTOMS } from './symptoms'
import { ME, reset, update, usePatients } from './store'
import { close, say, useNav, type Nav } from './nav'
import { Icon, Row } from './Icon'
import { useToday } from './ui'

const SOURCES = [
  { label: 'WHO fact sheet, Tuberculosis (12 November 2026)', url: 'https://www.who.int/news-room/fact-sheets/detail/tuberculosis' },
  { label: 'WHO, Global tuberculosis report 2026', url: 'https://www.who.int/teams/global-programme-on-tuberculosis-and-lung-health/tb-reports/global-tuberculosis-report-2026' },
  { label: 'WHO operational handbook, drug-susceptible TB treatment', url: 'https://iris.who.int/server/api/core/bitstreams/6726d650-9a19-46b4-8dbb-3ea8108f60fe/content' },
  LEAFLET,
  NHS,
]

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

/** The one dialog of the app: a bottom sheet on phones, a window in the middle on wide screens. */
export function Sheets() {
  const nav = useNav()
  const ref = useRef<HTMLDialogElement>(null)
  // The last sheet stays in place while it slides away.
  const last = useRef<Nav>(nav)
  if (nav.sheet) last.current = nav
  const shown = last.current

  useEffect(() => {
    const el = ref.current!
    if (nav.sheet) {
      if (!el.open) el.showModal()
      el.scrollTop = 0
      el.querySelector('h2')?.focus()
    } else if (el.open) {
      el.close()
      // The button that opened the dose sheet may be gone, so focus moves to the one in its place.
      if (document.activeElement === document.body || el.contains(document.activeElement)) document.querySelector<HTMLElement>('.act button')?.focus({ preventScroll: true })
    }
  }, [nav.sheet, nav.id])

  return (
    <dialog
      ref={ref}
      className={`sheet of-${shown.sheet}`}
      aria-labelledby="sheet-title"
      onCancel={(e) => { e.preventDefault(); close() }}
      onClose={close}
      onClick={(e) => e.target === ref.current && close()}
    >
      <div className="sheet-in" key={shown.id}>
        {shown.sheet === 'dose' && <Dose />}
        {shown.sheet === 'feel' && <Reply name={shown.symptom!} saved={shown.saved!} />}
        {shown.sheet === 'remind' && <Remind />}
        {shown.sheet === 'contact' && <Log id={shown.who!} />}
        {shown.sheet === 'about' && <About />}
        {shown.sheet === 'reset' && <Reset />}
        <button className="round close" aria-label="Close" onClick={close}><Icon name="close" /></button>
      </div>
    </dialog>
  )
}

/** Takes focus when it appears, so a new step is read out from its title. */
function Title({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLHeadingElement>(null)
  useEffect(() => ref.current?.focus(), [])
  return <h2 id="sheet-title" ref={ref} tabIndex={-1}>{children}</h2>
}

function Dose() {
  const today = useToday()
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
  const confirm = () => {
    const saved = update(ME, (p) => ({ ...p, nudgedAt: null, doses: { ...p.doses, [today]: { at: new Date().toISOString(), photo: photo! } } }))
    if (saved) close()
    else setError('This browser has no room left to save the dose.')
  }

  return (
    <>
      <Title key={String(photo === undefined)}>{photo === undefined ? 'Show the pills in your hand' : 'Now swallow them'}</Title>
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
          <button className="primary" onClick={confirm}>I’ve swallowed them</button>
          <button className="secondary" onClick={() => setPhoto(undefined)}>Retake</button>
        </>
      )}
      {error && <p role="alert" className="error">{error}</p>}
    </>
  )
}

function Reply({ name, saved }: { name: string; saved: boolean }) {
  const s = SYMPTOMS.find((x) => x.name === name)!
  return (
    <>
      <Title>{s.name}</Title>
      <p className={s.urgent ? 'reply urgent' : 'reply'} role="status">{s.reply}</p>
      {!saved && <p role="alert" className="error">The report could not be saved here. Tell your supporter directly.</p>}
      <p className="fine">Source: <a href={s.source.url} target="_blank" rel="noreferrer">{s.source.label}</a></p>
      <button className="secondary" onClick={close}>Done</button>
    </>
  )
}

function Remind() {
  const me = usePatients().find((p) => p.id === ME)!
  const [at, setAt] = useState('07:00')
  const download = () => {
    const url = URL.createObjectURL(new Blob([reminderFile(me, new Date(), at)], { type: 'text/calendar' }))
    const a = document.createElement('a')
    a.href = url
    a.download = 'daily-reminder.ics'
    a.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
    close()
    say('Calendar file ready. Open it to add the reminder.')
  }
  return (
    <>
      <Title>Remind me every day</Title>
      <p>Adds an alarm to your phone’s own calendar, until the last dose. It works offline and only says “Daily reminder”, so nobody reading your screen learns why.</p>
      <label className="time">
        Time
        <input type="time" required value={at} onChange={(e) => e.target.value && setAt(e.target.value)} />
      </label>
      <button className="primary" onClick={download}>Add to calendar</button>
    </>
  )
}

function Log({ id }: { id: string }) {
  const name = usePatients().find((p) => p.id === id)!.name
  const log = (how: Contact['how']) => {
    const saved = update(id, (p) => ({ ...p, contacts: [...p.contacts, { at: new Date().toISOString(), how }] }))
    close()
    say(saved ? `Contact with ${name} logged` : 'This browser has no room left to save the contact.')
  }
  return (
    <>
      <Title>How did you reach {name}?</Title>
      <ul className="list">
        <Row icon="phone" title="I called" onClick={() => log('Called')} />
        <Row icon="home" title="I visited" onClick={() => log('Visited')} />
        <Row icon="clinic" title="We went to the clinic" onClick={() => log('Went to clinic')} />
      </ul>
    </>
  )
}

function Reset() {
  return (
    <>
      <Title>Reset the sample data?</Title>
      <p>Doses, photos, reports and contacts added on this device are removed. The eight invented patients start again.</p>
      <button className="primary" onClick={() => { reset(); close(); say('Sample data reset') }}>Reset</button>
      <button className="secondary" onClick={close}>Keep everything</button>
    </>
  )
}

function About() {
  return (
    <>
      <Title>Six months, one pill pack at a time</Title>
      <p>
        About 10.6 million people fell ill with tuberculosis in 2025 and 1.13 million died. One in ten of those who fell
        ill lives in Indonesia, second only to India. TB is curable, but the medicine has to be taken every day for
        months, and stopping early can make the bacteria resistant.
      </p>
      <p>
        WHO guidance relies on a treatment supporter who sees the patient daily, in person or by video. In Indonesia
        that person is the PMO, Pengawas Menelan Obat. Telan, the Indonesian word for “swallow”, gives the pair one shared pill pack.
      </p>
      <p>
        <strong>What this is not.</strong> Telan records and reminds. It gives no medical advice and does not diagnose or
        change treatment. The 168-day plan is a sample of the common six-month course; a real plan comes from a clinic.
      </p>
      <p>
        <strong>Your data.</strong> This prototype has no server. Photos and records stay in this browser, so both sides
        run on one device here. Every patient is invented.
      </p>
      <ul className="sources">
        {SOURCES.map((s) => <li key={s.url}><a href={s.url} target="_blank" rel="noreferrer">{s.label}</a></li>)}
      </ul>
    </>
  )
}
