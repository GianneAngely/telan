// The pill packs as real objects on one table. The page owns the layout: every [data-pack] element
// is a slot, and each frame the matching pack is fitted into that slot. Loaded on demand.
import * as T from 'three'
import { addDays, cellState, dayKey, PACK_SIZE, PACKS, planDay, type Patient } from './plan'
import { shortDate, weekday } from './Pill'

type On = {
  press: () => void // today's pill was held down until it gave way
  fail: () => void // the graphics context was lost or is far too slow
}

const DISPLAY = '"Bricolage Grotesque Variable"', BODY = '"Atkinson Hyperlegible Next Variable"'
export const fonts = () => Promise.all([`700 20px ${DISPLAY}`, `700 20px ${BODY}`, `500 20px ${BODY}`].map((f) => document.fonts.load(f)))

export function createScene(el: HTMLCanvasElement, tall: boolean, on: On) {
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches
const COLS = tall ? 4 : 7, ROWS = tall ? 7 : 4
const PX = tall ? 1.16 : 1.06, PY = tall ? 1.1 : 1.34
const LEFT = tall ? 0.95 : 0.3, HEAD = tall ? 1.75 : 1.75
const W = LEFT + COLS * PX + 0.3, H = HEAD + ROWS * PY + 0.22
const HOLE = 0.36
/** Dose index 0..27 to a spot on the pack. A week is a row on wide packs and a column on tall ones. */
const spot = (i: number) => {
  const c = tall ? Math.floor(i / 7) : i % 7, r = tall ? i % 7 : Math.floor(i / 7)
  return new T.Vector2(-W / 2 + LEFT + (c + (tall ? 0.44 : 0.5)) * PX, H / 2 - HEAD - (r + 0.4) * PY)
}
let s0 = 7
const rnd = () => ((s0 = (s0 * 16807) % 2147483647) / 2147483647)

const renderer = new T.WebGLRenderer({ canvas: el, antialias: true, failIfMajorPerformanceCaveat: true })
let ratio = Math.min(devicePixelRatio, 2)
renderer.setPixelRatio(ratio)
renderer.toneMapping = T.NeutralToneMapping
renderer.shadowMap.enabled = true
renderer.shadowMap.type = T.PCFShadowMap
const scene = new T.Scene()
scene.background = new T.Color('#1d4a44')
const cam = new T.PerspectiveCamera(26, 1, 1, 120)

/* Light: a morning window. The same window is what the foil reflects. */
{
  const room = new T.Scene()
  room.background = new T.Color('#86a39e')
  const glow = (x: number, y: number, z: number, w: number, h: number, c: string, k: number) => {
    const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(k), side: T.DoubleSide }))
    m.position.set(x, y, z); m.lookAt(0, 0, 0); room.add(m)
  }
  for (const x of [-7.2, -3.9]) for (const y of [0, 3.6]) glow(x - 2, 7 + y * .4, -6 + y, 2.9, 3.2, '#fff3dc', 6)
  glow(8, 9, 1, 2, 12, '#dff6f2', 5)
  glow(2, 12, 5, 9, 1.2, '#ffffff', 5)
  glow(0, 3, 13, 22, 5, '#14332f', 1)
  glow(-3, 9, 10, 16, 1.6, '#ffffff', 3)
  glow(11, 4, -6, 5, 5, '#0d2b28', 1)
  glow(0, -8, 0, 40, 40, '#1b4640', 1)
  scene.environment = new T.PMREMGenerator(renderer).fromScene(room, 0.02).texture
}
const sun = new T.DirectionalLight('#ffeed2', 4.2)
sun.position.set(-13, 19, -9); sun.castShadow = true
sun.shadow.mapSize.setScalar(tall ? 2048 : 4096); sun.shadow.radius = 5; sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.02
Object.assign(sun.shadow.camera, { left: -17, right: 17, top: 17, bottom: -17, near: 2, far: 60 })
scene.add(sun, new T.HemisphereLight('#cfe9e4', '#16403b', 1.1))

