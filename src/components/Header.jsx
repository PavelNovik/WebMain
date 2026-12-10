import { useEffect, useRef, useState } from 'react'
import { navIds, studio } from '../config.js'
import { useLang } from '../i18n/index.jsx'
import LangSwitcher from './LangSwitcher.jsx'
import Logo from './Logo.jsx'

// Фирменная палитра по кругу: фиолетовый → бирюзовый → розовый → снова фиолетовый
const RING = [
  [124, 92, 255],
  [34, 211, 238],
  [255, 79, 163],
]
// Цвет кольца для доли прокрутки t (берётся по модулю 1, переходы плавные)
function ringColor(t) {
  const x = (((t % 1) + 1) % 1) * RING.length
  const i = Math.floor(x)
  const a = RING[i]
  const b = RING[(i + 1) % RING.length]
  const f = x - i
  const k = f * f * (3 - 2 * f)
  return `rgb(${a.map((v, j) => Math.round(v + (b[j] - v) * k)).join(' ')})`
}

export default function Header() {
  const { t } = useLang()
  const [open, setOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const burger = useRef(null)

  const [active, setActive] = useState(null)

  useEffect(() => {
    let raf = 0
    const update = () => {
      raf = 0
      const y = window.scrollY
      setScrolled(y > 20)
      // доля прокрученной страницы — для полосы прогресса под шапкой
      const max = document.documentElement.scrollHeight - window.innerHeight
      const p = max > 0 ? Math.min(y / max, 1) : 0
      const root = document.documentElement.style
      root.setProperty('--progress', p.toFixed(4))
      // цвета кольца логотипа плывут по фирменной палитре вместе с прокруткой
      root.setProperty('--ring-a', ringColor(p))
      root.setProperty('--ring-b', ringColor(p + 1 / 3))
      // Активен последний раздел, чей верх поднялся выше линии на трети экрана.
      // У самого низа страницы — последний пункт (контакты могут не дотянуться до линии).
      const line = y + window.innerHeight * 0.35
      const atBottom = y + window.innerHeight >= document.documentElement.scrollHeight - 4
      let current = null
      for (const id of navIds) {
        const el = document.getElementById(id)
        if (el && el.getBoundingClientRect().top + y <= line) current = id
      }
      setActive(atBottom ? navIds[navIds.length - 1] : current)
    }
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update)
    }
    update()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll)
    window.addEventListener('load', onScroll) // высота страницы меняется после загрузки картинок
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
      window.removeEventListener('load', onScroll)
    }
  }, [])

  // Мобильное меню: блокируем прокрутку, закрываем по Esc и возвращаем фокус на кнопку
  useEffect(() => {
    document.body.style.overflow = open ? 'hidden' : ''
    if (!open) return
    const onKey = (e) => {
      if (e.key === 'Escape') {
        setOpen(false)
        burger.current?.focus()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open])

  useEffect(() => {
    const mq = window.matchMedia('(min-width: 1101px)')
    const onChange = () => mq.matches && setOpen(false)
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [])

  const close = () => setOpen(false)

  return (
    <header className={`header ${scrolled ? 'is-scrolled' : ''} ${open ? 'is-open' : ''}`}>
      <div className="header__progress" aria-hidden="true" />
      <div className="container header__inner">
        <a href="#top" className="logo" onClick={close} aria-label={`${studio.name} — ${t.nav.home}`}>
          <Logo />
          <span aria-hidden="true">{studio.name}</span>
        </a>
        <nav className="nav" id="site-nav" aria-label={t.nav.label}>
          <ul className="nav__list">
            {navIds.map((id, i) => (
              <li key={id}>
                <a
                  href={`#${id}`}
                  onClick={close}
                  className={active === id ? 'is-active' : undefined}
                  aria-current={active === id ? 'location' : undefined}
                >
                  {t.nav.items[i]}
                </a>
              </li>
            ))}
          </ul>
          <a href="#contact" className="btn btn--small nav__cta" onClick={close}>
            {t.nav.cta}
          </a>
        </nav>
        <div className="header__tools">
          <LangSwitcher />
          <button
            ref={burger}
            type="button"
            className="burger"
            aria-label={open ? t.nav.menuClose : t.nav.menuOpen}
            aria-expanded={open}
            aria-controls="site-nav"
            onClick={() => setOpen((v) => !v)}
          >
            <span />
            <span />
          </button>
        </div>
      </div>
    </header>
  )
}
