// Фон из точек: при загрузке облако частиц собирается в логотип студии, а при прокрутке
// по очереди — в ракету → космонавта → МКС → вращающуюся Землю, рассыпаясь между фигурами.
// Чистый canvas 2D, без зависимостей. createParticleScene() возвращает функцию остановки.

const TAU = Math.PI * 2
const rand = (a, b) => a + Math.random() * (b - a)
const clamp01 = (x) => (x < 0 ? 0 : x > 1 ? 1 : x)
// smootherstep: нулевые скорость и ускорение на концах — точки мягко трогаются и мягко садятся
const ease = (x) => x * x * x * (x * (x * 6 - 15) + 10)
// Каждая точка летит DUR доли фазы; старт точек растянут по высоте фигуры (задержка до DMAX)
const DUR = 0.85, DMAX = 0.66

/* ───────── геометрия ───────── */

const norm = (x, y, z) => {
  const l = Math.hypot(x, y, z) || 1
  return [x / l, y / l, z / l]
}
const dir = () => {
  let x, y, z, l
  do {
    x = rand(-1, 1); y = rand(-1, 1); z = rand(-1, 1)
    l = x * x + y * y + z * z
  } while (l > 1 || l < 1e-4)
  l = Math.sqrt(l)
  return [x / l, y / l, z / l]
}
const pick = (col, arg) => (typeof col === 'function' ? col(arg) : col)

function ell(c, rad, col, kind = 0) {
  const [a, b, cc] = rad
  const p = 1.6
  const w = 4 * Math.PI * Math.pow((Math.pow(a * b, p) + Math.pow(a * cc, p) + Math.pow(b * cc, p)) / 3, 1 / p)
  return {
    w,
    fn() {
      const d = dir()
      const n = norm(d[0] / a, d[1] / b, d[2] / cc)
      return { x: c[0] + d[0] * a, y: c[1] + d[1] * b, z: c[2] + d[2] * cc, nx: n[0], ny: n[1], nz: n[2], col: pick(col, d), kind }
    },
  }
}
const ball = (c, r, col, kind) => ell(c, [r, r, r], col, kind)