/* Table, and a window frame with a plant just outside the picture that throws the shadows. */
const canvas = (w: number, h: number, draw: (g: CanvasRenderingContext2D) => void) => {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d')!)
  const t = new T.CanvasTexture(c); t.anisotropy = 8; return t
}
const weave = canvas(512, 512, (g) => {
  g.fillStyle = '#888'; g.fillRect(0, 0, 512, 512)
  for (let i = 0; i < 9000; i++) { const v = 90 + rnd() * 90; g.fillStyle = `rgb(${v},${v},${v})`; rnd() > .5 ? g.fillRect(rnd() * 512, rnd() * 512, 14, 1.4) : g.fillRect(rnd() * 512, rnd() * 512, 1.4, 14) }
})
weave.wrapS = weave.wrapT = T.RepeatWrapping; weave.repeat.set(16, 16)
const table = new T.Mesh(new T.PlaneGeometry(90, 90), new T.MeshStandardMaterial({ color: '#23584f', roughness: 0.95, bumpMap: weave, bumpScale: 2, envMapIntensity: 0.35 }))
table.rotation.x = -Math.PI / 2; table.receiveShadow = true; scene.add(table)
{
  const bar = (x: number, y: number, w: number, h: number) => {
    const m = new T.Mesh(new T.BoxGeometry(w, h, 0.2), new T.MeshBasicMaterial()); m.position.set(x, y, 0); m.castShadow = true; return m
  }
  const frame = new T.Group()
  for (let i = -3; i <= 3; i++) frame.add(bar(i * 5.4, 0, 0.5, 60))
  for (let i = -3; i <= 3; i++) frame.add(bar(0, i * 6.6 + 1, 60, 0.42))
  const leaf = new T.Shape(); leaf.moveTo(0, 0); leaf.quadraticCurveTo(0.75, 1.1, 0, 3.1); leaf.quadraticCurveTo(-0.75, 1.1, 0, 0)
  for (let k = 0; k < 4; k++) for (let i = 0; i < 11; i++) {
    const m = new T.Mesh(new T.ShapeGeometry(leaf), new T.MeshBasicMaterial({ side: T.DoubleSide })); m.castShadow = true
    m.position.set([-9, 10, 4, -3][k] + i * .28, [5, 3, -9, 11][k] + i * .62, .3); m.rotation.z = (i % 2 ? -1 : 1) * (1 + rnd() * .5) + .3; m.scale.setScalar(.8 + rnd() * .5); frame.add(m)
  }
  frame.position.copy(sun.position).multiplyScalar(0.8); frame.lookAt(0, 0, 0)
  frame.traverse((o) => { if ((o as T.Mesh).isMesh) ((o as T.Mesh).material as T.MeshBasicMaterial).colorWrite = ((o as T.Mesh).material as T.MeshBasicMaterial).depthWrite = false })
  scene.add(frame)
}

/* Foil relief: diamond emboss, creases, pressed rims and perforations, shared by every pack. */
const S = tall ? 190 : 200
const relief = canvas(W * S, H * S, (g) => {
  const w = W * S, h = H * S
  g.fillStyle = '#808080'; g.fillRect(0, 0, w, h)
  for (let i = 0; i < 46; i++) {
    const x = rnd() * w, y = rnd() * h, r = 90 + rnd() * 330, up = rnd() > .5 ? 255 : 0
    const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, `rgba(${up},${up},${up},.13)`); q.addColorStop(1, `rgba(${up},${up},${up},0)`); g.fillStyle = q; g.fillRect(0, 0, w, h)
  }
  g.lineWidth = 2
  for (let x = -h; x < w; x += 11) { g.strokeStyle = 'rgba(255,255,255,.17)'; g.beginPath(); g.moveTo(x, 0); g.lineTo(x + h, h); g.stroke(); g.strokeStyle = 'rgba(0,0,0,.15)'; g.beginPath(); g.moveTo(x + h, 0); g.lineTo(x, h); g.stroke() }
  g.filter = 'blur(4px)'; g.lineWidth = 12
  for (let i = 0; i < 28; i++) { const p = spot(i); g.strokeStyle = 'rgba(255,255,255,.8)'; g.beginPath(); g.arc((p.x + W / 2) * S, (H / 2 - p.y) * S, .455 * S, 0, 7); g.stroke() }
  g.filter = 'none'
})
const SIL = '#f1f6f5'
const foil = new T.MeshPhysicalMaterial({ color: SIL, metalness: 1, roughness: 1, specularIntensity: .12, bumpMap: relief, bumpScale: .9, envMapIntensity: 1.15, side: T.DoubleSide })
// A real sheet is never quite flat. Bending only the normals lets the window slide across it in bands.
foil.onBeforeCompile = (h) => {
  h.fragmentShader = h.fragmentShader.replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
  #ifdef USE_MAP
  { vec2 q = vMapUv - .5; normal = normalize(normal + vec3(q.x * .62 + .05 * sin(q.x * 15. + q.y * 4.), q.y * .5 + .045 * sin(q.y * 17. - q.x * 5.), 0.)); }
  #endif`)
}
const flapMat = new T.MeshPhysicalMaterial({ color: '#eef4f2', metalness: 1, roughness: 0.22, envMapIntensity: 1.7, side: T.DoubleSide })
const dark = new T.MeshBasicMaterial({ color: '#08201d' })
// Black plus additive blending leaves only the reflections: clear plastic without a refraction pass.
const plastic = new T.MeshPhysicalMaterial({ color: '#000', roughness: 0.07, envMapIntensity: 1.5, blending: T.AdditiveBlending, transparent: true, depthWrite: false, side: T.DoubleSide })
const crushedMat = plastic.clone(); crushedMat.envMapIntensity = .55
const pillMat = new T.MeshPhysicalMaterial({ color: '#9f2c16', roughness: 0.42, clearcoat: 0.5, clearcoatRoughness: 0.3, envMapIntensity: 0.75 })
const scoreMat = new T.MeshStandardMaterial({ color: '#7d2410', roughness: 0.8 })

