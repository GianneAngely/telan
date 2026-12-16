import { useRef, useState } from 'react'
import { PatientView } from './PatientView'
import { SupporterView } from './SupporterView'
import { FoilDefs } from './Pill'
import { canDraw, Table } from './Table'
import { reset } from './store'
import { LEAFLET, NHS } from './symptoms'
import { Deep } from './ui'

const SOURCES = [
  { label: 'WHO fact sheet, Tuberculosis (12 November 2026)', url: 'https://www.who.int/news-room/fact-sheets/detail/tuberculosis' },
  { label: 'WHO, Global tuberculosis report 2026', url: 'https://www.who.int/teams/global-programme-on-tuberculosis-and-lung-health/tb-reports/global-tuberculosis-report-2026' },
  { label: 'WHO operational handbook, drug-susceptible TB treatment', url: 'https://iris.who.int/server/api/core/bitstreams/6726d650-9a19-46b4-8dbb-3ea8108f60fe/content' },
  LEAFLET,
  NHS,
]

export default function App() {
  const [deep, setDeep] = useState(canDraw)
  const [dosing, setDosing] = useState(false)
  // The 3D table shows one side at a time. The plain design shows both on wide screens, one on phones.
  const [side, setSide] = useState<'patient' | 'supporter'>('patient')
  const [round, setRound] = useState(0)
  const about = useRef<HTMLDialogElement>(null)

  return (
    <Deep value={deep}>
    <div className={deep ? 'app deep' : 'app'} data-side={side}>
      {deep && <Table dent={dosing} onPress={() => setDosing(true)} onFail={() => setDeep(false)} />}
      <FoilDefs />
      <header>
        <strong className="brand">Telan</strong>
        <span className="sample">Sample data<span>, no real patients</span></span>
        <button className="link" onClick={() => about.current?.showModal()}>About</button>
        <button className="link" onClick={() => { reset(); setRound(round + 1) }}>Reset</button>
      </header>
      <main key={round}>
        <PatientView dosing={dosing} setDosing={setDosing} />
        <SupporterView />
      </main>
      <nav className="sides" aria-label="Choose a side">
        <button aria-pressed={side === 'patient'} onClick={() => setSide('patient')}>
          <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2.5" /><path d="M7.5 9.5h.01M12 9.5h.01M16.5 9.5h.01M7.5 14.5h.01M12 14.5h.01M16.5 14.5h.01" strokeWidth="2.8" /></svg>
          Patient
        </button>
        <button aria-pressed={side === 'supporter'} onClick={() => setSide('supporter')}>
          <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="9" cy="8.5" r="3.5" /><path d="M2.5 19.5c.5-4 3-6 6.5-6s6 2 6.5 6M15.5 5.300a3.5 3.5 0 0 1 0 6.400M18 14.200c2 .8 3.200 2.600 3.5 5.300" /></svg>
          Supporter
        </button>
      </nav>

      <dialog ref={about} className="about" onClick={(e) => e.target === about.current && about.current?.close()}>
        <div className="sheet-in">
          <h2>Six months, one pill pack at a time</h2>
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
          <ul>
            {SOURCES.map((s) => <li key={s.url}><a href={s.url} target="_blank" rel="noreferrer">{s.label}</a></li>)}
          </ul>
          <button className="link close" onClick={() => about.current?.close()}>Close</button>
        </div>
      </dialog>
    </div>
    </Deep>
  )
}
