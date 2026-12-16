import { go, install, open, useInstall, useNav } from './nav'
import { Icon, Row } from './Icon'
import { PACK_SIZE, planDay, type Patient } from './plan'
import { SUPPORTER, useToday } from './ui'
import { usePatients, ME } from './store'

// Safari on iPhone and iPad has no install event, only its Share menu.
const shareMenu = (navigator as { standalone?: boolean }).standalone === false

export function More() {
  const patient = useNav().role === 'patient'
  const patients = usePatients()
  const today = useToday()
  const name = patients.find((p) => p.id === ME)!.name
  const slot = (p: Patient) => <span key={p.id} className="slot" data-pack={`${p.id}:${Math.floor((planDay(p, today) - 1) / PACK_SIZE)}`} data-mode="lie" />
  const offer = useInstall()
  return (
    <div className="plainly beside">
      <div>
        <ul className="list">
          {patient && <Row icon="bell" title="Daily reminder" note="An alarm in your phone’s own calendar" onClick={() => open('remind')} />}
          {patient
            ? <Row icon="swap" title={`Switch to ${SUPPORTER}`} note="Treatment supporter" onClick={() => go({ role: 'supporter', tab: 'today' })} />
            : <Row icon="swap" title={`Switch to ${name}`} note="Patient" onClick={() => go({ role: 'patient', tab: 'today' })} />}
          {offer && <Row icon="install" title="Install Telan" note="Opens from your home screen, also offline" onClick={install} />}
          {shareMenu && (
            <li className="line"><Icon name="install" /><span><strong>Install Telan</strong><span>Open the Share menu, then Add to Home Screen</span></span></li>
          )}
        </ul>
        <ul className="list">
          <Row icon="info" title="About Telan" note="What it is, what it is not, and the sources" onClick={() => open('about')} />
          <Row icon="reset" title="Reset sample data" note="Back to the eight invented patients" onClick={() => open('reset')} />
        </ul>
      </div>
      {patient ? slot(patients.find((p) => p.id === ME)!) : <span className="desk">{patients.map(slot)}</span>}
    </div>
  )
}