function cyl(A, B, r, col, kind = 0) {
  const ax = [B[0] - A[0], B[1] - A[1], B[2] - A[2]]
  const len = Math.hypot(ax[0], ax[1], ax[2])
  const u = ax.map((v) => v / len)
  const t0 = Math.abs(u[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0]
  const e1 = norm(u[1] * t0[2] - u[2] * t0[1], u[2] * t0[0] - u[0] * t0[2], u[0] * t0[1] - u[1] * t0[0])
  const e2 = [u[1] * e1[2] - u[2] * e1[1], u[2] * e1[0] - u[0] * e1[2], u[0] * e1[1] - u[1] * e1[0]]
  return {
    w: TAU * r * len,
    fn() {
      const t = Math.random()
      const a = rand(0, TAU)
      const ca = Math.cos(a)
      const sa = Math.sin(a)
      const nx = e1[0] * ca + e2[0] * sa
      const ny = e1[1] * ca + e2[1] * sa
      const nz = e1[2] * ca + e2[2] * sa
      return { x: A[0] + ax[0] * t + nx * r, y: A[1] + ax[1] * t + ny * r, z: A[2] + ax[2] * t + nz * r, nx, ny, nz, col: pick(col, t), kind }
    },
  }
}

function box(c, s, col, kind = 0) {
  const Ar = [s[1] * s[2], s[0] * s[2], s[0] * s[1]]
  const half = Ar[0] + Ar[1] + Ar[2]
  return {
    w: 2 * half,
    fn() {
      const r = Math.random() * half
      const axis = r < Ar[0] ? 0 : r < Ar[0] + Ar[1] ? 1 : 2
      const sign = Math.random() < 0.5 ? -1 : 1
      const p = [rand(-0.5, 0.5) * s[0], rand(-0.5, 0.5) * s[1], rand(-0.5, 0.5) * s[2]]
      const n = [0, 0, 0]
      p[axis] = (sign * s[axis]) / 2
      n[axis] = sign
      return { x: c[0] + p[0], y: c[1] + p[1], z: c[2] + p[2], nx: n[0], ny: n[1], nz: n[2], col: pick(col, p), kind }
    },
  }
}

function sample(parts, count) {
  const tot = parts.reduce((s, p) => s + p.w, 0)
  const out = []
  for (let i = 0; i < count; i++) {
    let r = Math.random() * tot
    let j = 0
    while (j < parts.length - 1 && r > parts[j].w) {
      r -= parts[j].w
      j++
    }
    out.push(parts[j].fn())
  }
  return out
}

function rotX(list, a) {
  const c = Math.cos(a), s = Math.sin(a)
  for (const o of list) {
    const y = o.y * c - o.z * s, z = o.y * s + o.z * c
    o.y = y; o.z = z
    const ny = o.ny * c - o.nz * s, nz = o.ny * s + o.nz * c
    o.ny = ny; o.nz = nz
  }
}
function rotZ(list, a) {
  const c = Math.cos(a), s = Math.sin(a)
  for (const o of list) {
    const x = o.x * c - o.y * s, y = o.x * s + o.y * c
    o.x = x; o.y = y
    const nx = o.nx * c - o.ny * s, ny = o.nx * s + o.ny * c
    o.nx = nx; o.ny = ny
  }
}

// Упаковка точек фигуры в типизированные массивы; задержка сборки — по высоте (снизу вверх)
function makeShape(M, list, ex, ey) {
  for (let i = list.length - 1; i > 0; i--) {
    const j = (Math.random() * (i + 1)) | 0
    ;[list[i], list[j]] = [list[j], list[i]]
  }
  let ymin = Infinity, ymax = -Infinity
  for (const o of list) if (o.d === undefined) { ymin = Math.min(ymin, o.y); ymax = Math.max(ymax, o.y) }
  const S = {
    ex, ey, fit: 1,
    TX: new Float32Array(M), TY: new Float32Array(M), TZ: new Float32Array(M),
    NX: new Float32Array(M), NY: new Float32Array(M), NZ: new Float32Array(M),
    TR: new Uint8Array(M), TG: new Uint8Array(M), TB: new Uint8Array(M),
    TA: new Float32Array(M), ST: new Float32Array(M), DL: new Float32Array(M), KD: new Uint8Array(M),
  }
  list.forEach((o, i) => {
    S.TX[i] = o.x; S.TY[i] = o.y; S.TZ[i] = o.z
    S.NX[i] = o.nx; S.NY[i] = o.ny; S.NZ[i] = o.nz
    S.TR[i] = o.col[0]; S.TG[i] = o.col[1]; S.TB[i] = o.col[2]
    S.TA[i] = o.a ?? 0.95
    S.ST[i] = o.st ?? rand(1.5, 2.4)
    S.KD[i] = o.kind
    S.DL[i] = o.d ?? 0.04 + ((o.y - ymin) / (ymax - ymin || 1)) * 0.42 + rand(0, 0.16)
  })
  return S
}

// kind: 0 — поверхность, 1 — плоская панель, 2 — выхлоп, 4 — суша, 5 — облака, 6 — океан
const LIFT = 0.38

function rocket(M) {
  const list = []
  const nBody = Math.round(M * 0.64), nFin = Math.round(M * 0.045), nFlame = M - nBody - nFin * 4
  const R = (y) => {
    if (y < -0.95) return 0.11 + 0.07 * Math.pow((-0.95 - y) / 0.2, 0.8)
    if (y < -0.82) return 0.19 + 0.05 * ((y + 0.95) / 0.13)
    if (y < 0.35) return 0.24
    const s = (y - 0.35) / 0.8
    return 0.24 * Math.pow(Math.max(0, 1 - s * s), 0.55)
  }
  while (list.length < nBody) {
    const y = rand(-1.15, 1.15), r = R(y)
    if (Math.random() > r / 0.24) continue
    const a = rand(0, TAU)
    let col = [222, 228, 240]
    const dw = Math.hypot((a - Math.PI / 2) * 0.24, y - 0.08)
    if (y > 0.82 || (y > -0.72 && y < -0.64) || (y > 0.27 && y < 0.32)) col = [236, 58, 72]
    else if (y < -0.95) col = [118, 124, 142]
    if (dw < 0.075) col = [90, 205, 255]
    else if (dw < 0.1) col = [66, 74, 96]
    list.push({ x: Math.cos(a) * r, y: y + LIFT, z: Math.sin(a) * r, nx: Math.cos(a), ny: y > 0.35 ? 0.45 * ((y - 0.35) / 0.8) : 0, nz: Math.sin(a), col, kind: 0 })
  }
  for (let f = 0; f < 4; f++) {
    const a0 = Math.PI / 4 + (f * Math.PI) / 2, ca = Math.cos(a0), sa = Math.sin(a0)
    let made = 0
    while (made < nFin) {
      const u = Math.random()
      const bottom = -0.95 - 0.13 * u, top = -0.35 - 0.53 * u
      const e = Math.random()
      let y
      if (e < 0.18) y = top
      else if (e < 0.3) y = bottom
      else {
        if (Math.random() > (top - bottom) / 0.6) continue
        y = rand(bottom, top)
      }
      const d = 0.24 + u * 0.32, th = rand(-0.01, 0.01), br = e < 0.3 ? 1 : 0.88
      list.push({ x: d * ca - sa * th, y: y + LIFT, z: d * sa + ca * th, nx: -sa, ny: 0, nz: ca, col: [232 * br, 52 * br, 64 * br], kind: 1 })
      made++
    }
  }
  for (let i = 0; i < nFlame; i++) {
    list.push({ x: 0, y: -1.2, z: 0, nx: rand(0, TAU), ny: Math.sqrt(Math.random()), nz: Math.random(), col: [255, 200, 90], kind: 2, st: rand(1.0, 2.8), d: 0.5 + rand(0, 0.14) })
  }
  return makeShape(M, list, 0.6, 1.6)
}

function astronaut(M) {
  const suit = [234, 237, 243], glove = [150, 156, 172], pack = [206, 210, 220], hip = [214, 218, 228]
  const band = (t) => (t > 0.12 && t < 0.24 ? [222, 62, 74] : suit)
  const visor = (d) => {
    if (d[2] > 0.38 && d[1] > -0.38 && d[1] < 0.5) return [228, 172, 72]
    if (d[2] > 0.25 && d[1] > -0.5 && d[1] < 0.62) return [140, 146, 162]
    return suit
  }
  const panel = () => {
    const r = Math.random()
    return r < 0.1 ? [230, 60, 70] : r < 0.2 ? [70, 150, 255] : r < 0.27 ? [255, 200, 60] : [96, 106, 132]
  }
  const parts = [
    ball([0, 0.8, 0], 0.27, visor),
    cyl([0, 0.5, 0], [0, 0.58, 0], 0.17, [190, 196, 208]),
    ell([0, 0.2, 0], [0.33, 0.36, 0.23], suit),
    box([0, 0.24, 0.205], [0.24, 0.15, 0.04], panel),
    box([0, 0.28, -0.3], [0.5, 0.6, 0.18], pack),
    ell([0, -0.2, 0], [0.29, 0.17, 0.21], hip),
  ]
  const limb = (S, E, W, r1, r2, end, endR) => {
    parts.push(cyl(S, E, r1, band), cyl(E, W, r2, suit), ball(S, r1 * 1.15, suit), ball(E, r2 * 1.1, suit), ell(end, endR, glove))
  }
  limb([-0.36, 0.43, 0], [-0.5, 0.12, 0.06], [-0.52, -0.16, 0.12], 0.1, 0.09, [-0.53, -0.26, 0.13], [0.1, 0.11, 0.1])
  limb([0.36, 0.43, 0], [0.62, 0.6, 0.05], [0.68, 0.9, 0.06], 0.1, 0.09, [0.69, 0.99, 0.06], [0.1, 0.11, 0.1])
  limb([-0.15, -0.28, 0], [-0.2, -0.68, 0.07], [-0.22, -0.98, 0.02], 0.13, 0.115, [-0.22, -1.05, 0.07], [0.12, 0.08, 0.18])
  limb([0.15, -0.28, 0], [0.22, -0.62, 0.14], [0.27, -0.93, 0.0], 0.13, 0.115, [0.27, -1.0, 0.05], [0.12, 0.08, 0.18])
  const list = sample(parts, M)
  rotZ(list, -0.1)
  return makeShape(M, list, 0.78, 1.16)
}

function iss(M) {
  const truss = [168, 174, 186], white = [236, 238, 242]
  const cells = (a, b) => (p) => {
    const g1 = (((p[a] * 16) % 1) + 1) % 1, g2 = (((p[b] * 28) % 1) + 1) % 1
    return g1 < 0.14 || g2 < 0.12 ? [74, 54, 34] : [210, 150, 64]
  }
  const parts = [box([0, 0, 0], [3.1, 0.09, 0.09], truss)]
  for (const xs of [-1.45, -1.05, 1.05, 1.45]) {
    for (const sg of [1, -1]) {
      parts.push(box([xs, sg * 0.56, 0], [0.18, 0.88, 0.01], cells(1, 0), 1))
      parts.push(cyl([xs, sg * 0.06, 0], [xs, sg * 1.0, 0], 0.012, truss))
    }
  }
  for (const xs of [-0.58, 0.58]) parts.push(box([xs, -0.45, 0], [0.16, 0.56, 0.01], white, 1))
  parts.push(cyl([0, -0.12, -0.9], [0, -0.12, 0.78], 0.1, white), ball([0, -0.12, 0.78], 0.1, white), ball([0, -0.12, -0.9], 0.1, white))
  parts.push(cyl([-0.4, -0.12, 0.38], [0.4, -0.12, 0.38], 0.085, white), ball([-0.4, -0.12, 0.38], 0.085, white), ball([0.4, -0.12, 0.38], 0.085, white))
  for (const xs of [-0.45, 0.45]) parts.push(box([xs, -0.12, -0.72], [0.52, 0.01, 0.14], cells(0, 2), 1))
  const list = sample(parts, M)
  rotX(list, 0.35)
  return makeShape(M, list, 1.62, 1.05)
}

// Упрощённые контуры материков: пары [долгота, широта]
const LAND = [
  [-168,66,-140,70,-95,72,-80,68,-62,58,-55,50,-66,44,-75,35,-81,25,-90,29,-97,26,-97,18,-88,15,-83,9,-79,8,-92,15,-105,20,-112,30,-118,34,-124,40,-125,49,-135,58,-150,60,-165,60],
  [-55,60,-42,60,-20,70,-20,80,-40,83,-65,80,-60,70],
  [-80,8,-72,12,-60,10,-50,0,-35,-6,-40,-22,-48,-27,-58,-38,-65,-42,-68,-55,-75,-50,-72,-30,-70,-18,-76,-12,-81,-5],
  [-10,36,-9,43,-1,46,-5,48,2,51,8,54,5,58,8,63,18,70,30,71,45,68,60,70,80,73,100,77,120,73,140,72,160,70,180,68,178,62,163,58,156,51,142,54,140,47,130,42,126,38,122,31,120,23,110,20,108,12,104,9,103,1,100,6,98,16,92,22,88,22,80,15,77,8,73,18,67,25,57,25,56,22,52,17,45,13,43,15,35,28,34,31,36,36,28,37,26,40,23,36,20,40,15,38,12,44,8,44,3,43,-1,37],
  [-17,21,-17,14,-12,7,-5,5,5,5,9,4,10,-2,13,-8,12,-17,15,-27,18,-34,26,-34,33,-28,35,-20,40,-15,40,-5,44,0,51,11,43,12,38,18,33,30,25,32,20,31,10,33,10,37,0,36,-6,35,-10,30],
  [114,-22,122,-18,130,-12,137,-12,142,-11,146,-19,153,-26,150,-37,140,-38,132,-32,115,-34],
  [44,-25,47,-25,50,-15,49,-12],
  [109,1,118,7,119,-3,110,-3],
  [95,5,106,-6,102,-4],
  [131,-1,141,-3,150,-10,141,-9],
  [130,31,142,36,145,44,140,41],
  [-6,50,2,51,-2,58,-6,58],
  [166,-46,174,-41,178,-38,172,-34],
]
function inPoly(lon, lat, p) {
  let c = false
  for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) {
    const xi = p[i], yi = p[i + 1], xj = p[j], yj = p[j + 1]
    if (yi > lat !== yj > lat && lon < ((xj - xi) * (lat - yi)) / (yj - yi) + xi) c = !c
  }
  return c
}
const isLand = (lon, lat) => lat < -64 || LAND.some((p) => inPoly(lon, lat, p))
const isDesert = (lon, lat) =>
  (lon > -15 && lon < 35 && lat > 15 && lat < 32) || (lon > 35 && lon < 58 && lat > 15 && lat < 32) ||
  (lon > 120 && lon < 145 && lat > -32 && lat < -20) || (lon > 85 && lon < 115 && lat > 38 && lat < 46) ||
  (lon > -118 && lon < -105 && lat > 28 && lat < 38) || (lon > 15 && lon < 25 && lat > -28 && lat < -18)