const lathe = (pts: number[][], n = 40) => { const g = new T.LatheGeometry(pts.map(([x, y]) => new T.Vector2(x, y)), n); g.rotateX(Math.PI / 2); return g }
const pillGeo = lathe([[0, 0], [.22, 0], [.275, .03], [.3, .075], [.3, .135], [.275, .18], [.2, .212], [.1, .226], [0, .23]])
const scoreGeo = new T.BoxGeometry(.46, .032, .02).translate(0, 0, .222)
const domeGeo = lathe([[.46, .0], [.425, .02], [.4, .1], [.375, .22], [.33, .3], [.25, .345], [.12, .36], [0, .362]], 48)
const crushed = domeGeo.clone()
{
  const p = crushed.attributes.position
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.atan2(y, x), r = Math.hypot(x, y)
    p.setZ(i, z * (.3 + .22 * Math.sin(a * 3 + 1) + .16 * Math.sin(a * 7 + r * 12)) + .02)
  }
  crushed.computeVertexNormals()
}
const deepGeo = new T.CircleGeometry(.41, 30).translate(0, 0, -.3), ringGeo = new T.TorusGeometry(.515, .03, 12, 70).translate(0, 0, .03)
const ringMat = new T.MeshStandardMaterial({ color: '#ffb52e', emissive: '#ffb52e', emissiveIntensity: .7, roughness: .4 })
const SPIN = 1.9 // turns each crushed blister so no two look stamped
const N = 9
/** Torn foil round one hole. open 0 = still shut, 1 = folded down into the cavity. */
const tornFoil = (seed: number, open: number) => {
  const v: number[] = []
  for (let i = 0; i < N; i++) {
    const jag = .45 + .5 * Math.abs(Math.sin(seed * 3.1 + i * 2.3)), bend = open * (.42 + .5 * Math.abs(Math.sin(seed + i * 1.7)))
    const at = (a: number, len: number): number[] => { const r = HOLE + .012 - len * Math.cos(bend); return [Math.cos(a) * r, Math.sin(a) * r, .004 - len * Math.sin(bend)] }
    const a0 = (i / N) * 6.2832 + seed, a1 = a0 + 6.2832 / N, len = T.MathUtils.lerp(HOLE, HOLE * jag, Math.min(1, open * 2)), mid = a0 + (a1 - a0) * (.5 + .3 * Math.sin(seed * 5 + i))
    v.push(...at(a0, 0), ...at(a1, 0), ...at(mid, len))
  }
  return v
}
const triangles = (v: number[]) => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(v, 3)); g.computeVertexNormals(); return g }
const rounded = (w: number, h: number, r: number) => {
  // Bitten corners along each tear line, the way a real strip is notched.
  const s = new T.Shape(), x = w / 2, y = h / 2, n = .09
  s.moveTo(-x + r, -y)
  if (tall) for (let c = 1; c < COLS; c++) { const q = -W / 2 + LEFT + c * PX; s.lineTo(q - n, -y); s.absarc(q, -y, n, Math.PI, 0, true) }
  s.lineTo(x - r, -y); s.quadraticCurveTo(x, -y, x, -y + r)
  if (!tall) for (let k = ROWS - 1; k > 0; k--) { const q = H / 2 - HEAD - k * PY + .02; s.lineTo(x, q - n); s.absarc(x, q, n, -Math.PI / 2, Math.PI / 2, true) }
  s.lineTo(x, y - r); s.quadraticCurveTo(x, y, x - r, y); s.lineTo(-x + r, y); s.quadraticCurveTo(-x, y, -x, y - r)
  if (!tall) for (let k = 1; k < ROWS; k++) { const q = H / 2 - HEAD - k * PY + .02; s.lineTo(-x, q + n); s.absarc(-x, q, n, Math.PI / 2, -Math.PI / 2, true) }
  s.lineTo(-x, -y + r); s.quadraticCurveTo(-x, -y, -x + r, -y)
  return s
}

/** Everything printed on the foil: the paper band with a name, weekdays, day numbers, tear lines. */
const print = (p: Patient, pack: number, states: string[], scale: number) => {
  const w = W * scale, h = H * scale
  const ink = (metal: boolean) => canvas(w, h, (g) => {
    g.scale(scale, scale)
    g.fillStyle = metal ? '#0033ff' : SIL; g.fillRect(0, 0, W, H) // metalness reads blue, roughness reads green
    const on = metal ? '#0f0' : '#f7f4ea', ic = metal ? '#0f0' : '#12332f'
    g.fillStyle = on; g.fillRect(0, 0, W, 1.06)
    g.fillStyle = ic; g.textBaseline = 'alphabetic'
    g.font = '700 .74px ' + DISPLAY; g.fillText(p.name, .34, .79)
    g.textAlign = 'right'; g.font = '700 .33px ' + DISPLAY; g.fillText(`Pack ${pack + 1} of ${PACKS}`, W - .34, .5)
    g.font = '500 .27px ' + BODY; g.fillText(`${shortDate(addDays(p.start, pack * 28))} to ${shortDate(addDays(p.start, pack * 28 + 27))}`, W - .34, .85)
    g.textAlign = 'center'; g.font = '700 .3px ' + BODY
    for (let i = 0; i < 7; i++) { const q = spot(i), d = weekday(addDays(p.start, i)); tall ? g.fillText(d, .52, H / 2 - q.y + .1) : g.fillText(d, q.x + W / 2, 1.5) }
    for (let i = 0; i < 28; i++) {
      const q = spot(i), x = q.x + W / 2, y = H / 2 - q.y, day = pack * 28 + i + 1
      g.font = '700 .25px ' + BODY
      if (tall) { g.textAlign = 'left'; g.fillText(String(day), x + .31, y + .5) } else g.fillText(String(day), x, y + .69)
      g.textAlign = 'center'
      if (states[i] === 'missed') { g.strokeStyle = metal ? '#0f0' : '#b23a1e'; g.lineWidth = .055; g.setLineDash([.13, .1]); g.beginPath(); g.arc(x, y, .51, 0, 7); g.stroke() }
    }
    g.strokeStyle = metal ? '#004' : '#4b6b66'; g.lineWidth = .03; g.setLineDash([.1, .08])
    for (let k = 1; k < (tall ? COLS : ROWS); k++) { g.beginPath(); if (tall) { const x = LEFT + k * PX; g.moveTo(x, 1.1); g.lineTo(x, H) } else { const y = HEAD + k * PY - .02; g.moveTo(0, y); g.lineTo(W, y) } g.stroke() }
  })
  const map = ink(false); map.colorSpace = T.SRGBColorSpace
  const metalnessMap = ink(true)
  return { map, metalnessMap, scale }
}

