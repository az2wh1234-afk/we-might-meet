import { silhouettes } from '../content/site.js'
import { asset } from '../lib/hooks.js'

/**
 * The two original forms in one shared coordinate space.
 * Their horizontal separation is driven by the CSS variable --p
 * (0 = apart, 1 = together) set on any ancestor. Without --p the
 * forms are shown together, revealing the negative space.
 *
 * show: 'both' | 'A' | 'B'
 */
export default function Encounter({ show = 'both', className = '', apart = silhouettes.apart, decorative = true }) {
  const forms = show === 'both' ? ['A', 'B'] : [show]
  const boxes = forms.map((k) => silhouettes[k].box)
  const minX = Math.min(...boxes.map((b) => b.x))
  const minY = Math.min(...boxes.map((b) => b.y))
  const maxX = Math.max(...boxes.map((b) => b.x + b.w))
  const maxY = Math.max(...boxes.map((b) => b.y + b.h))
  const W = maxX - minX
  const H = maxY - minY

  return (
    <div
      className={`encounter ${className}`}
      style={{ aspectRatio: `${W} / ${H}`, '--apart': apart }}
      role={decorative ? undefined : 'img'}
      aria-hidden={decorative ? 'true' : undefined}
      aria-label={decorative ? undefined : forms.map((k) => silhouettes[k].label).join(' and ')}
    >
      {forms.map((k) => {
        const b = silhouettes[k].box
        return (
          <img
            key={k}
            className={`encounter__form encounter__form--${k}`}
            src={asset(silhouettes[k].src)}
            alt=""
            draggable="false"
            style={{
              left: `${((b.x - minX) / W) * 100}%`,
              top: `${((b.y - minY) / H) * 100}%`,
              width: `${(b.w / W) * 100}%`,
              height: `${(b.h / H) * 100}%`,
            }}
          />
        )
      })}
    </div>
  )
}

/** A single form as a small identifier (Sound page, labels). */
export function FormMark({ form, className = '' }) {
  if (form === 'AB') return <Encounter show="both" className={`form-mark ${className}`} />
  return <Encounter show={form} className={`form-mark ${className}`} />
}