function earth(M) {
  const list = []
  const nSurf = Math.round(M * 0.86)
  for (let i = 0; i < nSurf; i++) {
    const y = 1 - (2 * (i + 0.5)) / nSurf, r = Math.sqrt(1 - y * y), th = i * 2.399963
    const x = Math.cos(th) * r, z = Math.sin(th) * r
    const lat = (Math.asin(y) * 180) / Math.PI, lon = (Math.atan2(x, z) * 180) / Math.PI
    let col, kind = 4
    if (isLand(lon, lat)) {
      if (lat < -62 || lat > 70) col = [236, 242, 250]
      else if (isDesert(lon, lat)) col = [rand(195, 215), rand(160, 178), rand(100, 118)]
      else if (Math.abs(lat) > 55) col = [rand(112, 132), rand(128, 142), rand(104, 116)]
      else col = [rand(80, 110), rand(170, 200), rand(80, 100)]
    } else if (lat > 80) col = [222, 232, 244]
    else {
      col = [rand(36, 52), rand(104, 128), rand(205, 235)]
      kind = 6
    }
    list.push({ x, y, z, nx: x, ny: y, nz: z, col, kind, st: rand(2.6, 3.5) })
  }
  while (list.length < M) {
    const d = dir()
    const lat = Math.asin(d[1]), lon = Math.atan2(d[0], d[2])
    const n = Math.sin(lon * 2.3 + Math.sin(lat * 3.1) * 2) * Math.sin(lat * 4.7 + Math.cos(lon * 1.7) * 1.5) + 0.3 * Math.sin(lon * 7 + lat * 5)
    if (n < 0.32) continue
    const R = 1.035
    list.push({ x: d[0] * R, y: d[1] * R, z: d[2] * R, nx: d[0], ny: d[1], nz: d[2], col: [246, 248, 252], kind: 5, a: 0.6, st: rand(1.8, 2.8) })
  }
  return makeShape(M, list, 1.35, 1.35)
}

