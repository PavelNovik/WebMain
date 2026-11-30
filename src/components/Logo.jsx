import { useId } from 'react'

// Знак «Infinity N»: лента, которая складывается в букву N и в знак бесконечности.
// Буква N — постоянный фирменный градиент; обратная диагональ петли окрашена
// цветом этапа (--stage) и меняется при прокрутке. Форма знака не меняется никогда.
export const MARK_N =
  'M14 44V20C14 13 19 11 22 16L42 48C45 53 50 51 50 44V20'
export const MARK_LOOP = 'M50 20C50 13 45 11 42 16L22 48C19 53 14 51 14 44'

export function LogoMark({ className = '' }) {
  const id = useId()
  return (
    <svg className={`logo-mark ${className}`} viewBox="0 0 64 64" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id={`${id}g`} x1="14" y1="12" x2="50" y2="52" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="var(--accent)" />
          <stop offset="1" stopColor="var(--accent-2)" />
        </linearGradient>
        {/* просвет в петле там, где её пересекает N — лента «проходит под» буквой */}
        <mask id={`${id}m`} maskUnits="userSpaceOnUse" x="0" y="0" width="64" height="64">
          <rect width="64" height="64" fill="#fff" />
          <path d="M27 24L37 40" stroke="#000" strokeWidth="13" />
        </mask>
      </defs>
      <path className="logo-mark__loop" d={MARK_LOOP} mask={`url(#${id}m)`} />
      <path className="logo-mark__n" d={MARK_N} stroke={`url(#${id}g)`} />
    </svg>
  )
}

// Знак + надпись. Текст надписи скрыт от скринридеров — подпись даёт aria-label ссылки.
export default function Logo() {
  return (
    <>
      <LogoMark />
      <span className="logo__word" aria-hidden="true">
        <span className="logo__name">N314</span>
        <span className="logo__sub">Studio</span>
      </span>
    </>
  )
}
