import { createContext, useEffect, useState } from 'react'
import { dayKey } from './plan'

export const SUPPORTER = 'Wayan'

export const time = (iso: string) =>
  new Date(iso).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })

/** Today's key, refreshed so a page left open rolls over at midnight. */
export const useToday = () => {
  const [today, setToday] = useState(() => dayKey(new Date()))
  useEffect(() => {
    const t = setInterval(() => setToday(dayKey(new Date())), 30_000)
    return () => clearInterval(t)
  }, [])
  return today
}

/** True while the packs are drawn as 3D objects. False gives the plain design with both sides at once. */
export const Deep = createContext(false)