// Эмблема студии (контуры — public/brand/logo-icon.svg, окно 40 56 400 400):
// растеризуем кольцо и буквы на скрытом холсте и берём точки из закрашенных пикселей.
// kind 7 — «табличка»: всегда развёрнута к зрителю и лишь слегка покачивается.
function logo(M) {
  const R = 220
  const raster = (draw) => {
    const c = document.createElement('canvas')
    c.width = c.height = R
    const g = c.getContext('2d')
    g.scale(R / 400, R / 400)
    g.translate(-40, -56)
    draw(g)
    const px = g.getImageData(0, 0, R, R).data
    const out = []
    for (let i = 0; i < R * R; i++) if (px[i * 4 + 3] > 120) out.push(i)
    return out
  }
  const ring = raster((g) => {
    g.lineWidth = 30
    g.stroke(new Path2D('M 406.7 178.2 A 184 184 0 1 0 406.7 333.8'))
  })
  const ink = raster((g) => {
    g.fill(new Path2D('M 146 334 V 178 H 176 L 266 290 V 178 H 296 V 334 H 266 L 176 222 V 334 Z'))
    g.font = '800 62px Manrope, system-ui, sans-serif'
    g.fillText('3.14', 318, 276)
    g.lineWidth = 5
    g.strokeText('3.14', 318, 276)
  })
  const list = []
  const nRing = Math.round((M * ring.length) / (ring.length + ink.length * 1.7))
  const DZ = 0.07
  for (let n = 0; n < M; n++) {
    const isRing = n < nRing
    const src = isRing ? ring : ink
    const p = src[(Math.random() * src.length) | 0]
    const x = ((p % R) + Math.random()) / R * 2 - 1
    const y = 1 - (((p / R) | 0) + Math.random()) / R * 2
    // лицевая и тыльная грани плюс немного точек в толще — чтобы при покачивании был объём
    const e = Math.random()
    const z = e < 0.42 ? DZ : e < 0.84 ? -DZ : rand(-DZ, DZ)
    const nz = e < 0.42 ? 1 : e < 0.84 ? -1 : 0
    let col
    if (isRing) {
      const f = clamp01((x - y + 1.6) / 3.2)
      col = [124 + (34 - 124) * f, 92 + (211 - 92) * f, 255 + (238 - 255) * f]
    } else col = [243, 243, 248]
    list.push({ x, y, z, nx: 0, ny: 0, nz: nz || (Math.random() < 0.5 ? 1 : -1), col, kind: 7, st: isRing ? rand(1.8, 2.7) : rand(2.0, 2.9) })
  }
  return makeShape(M, list, 1.45, 1.45)
}

