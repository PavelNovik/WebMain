// Эмблема N314: разомкнутое кольцо, буква N и «3.14» (контуры — из public/brand/logo-icon.svg).
// Встроена в разметку, чтобы кольцо брало фирменный градиент, а буквы — цвет текста.
import { useId } from 'react'

export default function Logo({ className = '' }) {
  const ring = `logo-ring${useId().replace(/:/g, '')}`
  return (
    <svg className={`logo__emblem ${className}`} viewBox="40 56 400 400" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id={ring} x1="0" y1="0" x2="1" y2="1">
          {/* --ring-a/--ring-b задаёт Header.jsx по прокрутке */}
          <stop offset="0" style={{ stopColor: 'var(--ring-a, var(--accent))' }} />
          <stop offset="1" style={{ stopColor: 'var(--ring-b, var(--accent-2))' }} />
        </linearGradient>
      </defs>
      <path
        d="M 406.7 178.2 A 184 184 0 1 0 406.7 333.8"
        fill="none"
        stroke={`url(#${ring})`}
        strokeWidth="30"
      />
      <path d="M 146 334 V 178 H 176 L 266 290 V 178 H 296 V 334 H 266 L 176 222 V 334 Z" fill="currentColor" />
      <text x="318" y="276" fill="currentColor" fontWeight="800" fontSize="62" letterSpacing="-1" style={{ fontFamily: 'var(--font)' }}>
        3.14
      </text>
    </svg>
  )
}
