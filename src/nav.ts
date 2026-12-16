import { useSyncExternalStore } from 'react'
import { flushSync } from 'react-dom'

// Every screen and sheet is an entry in the browser history, so the back button and the back
// gesture step through the app. The address never changes, which keeps `?simple` in place.

export type Role = 'patient' | 'supporter'
export type Tab = 'today' | 'history' | 'feel' | 'patients' | 'more'
export type Sheet = 'dose' | 'feel' | 'remind' | 'contact' | 'about' | 'reset'
type Screen = { role: Role; tab: Tab; who?: string } // who = the patient a supporter has open
export type Nav = Screen & { sheet?: Sheet; symptom?: string; saved?: boolean; id: number }

type State = { nav: Nav; toast: { id: number; text: string } | null }
const listeners = new Set<() => void>()
const set = (next: Partial<State>) => {
  state = { ...state, ...next }
  listeners.forEach((l) => l())
}

// A reload keeps the screen but not a half-finished sheet.
let state: State = {
  nav: { role: 'patient', tab: 'today', id: 0, ...history.state, sheet: undefined },
  toast: null,
}
history.scrollRestoration = 'manual'
history.replaceState(state.nav, '')

let leaving = false
addEventListener('popstate', (e) => {
  leaving = false
  const from = state.nav, to: Nav & { y?: number } = e.state ?? from
  flushSync(() => set({ nav: to }))
  if (from.role !== to.role || from.tab !== to.tab || from.who !== to.who) scrollTo(0, to.y ?? 0)
})

const push = (nav: Nav) => {
  history.replaceState({ ...state.nav, y: scrollY }, '')
  history.pushState(nav, '')
  set({ nav })
}

export const go = (to: Partial<Screen>) => {
  const { role, tab } = state.nav
  const next = { role, tab, who: undefined, ...to }
  if (next.role === role && next.tab === tab && next.who === state.nav.who) return scrollTo(0, 0)
  push({ ...next, id: Date.now() })
  set({ toast: null })
  scrollTo(0, 0)
}
export const open = (sheet: Sheet, extra: Pick<Nav, 'symptom' | 'saved'> = {}) => {
  const { role, tab, who } = state.nav
  push({ role, tab, who, sheet, ...extra, id: Date.now() })
}
export const back = () => {
  if (leaving) return
  leaving = true
  history.back()
}
export const close = () => {
  if (state.nav.sheet) back()
}

let timer = 0
/** A short message above the tabs. */
export const say = (text: string) => {
  clearTimeout(timer)
  set({ toast: { id: Date.now(), text } })
  timer = window.setTimeout(() => set({ toast: null }), 4000)
}

const subscribe = (l: () => void) => {
  listeners.add(l)
  return () => listeners.delete(l)
}
export const useNav = () => useSyncExternalStore(subscribe, () => state.nav)
export const useToast = () => useSyncExternalStore(subscribe, () => state.toast)

// Chromium offers installation through an event; other browsers never send it.
type Offer = Event & { prompt: () => Promise<unknown> }
let offer: Offer | null = null
addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault()
  offer = e as Offer
  listeners.forEach((l) => l())
})
addEventListener('appinstalled', () => {
  offer = null
  listeners.forEach((l) => l())
})
export const useInstall = () => useSyncExternalStore(subscribe, () => offer)
/** The offer works once. */
export const install = () => {
  offer?.prompt()
  offer = null
  listeners.forEach((l) => l())
}
