import { useEffect, useRef, useState } from 'react'
import { background } from '../config.js'

const clamp = (v) => Math.min(Math.max(v, 0), 1)

// Положение прокрутки, при котором раздел id пройден на долю frac
function anchorY([id, frac]) {
  const el = document.getElementById(id)
  if (!el) return null
  return el.getBoundingClientRect().top + window.scrollY + el.offsetHeight * frac
}

// Сопоставление «прокрутка → сценарий» по ключевым точкам из config.background:
// между точками — линейно, поэтому каждая фигура собирается и держится на своих разделах.
function makeProgress(story) {
  let points = []
  const measure = () => {
    const pts = [[0, 0], [0, story.start]]
    background.figures.forEach((f, i) => {
      const a = anchorY(f.assembled)
      const r = anchorY(f.released)
      if (a !== null) pts.push([a, story.assembled[i]])
      if (r !== null) pts.push([r, story.released[i]])
    })
    // точки должны идти по возрастанию прокрутки; выпавшие из порядка пропускаем
    points = []
    for (const p of pts) if (!points.length || p[0] >= points[points.length - 1][0]) points.push(p)
  }
  measure()
  let lastMeasure = performance.now()

  return () => {
    // разметка может меняться (шрифты, картинки, ресайз) — перемеряем раз в секунду
    const now = performance.now()
    if (now - lastMeasure > 1000) {
      measure()
      lastMeasure = now
    }
    const y = window.scrollY
    if (y <= points[0][0]) return points[0][1]
    for (let i = 1; i < points.length; i++) {
      const [y1, s1] = points[i]
      if (y <= y1) {
        const [y0, s0] = points[i - 1]
        return y1 > y0 ? s0 + ((s1 - s0) * (y - y0)) / (y1 - y0) : s1
      }
    }
    return clamp(points[points.length - 1][1])
  }
}

// Фон из точек: ракета → космонавт → МКС → Земля. Сцена грузится отдельным чанком
// только в браузере, поэтому пререндер получает лишь градиентную подложку.
export default function ParticleBackground() {
  const canvas = useRef(null)
  const [ready, setReady] = useState(false)

  useEffect(() => {
    const mobile = window.matchMedia('(max-width: 768px)').matches
    if (mobile && !background.enableOnMobile) return
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    let stop = null
    let cancelled = false
    import('../background/particleScene.js').then(({ createParticleScene, STORY }) => {
      if (cancelled || !canvas.current) return
      stop = createParticleScene(canvas.current, { progress: makeProgress(STORY), reduced })
      setReady(true)
    })
    return () => {
      cancelled = true
      if (stop) stop()
    }
  }, [])

  return (
    <div className="bg bg--particles" aria-hidden="true">
      <div className="bg__fallback" />
      <canvas ref={canvas} className={`bg__particles ${ready ? 'is-ready' : ''}`} />
      <div className="bg__overlay" />
      <div className="bg__grain" />
    </div>
  )
}