type Pose = { p: T.Vector3; q: T.Quaternion; s: number }
type Pack = {
  key: string; patient: Patient; index: number; st: string[]; sig: string
  g: T.Group; live: T.Group; tex: ReturnType<typeof print>
  now: Pose; from: Pose; at: number; place: string; x: number; y: number
}
const pose = (): Pose => ({ p: new T.Vector3(), q: new T.Quaternion(), s: 1 })
const copy = (a: Pose, b: Pose) => { a.p.copy(b.p); a.q.copy(b.q); a.s = b.s }

const states = (p: Patient, index: number, today: string) =>
  Array.from({ length: PACK_SIZE }, (_, i) => cellState(p, index * PACK_SIZE + i + 1, today) as string)

/** Frees what belongs to one pack. Shared shapes and materials stay. */
const shared = new Set<unknown>([pillGeo, scoreGeo, domeGeo, crushed, deepGeo, ringGeo, flapMat, dark, plastic, crushedMat, pillMat, scoreMat, ringMat])
const empty = (g: T.Group) => {
  g.traverse((o) => {
    const m = o as T.Mesh
    if (!m.isMesh) return
    if (!shared.has(m.geometry)) m.geometry.dispose()
    if (!shared.has(m.material)) (m.material as T.Material).dispose()
    if ((m as T.InstancedMesh).isInstancedMesh) (m as T.InstancedMesh).dispose()
  })
  g.clear()
}

const fill = (k: Pack) => {
  const { g, index, tex, st } = k
  empty(g)
  const sheet = rounded(W, H, .28)
  st.forEach((s, i) => { if (s === 'future' || s === 'missed') return; const h = new T.Path(), q = spot(i); h.absarc(q.x, q.y, HOLE, 0, 6.2832, true); sheet.holes.push(h) })
  const geo = new T.ShapeGeometry(sheet, 24), uv = geo.attributes.uv
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / W + .5, uv.getY(i) / H + .5)
  const m = foil.clone(); m.onBeforeCompile = foil.onBeforeCompile; m.map = tex.map; m.metalnessMap = m.roughnessMap = tex.metalnessMap
  const base = new T.Mesh(geo, m); base.castShadow = base.receiveShadow = true; g.add(base)
  const full = st.map((s, i) => (s === 'taken' || s === 'today' ? -1 : i)).filter((i) => i >= 0)
  const torn = st.map((s, i) => (s === 'taken' ? i : -1)).filter((i) => i >= 0)
  const put = (geo: T.BufferGeometry, mat: T.Material, list: number[], spin = 0) => {
    const im = new T.InstancedMesh(geo, mat, list.length), o = new T.Object3D()
    list.forEach((i, n) => { const q = spot(i); o.position.set(q.x, q.y, 0); o.rotation.z = spin * i; o.updateMatrix(); im.setMatrixAt(n, o.matrix) })
    g.add(im); return im
  }
  put(pillGeo, pillMat, full).castShadow = true; put(scoreGeo, scoreMat, full); put(domeGeo, plastic, full)
  put(crushed, crushedMat, torn, SPIN)
  put(deepGeo, dark, torn)
  // One mesh for all the torn foil, so a nearly finished pack costs no more to draw than a new one.
  const v: number[] = []
  torn.forEach((i) => { const q = spot(i), a = tornFoil(i + index * 5 + 1, 1); for (let n = 0; n < a.length; n += 3) v.push(a[n] + q.x, a[n + 1] + q.y, a[n + 2]) })
  g.add(new T.Mesh(triangles(v), flapMat))
  // Today's blister is its own object, because it is the one that can be pressed.
  k.live = new T.Group(); g.add(k.live)
  const t = st.indexOf('today')
  if (t >= 0) {
    const q = spot(t); k.live.position.set(q.x, q.y, 0)
    const pill = new T.Group(); pill.add(new T.Mesh(pillGeo, pillMat), new T.Mesh(scoreGeo, scoreMat)); pill.children[0].castShadow = true
    const dome = new T.Mesh(domeGeo.clone(), plastic.clone()); dome.rotation.z = SPIN * t
    k.live.add(new T.Mesh(deepGeo, dark), new T.Mesh(triangles(tornFoil(t + index * 5 + 1, 0)), flapMat), pill, dome, new T.Mesh(ringGeo, ringMat))
  }
}

