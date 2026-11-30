import { useEffect } from 'react'
import { stages } from '../config.js'

// Цвет этапа (--stage) плавно перетекает от раздела к разделу вслед за фоном-деревом.
// Смешиваем в OKLCH: переход «оранжевый → синий» идёт через насыщенные цвета, а не через серый.

const srgbToLinear = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)
const linearToSrgb = (c) => (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055)

function hexToOklch(hex) {
  const n = parseInt(hex.slice(1), 16)
  const [r, g, b] = [n >> 16, (n >> 8) & 255, n & 255].map((v) => srgbToLinear(v / 255))
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b)
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b)
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b)
  const L = 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s
  const A = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s
  const B = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s
  return [L, Math.hypot(A, B), Math.atan2(B, A)]
}

function oklchToRgb([L, C, h]) {
  const A = C * Math.cos(h)
  const B = C * Math.sin(h)
  const l = (L + 0.3963377774 * A + 0.2158037573 * B) ** 3
  const m = (L - 0.1055613458 * A - 0.0638541728 * B) ** 3
  const s = (L - 0.0894841775 * A - 1.291485548 * B) ** 3
  return [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ].map((v) => Math.round(Math.min(Math.max(linearToSrgb(v), 0), 1) * 255))
}

function mixOklch(a, b, t) {
  // у серого оттенок не определён — берём оттенок второго цвета
  if (a[1] < 0.002) a = [a[0], a[1], b[2]]
  let dh = b[2] - a[2]
  if (dh > Math.PI) dh -= 2 * Math.PI
  if (dh < -Math.PI) dh += 2 * Math.PI
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + dh * t]
}

const smooth = (t) => t * t * (3 - 2 * t)
const BG = hexToOklch('#101010')

export function useScrollAccent() {
  useEffect(() => {
    const root = document.documentElement
    const meta = document.querySelector('meta[name="theme-color"]')
    const colors = stages.map((s) => hexToOklch(s.color))
    let raf = 0
    let last = ''

    const tick = () => {
      raf = 0
      const y = window.scrollY
      const mid = window.innerHeight * 0.5
      // этап «включается», когда верх его раздела доходит до середины экрана
      const at = stages.map((s, i) => {
        const el = i === 0 ? null : document.getElementById(s.section)
        return el ? el.getBoundingClientRect().top + y - mid : 0
      })
      let color = colors[colors.length - 1]
      for (let i = 0; i < at.length - 1; i++) {
        if (y < at[i + 1]) {
          const t = Math.min(Math.max((y - at[i]) / Math.max(at[i + 1] - at[i], 1), 0), 1)
          color = mixOklch(colors[i], colors[i + 1], smooth(t))
          break
        }
      }
      const max = document.documentElement.scrollHeight - window.innerHeight
      root.style.setProperty('--progress', (max > 0 ? y / max : 0).toFixed(4))

      const [r, g, b] = oklchToRgb(color)
      const css = `rgb(${r} ${g} ${b})`
      if (css === last) return
      last = css
      root.style.setProperty('--stage', css)
      // цвет панелей браузера (Chrome на Android): тёмный фон с лёгким оттенком этапа
      if (meta) {
        const [tr, tg, tb] = oklchToRgb(mixOklch(BG, color, 0.16))
        meta.setAttribute('content', `#${((1 << 24) | (tr << 16) | (tg << 8) | tb).toString(16).slice(1)}`)
      }
    }
    const schedule = () => {
      if (!raf) raf = requestAnimationFrame(tick)
    }
    tick()
    window.addEventListener('scroll', schedule, { passive: true })
    window.addEventListener('resize', schedule)
    window.addEventListener('load', schedule)
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('scroll', schedule)
      window.removeEventListener('resize', schedule)
      window.removeEventListener('load', schedule)
    }
  }, [])
}
