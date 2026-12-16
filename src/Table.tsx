import { useEffect, useRef, useSyncExternalStore } from 'react'
import type { Scene } from './scene'
import { usePatients } from './store'
import { useToday } from './ui'

const load = () => import('./scene')

/** Whether to try 3D at all. `?simple` in the address asks for the plain design. */
export const canDraw = () => {
  if (new URLSearchParams(location.search).has('simple')) return false
  try {
    const gl = document.createElement('canvas').getContext('webgl2', { failIfMajorPerformanceCaveat: true })
    gl?.getExtension('WEBGL_lose_context')?.loseContext()
    return !!gl
  } catch {
    return false
  }
}

const upright = matchMedia('(orientation: portrait)')
const useUpright = () =>
  useSyncExternalStore(
    (l) => {
      upright.addEventListener('change', l)
      return () => upright.removeEventListener('change', l)
    },
    () => upright.matches,
  )

type Props = { dent: boolean; onPress: () => void; onFail: () => void }

/** The table every pack lies on. Decorative for assistive tech: the page carries the same facts as text. */
export function Table(props: Props) {
  const tall = useUpright()
  return <Canvas key={String(tall)} tall={tall} {...props} />
}

function Canvas({ tall, dent, onPress, onFail }: Props & { tall: boolean }) {
  const el = useRef<HTMLCanvasElement>(null)
  const scene = useRef<Scene>(null)
  const patients = usePatients()
  const today = useToday()
  const now = useRef({ patients, today, dent, onPress, onFail })
  now.current = { patients, today, dent, onPress, onFail }

  useEffect(() => {
    let live = true
    load()
      .then(async ({ createScene, fonts }) => {
        await fonts()
        if (!live) return
        scene.current = createScene(el.current!, tall, { press: () => now.current.onPress(), fail: () => now.current.onFail() })
        scene.current.data(now.current.patients, now.current.today)
        scene.current.dent(now.current.dent)
      })
      .catch(() => live && now.current.onFail())
    return () => {
      live = false
      scene.current?.dispose()
      scene.current = null
    }
  }, [tall])
  useEffect(() => scene.current?.data(patients, today), [patients, today])
  useEffect(() => scene.current?.dent(dent), [dent])

  return <canvas ref={el} className="table" aria-hidden="true" />
}