/* ---- What the page asks for ---- */
let patients: Patient[] = [], today = dayKey(new Date()), dent = false
const packs = new Map<string, Pack>()
let view = '', first = true

const slotsOnPage = () => {
  const out: { key: string; mode: string; r: DOMRect }[] = []
  for (const s of document.querySelectorAll<HTMLElement>('[data-pack]')) {
    const r = s.getBoundingClientRect()
    if (r.width > 4 && r.height > 4) out.push({ key: s.dataset.pack!, mode: s.dataset.mode!, r })
  }
  return out
}

const aim = new T.PerspectiveCamera(26, 1, 1, 120), ray = new T.Raycaster()
const eye = new T.Vector3(), look = new T.Vector3(), eye0 = new T.Vector3(), look0 = new T.Vector3(), lookTo = new T.Vector3()
let camAt = -1e5
const setView = (mode: string, t: number) => {
  eye0.copy(eye); look0.copy(look); camAt = first || !view ? -1e5 : t
  const near = mode === 'hero'
  if (tall) { aim.position.set(0, near ? 24.5 : 37, near ? 9 : 14); lookTo.set(0, 0, .55) }
  else { aim.position.set(0, near ? 16.4 : 21.5, near ? 9.6 : 15); lookTo.set(0, 0, .2) }
  aim.lookAt(lookTo); aim.updateMatrixWorld()
}

const onPlane = (x: number, y: number, h: number, out: T.Vector3) => {
  ray.setFromCamera(new T.Vector2((x / innerWidth) * 2 - 1, 1 - (y / innerHeight) * 2), aim)
  const { origin: o, direction: d } = ray.ray
  return out.copy(o).addScaledVector(d, (h - o.y) / d.y)
}
const LIE = new T.Quaternion(), TURN = new T.Quaternion(), v = new T.Vector3(), b3 = new T.Vector3()
/** Places a pack so that, seen from the resting camera, it sits inside one rectangle of the page. */
const fit = (r: DOMRect, mode: string, n: number, out: Pose) => {
  const height = mode === 'hero' ? 1.5 : mode === 'up' ? 3 : .4 // clear of the table, or it would show through the torn holes
  const tilt = mode === 'hero' ? (tall ? .08 : .13) : mode === 'up' ? (tall ? .16 : .3) : 0
  const turn = mode === 'hero' ? (tall ? .04 : -.1) : mode === 'up' ? [.06, 0, -.06][n % 3] : [.05, -.04, .03, -.05][n % 4]
  out.q.copy(TURN.setFromEuler(new T.Euler(0, turn, 0))).multiply(LIE.setFromEuler(new T.Euler(-Math.PI / 2 + tilt, 0, 0)))
  const cx = r.x + r.width / 2, cy = r.y + r.height / 2
  let x = cx, y = cy; out.s = .5
  for (let i = 0; i < 5; i++) {
    onPlane(x, y, height, out.p)
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9
    for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
      v.set(sx * W / 2, sy * H / 2, 0).multiplyScalar(out.s).applyQuaternion(out.q).add(out.p).project(aim)
      const px = (v.x + 1) / 2 * innerWidth, py = (1 - v.y) / 2 * innerHeight
      x0 = Math.min(x0, px); x1 = Math.max(x1, px); y0 = Math.min(y0, py); y1 = Math.max(y1, py)
    }
    out.s *= Math.min(r.width / (x1 - x0), r.height / (y1 - y0))
    x += cx - (x0 + x1) / 2; y += cy - (y0 + y1) / 2
  }
  onPlane(x, y, height, out.p)
}

const make = (key: string, big: boolean) => {
  const [id, n] = key.split(':'), patient = patients.find((p) => p.id === id)
  if (!patient) return
  const index = Number(n), st = states(patient, index, today), g = new T.Group(); scene.add(g)
  g.visible = false
  const k: Pack = { key, patient, index, st, sig: signature(patient, st), g, live: new T.Group(), tex: print(patient, index, st, big ? 230 : 130), now: pose(), from: pose(), at: -1e5, place: '', x: 0, y: 0 }
  fill(k); packs.set(key, k); return k
}
/** The printed sheet only changes when the dates or the unconfirmed days do. */
const signature = (p: Patient, st: string[]) => p.name + p.start + st.map((s) => (s === 'missed' ? 1 : 0)).join('')
const drop = (k: Pack) => { if (act?.k === k) finish(); empty(k.g); scene.remove(k.g); k.tex.map.dispose(); k.tex.metalnessMap.dispose(); packs.delete(k.key) }

/* ---- The tear. One pose for every moment, so Undo can simply play it backwards. ---- */
const BURST = .4, END = 2.2, UNDO = .8
let press = 0, holding = false, act: { k: Pack; s: number; back: boolean; from: number; hero: boolean } | null = null
let edge = 0
const start = new T.Vector3(), away = new T.Vector3(), axis = new T.Vector3()
const bits = Array.from({ length: 16 }, () => { const m = new T.Mesh(new T.CircleGeometry(.05, 3), flapMat); m.visible = false; scene.add(m); return m })
const loose = new T.Group(); loose.add(new T.Mesh(pillGeo, pillMat), new T.Mesh(scoreGeo, scoreMat)); loose.visible = false; scene.add(loose); loose.children[0].castShadow = true

