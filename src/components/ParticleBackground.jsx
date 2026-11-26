import { useEffect, useRef, useState } from 'react'
import { video } from '../config.js'

const clamp = (v) => Math.min(Math.max(v, 0), 1)

// Прогресс 0..1: от верха страницы до момента, когда раздел контактов
// поднимается к середине экрана — к этому времени собирается Земля.
function scrollProgress() {
  const end = document.getElementById(video.scrubUntil)
  const endY = end
    ? end.getBoundingClientRect().top + window.scrollY - window.innerHeight * video.scrubEndOffset
    : document.documentElement.scrollHeight - window.innerHeight
  return clamp(window.scrollY / Math.max(endY, 1))
}

// Фон из точек: ракета → космонавт → МКС → Земля. Сцена грузится отдельным чанком
// только в браузере, поэтому пререндер получает лишь градиентную подложку.
export default function ParticleBackground() {
  const canvas = useRef(null)
  const [ready, setReady] = useState(false)

  useEffect(() => {
    const mobile = window.matchMedia('(max-width: 768px)').matches
    if (mobile && !video.enableOnMobile) return
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    let stop = null
    let cancelled = false
    import('../background/particleScene.js').then(({ createParticleScene }) => {
      if (cancelled || !canvas.current) return
      stop = createParticleScene(canvas.current, { progress: scrollProgress, reduced })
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
