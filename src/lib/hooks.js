import { useEffect, useState } from 'react'

/** Resolve a path inside /public against the deployment base URL. */
export function asset(path) {
  if (!path) return ''
  if (/^((https?:)?\/\/|data:|blob:)/.test(path)) return path
  const base = import.meta.env.BASE_URL || '/'
  return base + path.replace(/^\//, '')
}

export function useReducedMotion() {
  const query = '(prefers-reduced-motion: reduce)'
  const [reduced, setReduced] = useState(
    () => typeof window !== 'undefined' && window.matchMedia(query).matches,
  )
  useEffect(() => {
    const mq = window.matchMedia(query)
    const on = () => setReduced(mq.matches)
    mq.addEventListener('change', on)
    return () => mq.removeEventListener('change', on)
  }, [])
  return reduced
}

/**
 * Progress (0–1) of `ref` entering the viewport, written to the CSS
 * variable --p on the element (no React re-render per frame).
 * 0 when its top meets the bottom of the viewport, 1 when its top has
 * travelled `span` of the viewport height. Disabled → always 1.
 */
export function useEnterProgress(ref, { disabled = false, span = 0.8, untilCentered = false } = {}) {
  useEffect(() => {
    const el = ref.current
    if (!el) return
    if (disabled) {
      el.style.setProperty('--p', '1')
      return
    }
    let frame = 0
    const update = () => {
      frame = 0
      const vh = window.innerHeight
      const r = el.getBoundingClientRect()
      // untilCentered: 1 exactly when the element sits in the middle of the screen
      const travel = untilCentered ? Math.max(1, (vh + r.height) / 2) : vh * span
      const raw = Math.min(1, Math.max(0, (vh - r.top) / travel))
      // centred mode: even ease-in-out, so the motion spans the whole approach;
      // otherwise ease-out (slows as the forms meet)
      const p = untilCentered ? raw * raw * (3 - 2 * raw) : 1 - Math.pow(1 - raw, 3)
      el.style.setProperty('--p', p.toFixed(4))
    }
    const request = () => {
      if (!frame) frame = requestAnimationFrame(update)
    }
    update()
    window.addEventListener('scroll', request, { passive: true })
    window.addEventListener('resize', request)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('scroll', request)
      window.removeEventListener('resize', request)
    }
  }, [ref, disabled, span, untilCentered])
}

/**
 * Adds `is-revealed` to the element when it scrolls into view.
 * It is removed again only when the element drops back below the
 * viewport, so the rise replays on the next scroll down.
 */
export function useReveal(ref, { threshold = 0.35 } = {}) {
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) el.classList.add('is-revealed')
        else if (e.boundingClientRect.top > 0) el.classList.remove('is-revealed')
      },
      { threshold },
    )
    io.observe(el)
    return () => io.disconnect()
  }, [ref, threshold])
}

export function useDocumentTitle(title) {
  useEffect(() => {
    document.title = title ? `${title} — We might meet…` : 'We might meet…'
  }, [title])
}

/**
 * Placeholders for content that has not been provided yet are shown
 * in development only (`npm run dev`). The published build hides
 * empty sections. (A static preview can opt in with
 * window.__SHOW_PLACEHOLDERS__ = true.)
 */
export const showPlaceholders =
  Boolean(import.meta.env.DEV) || (typeof window !== 'undefined' && window.__SHOW_PLACEHOLDERS__ === true)

/** True when a value counts as "provided". */
export const has = (v) => (Array.isArray(v) ? v.length > 0 : v !== null && v !== undefined && v !== '')