const squash = (k: Pack, by: number) => {
  const [, , pill, dome] = k.live.children as T.Mesh[]; if (!dome) return
  const p = dome.geometry.attributes.position, a = domeGeo.attributes.position, b = crushed.attributes.position
  for (let i = 0; i < p.count; i++) { const r = Math.hypot(a.getX(i), a.getY(i)); p.setZ(i, T.MathUtils.lerp(a.getZ(i) - by * .2 * Math.max(0, 1 - r * 2.2), b.getZ(i), Math.max(0, by - .6) * 2.5)) }
  p.needsUpdate = true; dome.geometry.computeVertexNormals()
  ;(dome.material as T.MeshPhysicalMaterial).envMapIntensity = T.MathUtils.lerp(plastic.envMapIntensity, crushedMat.envMapIntensity, Math.max(0, by - .6) * 2.5)
  pill.position.z = -by * .13
}
/** The foil is stiff, then gives all at once and springs a little past its resting fold. */
const opening = (u: number) => (u <= 0 ? 0 : 1 - Math.exp(-9 * u) * Math.cos(15 * u))
const tearPose = () => {
  const { k, s, from, back, hero } = act!, [hole, lid, pill, , ring] = k.live.children as T.Mesh[]
  const u = s - BURST, t = k.st.indexOf('today')
  ring.visible = false
  squash(k, Math.min(1, u > 0 ? .8 + u * 1.6 : from + (.8 - from) * T.MathUtils.smoothstep(s, 0, BURST - .07)))
  lid.geometry.dispose(); lid.geometry = triangles(tornFoil(t + k.index * 5 + 1, T.MathUtils.clamp(opening(u), 0, 1.12)))
  if (u > 0) { pill.position.z = -.11 - u * 4.5; pill.rotation.x = u * 5 } else pill.rotation.x = 0
  lid.position.z = pill.position.z < 0 && u < .05 ? T.MathUtils.lerp(-.12, 0, Math.max(0, u) * 20) * Math.min(1, s / .1) : 0 // unbroken foil moves with the tablet
  pill.visible = u < .13; hole.visible = !hero || u > .1
  if (back || !hero) return
  bits.forEach((b) => {
    b.visible = u > 0 && u < 1.2; b.position.copy(start).addScaledVector(b.userData.v, u * .6); b.position.y += -5 * u * u
    b.rotation.set(b.userData.r + u * 9, u * 7, 0); b.scale.setScalar(Math.max(0, 1 - u / 1.2))
  })
  // It drops to the table, knocks once, tips onto its edge and rolls out from under the pack.
  const size = k.now.s, fall = u - .1, rest = .3 * size, high = start.y - .4 - rest, T0 = Math.sqrt(high / 11)
  loose.visible = fall > 0; if (fall <= 0) return
  const w = Math.max(0, fall - T0), hop = w < .2 ? 16 * w * (.2 - w) * .9 : 0
  const gone = w < .38 ? (edge * w) / .38 : edge + 2.5 * (w - .38), tip = .72 * T.MathUtils.smoothstep(w, 0, .24)
  loose.scale.setScalar(size)
  loose.position.copy(start).addScaledVector(away, gone); loose.position.y = rest + (fall < T0 ? high - 11 * fall * fall : hop)
  loose.quaternion.setFromAxisAngle(axis, -gone / rest).multiply(new T.Quaternion().setFromUnitVectors(v.set(0, 0, 1), b3.set(0, 1, 0).lerp(axis, tip).normalize()))
}
const tear = (k: Pack, hero: boolean, back: boolean) => {
  if (act) finish()
  k.g.updateMatrixWorld(); k.live.getWorldPosition(start)
  // The nearest open side of the sheet is the way out.
  const q = spot(k.st.indexOf('today')), ways: [number, number, number][] = [[W / 2 - q.x, 1, 0], [W / 2 + q.x, -1, 0], [(H / 2 + q.y) * (tall ? .5 : 1), 0, 1]]
  const [far, x, z] = ways.sort((a, b) => a[0] - b[0])[0]
  edge = far * (z && tall ? 2 : 1) * k.now.s
  away.set(x, 0, z + (z ? 0 : .12)).normalize(); axis.set(away.z, 0, -away.x)
  bits.forEach((b) => { const a = rnd() * 6.28; b.userData.v = new T.Vector3(Math.cos(a) * (1 + rnd() * 2), 2.5 + rnd() * 3, Math.sin(a) * (1 + rnd() * 2)); b.userData.r = rnd() * 9 })
  act = { k, s: back ? UNDO : hero ? -.18 : 0, back, from: back ? 0 : press * .75, hero }; press = 0; holding = false
}
const finish = () => {
  const k = act!.k; act = null; loose.visible = false; bits.forEach((b) => (b.visible = false)); press = 0
  k.st = states(k.patient, k.index, today); fill(k)
}