/* ───────── сценарий прокрутки ───────── */

// Длины фаз в условных единицах прокрутки: сборка, пауза в собранном виде, распад.
// Логотип (фигура 0) уже собран при загрузке страницы — у него есть только пауза и распад.
const ASM = 1.2, HOLD = 1.2, SCAT = 0.9, LAST_HOLD = 0.6, LOGO_HOLD = 0.4
const FIGURES = 5
const PLAN = (() => {
  const plan = [{ s: 0, ph: 1, len: LOGO_HOLD }, { s: 0, ph: 2, len: SCAT }]
  for (let s = 1; s < FIGURES; s++) {
    const last = s === FIGURES - 1
    plan.push({ s, ph: 0, len: ASM }, { s, ph: 1, len: last ? LAST_HOLD : HOLD })
    if (!last) plan.push({ s, ph: 2, len: SCAT })
  }
  return plan
})()
const TOTAL = PLAN.reduce((sum, p) => sum + p.len, 0)

// Ключевые точки сценария как доли 0..1 — по ним фон привязывается к разделам страницы.
// assembled[i] — фигура i полностью собрана, released[i] — начинает рассыпаться.
export const STORY = (() => {
  const assembled = [], released = []
  let u = 0
  for (const p of PLAN) {
    if (p.ph === 1) {
      assembled.push(u / TOTAL)
      released.push((u + p.len) / TOTAL)
    }
    u += p.len
  }
  return { start: 0, assembled, released }
})()

function timeline(p) {
  let u = p * TOTAL
  for (const seg of PLAN) {
    if (u < seg.len) return { s: seg.s, ph: seg.ph, v: u / seg.len }
    u -= seg.len
  }
  return { s: FIGURES - 1, ph: 1, v: 0 }
}

// Сборка логотипа при открытии страницы, секунды
const INTRO = 2.6

// Цвета свободных точек — из палитры сайта (фиолетовый, бирюзовый, розовый) плюс белый
const PALETTE = [[124, 92, 255], [34, 211, 238], [255, 79, 163], [160, 140, 255], [120, 230, 245], [243, 243, 248], [255, 255, 255]]

