import { useEffect, useRef, useState } from 'react'
import { Feel, History, Today } from './PatientView'
import { Board, Detail, People, useRows } from './SupporterView'
import { More } from './More'
import { Sheets } from './Sheets'
import { FoilDefs } from './Pill'
import { canDraw, Table } from './Table'
import { Icon, type IconName } from './Icon'
import { back, go, open, useNav, useToast, type Role, type Tab } from './nav'
import { usePatients } from './store'
import { Deep } from './ui'

const TABS: Record<Role, { tab: Tab; label: string; icon: IconName }[]> = {
  patient: [
    { tab: 'today', label: 'Today', icon: 'today' },
    { tab: 'history', label: 'History', icon: 'history' },
    { tab: 'feel', label: 'How I feel', icon: 'feel' },
    { tab: 'more', label: 'More', icon: 'more' },
  ],
  supporter: [
    { tab: 'today', label: 'Today', icon: 'today' },
    { tab: 'patients', label: 'Patients', icon: 'patients' },
    { tab: 'more', label: 'More', icon: 'more' },
  ],
}

export default function App() {
  const [deep, setDeep] = useState(canDraw)
  const { role, tab, who, sheet } = useNav()
  const toast = useToast()
  const patient = usePatients().find((p) => p.id === who)
  const need = useRows().filter((r) => r.need).length
  const title = patient?.name ?? TABS[role].find((t) => t.tab === tab)!.label

  // Opening a patient moves focus to the new title. Going back returns it to the row that was used.
  const heading = useRef<HTMLHeadingElement>(null)
  const before = useRef<string>(undefined)
  useEffect(() => {
    document.title = `${title} - Telan`
    if (who) heading.current?.focus({ preventScroll: true })
    else if (before.current) document.querySelector<HTMLElement>(`[data-id="${before.current}"]`)?.focus({ preventScroll: true })
    before.current = who
  }, [title, who])

  return (
    <Deep value={deep}>
      <div className={deep ? 'app deep' : 'app'} data-role={role} data-tab={who ? 'detail' : tab}>
        {deep && <Table dent={sheet === 'dose'} onPress={() => open('dose')} onFail={() => setDeep(false)} />}
        <FoilDefs />
        <div className="rail">
          <strong className="brand">Telan</strong>
          <Roles role={role} />
          <nav className="tabs" aria-label={role === 'patient' ? 'Patient' : 'Supporter'}>
            {TABS[role].map((t) => (
              <button key={t.tab} aria-current={t.tab === tab ? 'page' : undefined} onClick={() => go({ tab: t.tab })}>
                <span className="mark">
                  <Icon name={t.icon} />
                  {role === 'supporter' && t.tab === 'today' && need > 0 && <b aria-hidden="true">{need}</b>}
                </span>
                {t.label}
              </button>
            ))}
          </nav>
          <p className="sample">Sample data, no real patients</p>
        </div>
        <header className="bar">
          {who && <button className="round" aria-label="Back" onClick={back}><Icon name="back" /></button>}
          <div>
            <h1 ref={heading} tabIndex={-1}>{title}</h1>
            <p className="sample">Sample data</p>
          </div>
          {!who && <Roles role={role} />}
        </header>
        <main key={`${role} ${tab} ${who ?? ''}`}>
          {patient ? <Detail p={patient} />
            : tab === 'history' ? <History />
            : tab === 'feel' ? <Feel />
            : tab === 'patients' ? <People />
            : tab === 'more' ? <More />
            : role === 'patient' ? <Today /> : <Board />}
        </main>
        <Sheets />
        <div className="toast" role="status">{toast && <p key={toast.id}>{toast.text}</p>}</div>
      </div>
    </Deep>
  )
}

/** The demo runs both people on one device, so changing sides stays one tap away. */
function Roles({ role }: { role: Role }) {
  return (
    <div className="roles" role="group" aria-label="Viewing as">
      <button aria-pressed={role === 'patient'} onClick={() => role !== 'patient' && go({ role: 'patient', tab: 'today' })}>Patient</button>
      <button aria-pressed={role === 'supporter'} onClick={() => role !== 'supporter' && go({ role: 'supporter', tab: 'today' })}>Supporter</button>
    </div>
  )
}