const refresh = () => {
  for (const k of [...packs.values()]) {
    const p = patients.find((x) => x.id === k.patient.id); if (!p) { drop(k); continue }
    const st = states(p, k.index, today), sig = signature(p, st), was = k.st.indexOf('today')
    k.patient = p
    if (sig !== k.sig) { if (act?.k === k) finish(); k.tex.map.dispose(); k.tex.metalnessMap.dispose(); k.tex = print(p, k.index, st, k.tex.scale); k.sig = sig; k.st = st; fill(k); continue }
    if (st.join() === k.st.join()) { if (act?.k === k && !act.back) finish(); continue } // undone before the tear had ended
    const changed = st.flatMap((s, i) => (s !== k.st[i] ? [i] : [])), hero = heroKey === k.key, seen = k.g.visible && !calm && changed.length === 1
    if (act?.k === k) { if (!act.back && st[was] === 'taken') continue; finish(); continue }
    if (seen && st[changed[0]] === 'taken' && was === changed[0]) tear(k, hero, false)
    else if (seen && st[changed[0]] === 'today') { k.st = st; fill(k); tear(k, hero, true) }
    else { k.st = st; fill(k) }
  }
}

/* ---- The loop ---- */
let heroKey = ''
const mouse = new T.Vector2(), sway = new T.Vector2()
let scrolled = -1e5, lastMove = -1e5, last = performance.now(), raf = 0, tick = 0, slow = 0, count = 0, seenRects = ''
const move = (e: PointerEvent) => { if (e.pointerType === 'mouse') { mouse.set((e.clientX / innerWidth) * 2 - 1, (e.clientY / innerHeight) * 2 - 1); lastMove = performance.now() } }
const down = (e: PointerEvent) => { const b = (e.target as Element).closest?.('[data-press]'); if (b && e.button === 0) holding = true }
const up = () => (holding = false)
const lost = (e: Event) => { e.preventDefault(); on.fail() }
const scroll = () => (scrolled = performance.now())
addEventListener('scroll', scroll, true); addEventListener('pointermove', move); addEventListener('pointerdown', down); addEventListener('pointerup', up); addEventListener('pointercancel', up)
el.addEventListener('webglcontextlost', lost)

const size = () => {
  renderer.setPixelRatio(ratio); renderer.setSize(innerWidth, innerHeight, false)
  for (const c of [cam, aim]) { c.aspect = innerWidth / innerHeight; c.updateProjectionMatrix() }
  seenRects = ''
}
addEventListener('resize', size)
const ease = (x: number) => 1 - Math.pow(1 - x, 4)
const to = pose(), LAST = 1000