/**
 * @param {HTMLCanvasElement} canvas
 * @param {{ progress: () => number, reduced?: boolean, dim?: number }} opts
 * @returns {() => void} остановка и очистка
 */
export function createParticleScene(canvas, { progress, reduced = false, dim = 0.92 }) {
  const ctx = canvas.getContext('2d')
  const small = Math.min(window.innerWidth, window.innerHeight) < 600
  const Q = small ? 0.5 : 0.85
  const M = Math.round(6400 * Q)
  const N_STAR = Math.round(1200 * Q)
  const N = M + N_STAR
  const D = 4.6

  const SHAPES = [logo(M), rocket(M), astronaut(M), iss(M), earth(M)]

  const CX = new Float32Array(N), CY = new Float32Array(N), CZ = new Float32Array(N)
  const VX = new Float32Array(N), VY = new Float32Array(N), VZ = new Float32Array(N)
  const SC = new Float32Array(N), CA = new Float32Array(N), PH = new Float32Array(N), FQ = new Float32Array(N)
  const CR = new Uint8Array(N), CG = new Uint8Array(N), CB = new Uint8Array(N)
  for (let i = 0; i < N; i++) {
    CX[i] = rand(-3.6, 3.6); CY[i] = rand(-2.5, 2.5); CZ[i] = rand(-2.8, 2.2)
    VX[i] = rand(-0.12, 0.12); VY[i] = rand(-0.1, 0.1); VZ[i] = rand(-0.08, 0.08)
    SC[i] = Math.random() < 0.12 ? rand(2.4, 4.2) : rand(0.6, 2.0)
    const c = PALETTE[(Math.random() * PALETTE.length) | 0]
    CR[i] = c[0]; CG[i] = c[1]; CB[i] = c[2]
    CA[i] = rand(0.35, 0.85); PH[i] = rand(0, TAU); FQ[i] = rand(0.25, 1.0)
  }

  const PX = new Float32Array(N), PY = new Float32Array(N), PZ = new Float32Array(N), PS = new Float32Array(N), PA = new Float32Array(N)
  const PR = new Uint8Array(N), PG = new Uint8Array(N), PB = new Uint8Array(N), FL = new Uint8Array(N)
  const order = new Array(N)

  let W = 0, H = 0, F = 1, centerX = 0
  const resize = () => {
    const dpr = Math.min(1.5, window.devicePixelRatio || 1)
    W = canvas.clientWidth
    H = canvas.clientHeight
    canvas.width = Math.round(W * dpr)
    canvas.height = Math.round(H * dpr)
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    F = Math.min(H * 1.22, W * 1.7)
    // На широких экранах фигура справа, чтобы не спорить с текстом слева
    const wide = W / H > 1.15 && W > 900
    centerX = wide ? W * 0.68 : W / 2
    const room = wide ? 0.3 : 0.44
    for (const S of SHAPES) S.fit = Math.min((W * room) / ((S.ex * F) / D), (H * 0.38) / ((S.ey * F) / D))
  }
  resize()
  window.addEventListener('resize', resize)

  let mx = 0, my = 0, tmx = 0, tmy = 0
  const onPointer = (e) => {
    tmx = (e.clientX / window.innerWidth - 0.5) * 2
    tmy = (e.clientY / window.innerHeight - 0.5) * 2
  }
  window.addEventListener('pointermove', onPointer, { passive: true })

  const Lx = -0.46, Ly = 0.36, Lz = 0.81
  const TILT = (23.4 * Math.PI) / 180, cT = Math.cos(TILT), sT = Math.sin(TILT)
  let Ps = progress()
  let last = performance.now()
  let raf = 0
  let t0 = -1 // время первого кадра — от него идёт сборка логотипа

  const frame = (now) => {
    raf = requestAnimationFrame(frame)
    const dt = Math.min(0.05, (now - last) / 1000)
    last = now
    const t = now / 1000
    Ps += (progress() - Ps) * Math.min(1, dt * 2.6) // инерция прокрутки
    mx += (tmx - mx) * Math.min(1, dt * 3)
    my += (tmy - my) * Math.min(1, dt * 3)

    const tl = timeline(Ps)
    const S = SHAPES[tl.s]
    const fit = S.fit

    const rotY = (reduced ? 0 : t * 0.18) + Ps * 6.5 + mx * 0.35
    const rotXa = -0.16 + my * 0.15
    const cY = Math.cos(rotY), sY = Math.sin(rotY), cX = Math.cos(rotXa), sX = Math.sin(rotXa)
    const drift = reduced ? 0 : 1
    const cyS = H * 0.5
    const spin = t * (reduced ? 0.05 : 0.3)
    if (t0 < 0) t0 = t
    const intro = reduced ? 1 : clamp01((t - t0) / INTRO)
    // логотип покачивается, но остаётся развёрнут к зрителю
    const sway = (reduced ? 0 : Math.sin(t * 0.6) * 0.32) + mx * 0.3
    const cw = Math.cos(sway), sw = Math.sin(sway)

    let sumK = 0, flameK = 0, nFlame = 0

    for (let i = 0; i < N; i++) {
      order[i] = i
      CX[i] += VX[i] * dt * drift; CY[i] += VY[i] * dt * drift; CZ[i] += VZ[i] * dt * drift
      if (CX[i] > 3.6) CX[i] -= 7.2; else if (CX[i] < -3.6) CX[i] += 7.2
      if (CY[i] > 2.5) CY[i] -= 5; else if (CY[i] < -2.5) CY[i] += 5
      if (CZ[i] > 2.2) CZ[i] -= 5; else if (CZ[i] < -2.8) CZ[i] += 5

      let x = CX[i] + Math.sin(t * FQ[i] + PH[i]) * 0.12 * drift
      let y = CY[i] + Math.cos(t * FQ[i] * 0.8 + PH[i]) * 0.12 * drift
      let z = CZ[i]
      let r = CR[i], g = CG[i], b = CB[i], a = CA[i], s = SC[i], k = 0, kind = 3

      if (i >= M) {
        a *= 0.65 + 0.35 * Math.sin(t * 1.7 + PH[i] * 3)
      } else {
        const d = S.DL[i]
        if (tl.ph === 1) k = 1
        else {
          const e = ease(clamp01((tl.v * (DMAX + DUR) - d) / DUR))
          k = tl.ph === 0 ? e : 1 - e
        }
        if (tl.s === 0 && intro < 1) k = Math.min(k, ease(clamp01((intro * (DMAX + DUR) - d) / DUR)))
        sumK += k
        kind = S.KD[i]
        if (kind === 2) { nFlame++; flameK += k }
        if (k > 0) {
          let tx, ty, tz, nx = S.NX[i], ny = S.NY[i], nz = S.NZ[i], tr, tg, tb, ta = S.TA[i]
          if (kind === 2) {
            const u = (nz + t * (reduced ? 0.4 : 1.5)) % 1
            const rad = 0.13 * ny * Math.pow(1 - u, 0.55) + 0.012
            const ang = nx + t * 2
            tx = Math.cos(ang) * rad
            tz = Math.sin(ang) * rad
            ty = -1.17 + LIFT - u * (0.8 + 0.1 * Math.sin(t * 9 + PH[i]))
            if (u < 0.22) { const m = u / 0.22; tr = 255; tg = 246 - 56 * m; tb = 210 - 140 * m }
            else if (u < 0.6) { const m = (u - 0.22) / 0.38; tr = 255; tg = 190 - 80 * m; tb = 70 - 30 * m }
            else { const m = (u - 0.6) / 0.4; tr = 255 - 60 * m; tg = 110 - 70 * m; tb = 40 + 20 * m }
            ta = (1 - u) * 0.9
            tx *= fit; ty *= fit; tz *= fit
          } else {
            tx = S.TX[i]; ty = S.TY[i]; tz = S.TZ[i]
            if (kind === 7) {
              const x1 = tx * cw + tz * sw, z1 = -tx * sw + tz * cw
              tx = x1 * cY + z1 * sY; tz = -x1 * sY + z1 * cY
              const n1 = nx * cw + nz * sw, m1 = -nx * sw + nz * cw
              nx = n1 * cY + m1 * sY; nz = -n1 * sY + m1 * cY
            } else if (kind >= 4) {
              // Земля вращается вокруг своей наклонённой оси, независимо от облёта камеры
              const al = kind === 5 ? spin * 1.12 : spin, ca = Math.cos(al), sa = Math.sin(al)
              let x1 = tx * ca + tz * sa, z1 = -tx * sa + tz * ca
              let x2 = x1 * cT - ty * sT, y2 = x1 * sT + ty * cT
              tx = x2 * cY + z1 * sY; tz = -x2 * sY + z1 * cY; ty = y2
              x1 = nx * ca + nz * sa; z1 = -nx * sa + nz * ca
              x2 = x1 * cT - ny * sT; y2 = x1 * sT + ny * cT
              nx = x2 * cY + z1 * sY; nz = -x2 * sY + z1 * cY; ny = y2
            } else if (!reduced) {
              tx += Math.sin(t * 3 + PH[i]) * 0.004
              tz += Math.cos(t * 3 + PH[i]) * 0.004
            }
            tx *= fit; ty *= fit; tz *= fit
            const rnx = nx * cY - nz * sY
            const nz0 = nx * sY + nz * cY
            const rny = ny * cX - nz0 * sX
            const rnz = ny * sX + nz0 * cX
            const dot = rnx * Lx + rny * Ly + rnz * Lz
            const dp = dot > 0 ? dot : 0
            let shade
            if (kind === 0) shade = 0.24 + 0.76 * dp + Math.pow(dp, 14) * 0.5
            else if (kind === 1) shade = 0.3 + 0.7 * Math.abs(dot)
            else if (kind === 7) shade = 0.7 + 0.3 * Math.abs(dot) + Math.pow(dp, 18) * 0.35
            else if (kind === 6) shade = 0.18 + 0.82 * dp + Math.pow(dp, 24) * 0.7
            else if (kind === 5) shade = 0.16 + 0.84 * dp
            else shade = 0.18 + 0.82 * dp
            tr = Math.min(255, S.TR[i] * shade); tg = Math.min(255, S.TG[i] * shade); tb = Math.min(255, S.TB[i] * shade)
          }
          x += (tx - x) * k; y += (ty - y) * k; z += (tz - z) * k
          r += (tr - r) * k; g += (tg - g) * k; b += (tb - b) * k
          a += (ta - a) * k; s += (S.ST[i] - s) * k
        }
      }

      const x1 = x * cY - z * sY
      const z1 = x * sY + z * cY
      const y1 = y * cX - z1 * sX
      const z2 = y * sX + z1 * cX
      const depth = D - z2
      if (depth < 0.4) { PA[i] = 0; PZ[i] = -99; FL[i] = 0; continue }
      const sc = F / depth
      // свободные точки — на весь экран, фигура — со смещённым центром
      const cxS = W / 2 + (centerX - W / 2) * (i < M ? k : 0)
      PX[i] = cxS + x1 * sc
      PY[i] = cyS - y1 * sc
      PZ[i] = z2
      PS[i] = (s * D) / depth
      PA[i] = a * dim * Math.min(1, 0.3 + 3.4 / depth)
      PR[i] = r; PG[i] = g; PB[i] = b
      FL[i] = kind === 2 && k > 0.02 ? 1 : 0
    }

    order.sort((m, n) => PZ[m] - PZ[n])

    ctx.globalCompositeOperation = 'source-over'
    ctx.clearRect(0, 0, W, H)

    const meanK = sumK / M

    if (tl.s === FIGURES - 1 && meanK > 0.01) {
      const R = (fit * F) / D
      const halo = ctx.createRadialGradient(centerX, cyS, R * 0.9, centerX, cyS, R * 1.28)
      halo.addColorStop(0, 'rgba(80,160,255,0)')
      halo.addColorStop(0.3, `rgba(90,170,255,${0.3 * meanK * dim})`)
      halo.addColorStop(1, 'rgba(60,120,255,0)')
      ctx.fillStyle = halo
      ctx.fillRect(centerX - R * 1.3, cyS - R * 1.3, R * 2.6, R * 2.6)
    }

    for (let j = 0; j < N; j++) {
      const i = order[j]
      if (FL[i] || PA[i] < 0.01) continue
      ctx.fillStyle = `rgba(${PR[i]},${PG[i]},${PB[i]},${PA[i].toFixed(3)})`
      const sz = PS[i]
      if (sz < 1.7) ctx.fillRect(PX[i] - sz / 2, PY[i] - sz / 2, sz, sz)
      else {
        ctx.beginPath()
        ctx.arc(PX[i], PY[i], sz / 2, 0, TAU)
        ctx.fill()
      }
    }

    const fk = nFlame ? flameK / nFlame : 0
    if (fk > 0.01) {
      ctx.globalCompositeOperation = 'lighter'
      const ny = (-1.25 + LIFT) * fit
      const y1 = ny * cX, z2 = ny * sX
      const sc = F / (D - z2)
      const gy = cyS - y1 * sc, gr = 0.5 * fit * sc
      const gl = ctx.createRadialGradient(centerX, gy, 0, centerX, gy, gr)
      const flick = reduced ? 1 : 0.85 + 0.15 * Math.sin(t * 13)
      gl.addColorStop(0, `rgba(255,170,70,${0.42 * fk * flick * dim})`)
      gl.addColorStop(1, 'rgba(255,80,40,0)')
      ctx.fillStyle = gl
      ctx.fillRect(centerX - gr, gy - gr, gr * 2, gr * 2)
      for (let i = 0; i < M; i++) {
        if (!FL[i]) continue
        ctx.fillStyle = `rgba(${PR[i]},${PG[i]},${PB[i]},${PA[i].toFixed(3)})`
        ctx.beginPath()
        ctx.arc(PX[i], PY[i], PS[i] / 2, 0, TAU)
        ctx.fill()
      }
      ctx.globalCompositeOperation = 'source-over'
    }
  }
  raf = requestAnimationFrame(frame)

  return () => {
    cancelAnimationFrame(raf)
    window.removeEventListener('resize', resize)
    window.removeEventListener('pointermove', onPointer)
  }
}