const frame = (t: number) => {
  raf = requestAnimationFrame(frame); tick++
  const gap = t - last, dt = Math.min(.05, gap / 1000)
  const wanted = slotsOnPage(), rects = wanted.map((w) => [w.key, w.mode, w.r.x, w.r.y, w.r.width, w.r.height].join()).join('|')
  const mode = wanted[0]?.mode ?? '', missing = wanted.some((w) => !packs.has(w.key))
  const moving = [...packs.values()].some((k) => t - k.at < LAST) || t - camAt < LAST
  const busy = first || missing || moving || !!act || holding || press > 0 || dent || rects !== seenRects || (!calm && t - lastMove < 1500)
  // At rest the scene breathes at half rate, or not at all when motion is reduced.
  if (!busy && (calm || tick % 2)) return
  last = t; seenRects = rects

  // Keep it smooth on weaker devices: fewer pixels first, the plain design if that is not enough.
  if (busy && !first && gap < 500) {
    slow += gap
    if (++count === 40) {
      if (slow / count > 26) { if (ratio > 1) { ratio = Math.max(1, ratio - .5); size() } else if (slow / count > 110) return on.fail() }
      slow = count = 0
    }
  }

  const kind = mode === 'hero' ? 'hero' : mode === 'sheet' ? 'sheet' : mode && 'table'
  if (kind && kind !== view) { setView(kind, t); view = kind }
  heroKey = mode === 'hero' ? wanted[0].key : ''

  // Printing a pack takes a moment, so new ones arrive one per frame once the first view is up.
  for (const w of wanted) if (!packs.has(w.key)) { make(w.key, w.mode === 'hero'); if (!first) break }

  for (const k of [...packs.values()]) {
    const n = wanted.findIndex((w) => w.key === k.key), w = wanted[n], place = w ? view + w.mode : 'gone'
    if (w) fit(w.r, w.mode, n, to)
    const x = w ? w.r.x + w.r.width / 2 : 0, y = w ? w.r.y + w.r.height / 2 : 0
    if (place !== k.place || (w && t - scrolled > 120 && Math.hypot(x - k.x, y - k.y) > 60)) {
      const hidden = !k.g.visible
      if (hidden && w) { copy(k.now, to); if (k.place) k.now.p.x += 30 * (to.p.x < 0 ? -1 : 1) }
      copy(k.from, k.now); k.at = first || calm ? -1e5 : t + (w && view === 'table' ? n * 45 : 0); k.place = place; k.g.visible = true
    }
    k.x = x; k.y = y
    const e = ease(T.MathUtils.clamp((t - k.at) / LAST, 0, 1))
    if (w) { k.now.p.lerpVectors(k.from.p, to.p, e); k.now.q.slerpQuaternions(k.from.q, to.q, e); k.now.s = T.MathUtils.lerp(k.from.s, to.s, e) }
    else {
      k.now.p.copy(k.from.p).x += e * 34 * (k.from.p.x < 0 ? -1 : 1); k.g.visible = e < .995
      if (!k.g.visible && k.index !== Math.floor((planDay(k.patient, today) - 1) / PACK_SIZE)) { drop(k); continue }
    }
    k.g.position.copy(k.now.p); k.g.quaternion.copy(k.now.q); k.g.scale.setScalar(k.now.s)
    if (!calm && w && (w.mode === 'hero' || w.mode === 'up')) {
      k.g.position.y += Math.sin(t / 1500 + n) * .05
      k.g.rotateX(sway.y * .05); k.g.rotateY(sway.x * .07)
      // The whole sheet gives under the thumb, then springs back once the foil lets go.
      const s = act?.k === k && !act.back ? act.s : -1, u = s - BURST
      const push = act?.k === k ? (act.back || s < 0 ? 0 : u < 0 ? T.MathUtils.smoothstep(s, 0, BURST - .07) : Math.exp(-5 * u) * Math.cos(13 * u)) : heroKey === k.key ? press * .5 : 0
      if (push) { const q = k.live.position; k.g.position.y -= push * .3 * k.now.s; k.g.rotateX(-q.y * push * .022); k.g.rotateY(q.x * push * .022) }
    }
  }

  if (!calm) sway.lerp(mouse, 1 - Math.exp(-dt * 3))
  const c = calm ? 1 : ease(T.MathUtils.clamp((t - camAt) / LAST, 0, 1)); eye.lerpVectors(eye0, aim.position, c); look.lerpVectors(look0, lookTo, c)
  cam.position.copy(eye)
  const near = act && act.hero && !act.back ? Math.sin(Math.PI * T.MathUtils.clamp((act.s + .18) / 1.45, 0, 1)) ** 2 * .34 : 0
  document.documentElement.classList.toggle('lean', near > .04)
  if (near) { cam.position.lerp(start, near); cam.lookAt(v.copy(look).lerp(start, near * 1.6)) } else cam.lookAt(look)
  scene.environmentRotation.set(sway.y * .25, sway.x * .5, 0)

  if (act) {
    const was = act.s
    // One beat of stillness at the moment the foil gives way.
    act.s += act.back ? -dt : was > BURST && was < BURST + .03 ? dt * .35 : dt
    if (was <= BURST && act.s > BURST && act.hero && !act.back) navigator.vibrate?.(22)
    if (act.back ? act.s <= 0 : act.s > (act.hero ? END : 1.2)) finish(); else tearPose()
  }
  const mine = packs.get(heroKey), live = mine && !act && mine.live.children.length > 0
  if (live) {
    const goal = holding ? 1 : dent ? .75 : 0
    press = calm ? (dent ? .75 : press + (holding ? dt / .5 : -1)) : press + T.MathUtils.clamp(goal - press, -dt / .2, dt / .5)
    press = T.MathUtils.clamp(press, 0, 1)
    if (holding && press >= .95) { holding = false; on.press() }
    squash(mine, press * .75)
    const ring = mine.live.children[4]; ring.visible = true; ring.scale.setScalar(calm ? 1 : 1 + Math.sin(t / 420) * .025)
  }
  for (const k of packs.values()) if (k !== mine && k !== act?.k && k.live.children[4]) k.live.children[4].visible = false

  renderer.render(scene, cam)

  const pad = document.querySelector<HTMLElement>('[data-press]')
  if (pad) {
    pad.hidden = !live
    if (live) {
      mine.live.getWorldPosition(v).project(cam); b3.set(.5, 0, 0).applyMatrix4(mine.live.matrixWorld).project(cam)
      const px = (v.x + 1) / 2 * innerWidth, py = (1 - v.y) / 2 * innerHeight, d = Math.max(44, 2.2 * Math.hypot((b3.x - v.x) / 2 * innerWidth, (b3.y - v.y) / 2 * innerHeight))
      pad.style.cssText = `width:${d}px;height:${d}px;transform:translate(${px - d / 2}px,${py - d / 2}px)`
    }
  }
  if (first && (packs.size || !wanted.length)) { first = false; el.dataset.ready = '1' }
}
size(); raf = requestAnimationFrame(frame)

return {
  /** New records or a new day. A dose that was just confirmed tears its foil. */
  data(p: Patient[], day: string) { patients = p; today = day; refresh() },
  /** Keeps today's blister pressed in while the photo step is open. */
  dent(on: boolean) { dent = on },
  dispose() {
    cancelAnimationFrame(raf); document.documentElement.classList.remove('lean'); removeEventListener('resize', size)
    removeEventListener('scroll', scroll, true); removeEventListener('pointermove', move); removeEventListener('pointerdown', down); removeEventListener('pointerup', up); removeEventListener('pointercancel', up)
    el.removeEventListener('webglcontextlost', lost); renderer.dispose()
  },
}
}
export type Scene = ReturnType<typeof createScene>
