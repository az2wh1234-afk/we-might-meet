/**
 * The interactive urban archive: map + editorial grid + content modules.
 *
 * Layers (bottom → top):
 *   1. geographic tiles (greyscale, + colour version)   MapLayer
 *   2. optional installation marker                     MapLayer
 *   3. editorial grid lines                             here
 *   4. documentation modules + the PROVIDENCE trigger   here
 *
 * Two states:
 *   at rest   — black and white; modules folded into the centre, hidden
 *   activated — hovering / focusing / tapping PROVIDENCE recolours the
 *               whole map in the palette while the modules expand
 *               outward from the centre, as one coordinated event.
 * PROVIDENCE is also the entry to the Providence — 2026 documentation:
 *   mouse: hover opens the map, click opens the documentation
 *   touch: first tap opens the map, second tap opens the documentation
 *   keyboard: focus opens the map, Enter opens the documentation
 * The map returns to rest when the mouse leaves the map window, when
 * keyboard focus leaves it, on Escape, or when it scrolls out of view.
 */
import { useCallback, useEffect, useRef, useState } from 'react'
import { installation, map, mapModules, palette } from '../content/site.js'
import { asset, showPlaceholders, useReveal } from '../lib/hooks.js'
import { Link, useRouter } from '../lib/router.jsx'
import { FormMark } from './Encounter.jsx'
import MapLayer from './MapLayer.jsx'

function useIsDesktop(query = '(min-width: 900px)') {
  const [m, setM] = useState(() => typeof window !== 'undefined' && window.matchMedia(query).matches)
  useEffect(() => {
    const mq = window.matchMedia(query)
    const on = () => setM(mq.matches)
    mq.addEventListener('change', on)
    return () => mq.removeEventListener('change', on)
  }, [query])
  return m
}

const colour = (key) => palette[key] ?? key

function ModuleBody({ m }) {
  if (m.kind === 'type') {
    return (
      <span className={`mod__type ${m.size === 'xl' ? 'mod__type--xl' : ''}`}>
        {m.lines.map((l) => (
          <span key={l}>{l}</span>
        ))}
      </span>
    )
  }
  if (m.kind === 'cta') return <span className="mod__cta">{m.text}</span>
  if (m.kind === 'forms') {
    return (
      <span className="mod__forms">
        <FormMark form={m.form} />
      </span>
    )
  }
  // image / video
  if (m.placeholder || !m.image) {
    return (
      <span className="mod__placeholder">
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          <line x1="0" y1="0" x2="100" y2="100" vectorEffect="non-scaling-stroke" />
          <line x1="100" y1="0" x2="0" y2="100" vectorEffect="non-scaling-stroke" />
        </svg>
        <span className="mod__placeholder-label">Placeholder</span>
        {m.kind === 'video' && <span className="mod__play" aria-hidden="true" />}
      </span>
    )
  }
  return (
    <>
      <img className="mod__img" src={asset(m.image)} alt="" loading="lazy" decoding="async" style={{ objectPosition: m.focus }} />
      {m.kind === 'video' && <span className="mod__play" aria-hidden="true" />}
    </>
  )
}

/** Grid placement + the offset from the map centre (in cells) used for the fold. */
function place(p, g) {
  const cx = p.col - 1 + p.w / 2
  const cy = p.row - 1 + p.h / 2
  return {
    gridColumn: `${p.col} / span ${p.w}`,
    gridRow: `${p.row} / span ${p.h}`,
    '--dx': (g.cols / 2 - cx).toFixed(3),
    '--dy': (g.rows / 2 - cy).toFixed(3),
  }
}

export default function MapArchive() {
  const desktop = useIsDesktop()
  const g = desktop ? map.grid.desktop : map.grid.mobile
  // tiles still waiting for media appear in development only
  const modules = mapModules.filter((m) => m.status !== 'hidden' && (!m.placeholder || m.image || showPlaceholders))
  const trigger = map.trigger
  const tp = (desktop ? trigger.desktop : trigger.mobile) ?? trigger.desktop
  const markers =
    installation.showOnMap && installation.lat != null && installation.lng != null
      ? [{ id: 'installation', lat: installation.lat, lng: installation.lng, label: installation.mapLabel }]
      : []

  const [active, setActive] = useState(false)
  const root = useRef(null)
  const hovering = useRef(false)
  const silentFocus = useRef(false)
  const { navigate } = useRouter()
  // PROVIDENCE: the first touch only opens the map; after that it is a link.
  const touchArmed = useRef(false)
  const triggerRef = useRef(null)
  useReveal(triggerRef, { threshold: 0.6 })
  const activate = useCallback(() => setActive(true), [])

  // back to rest when the map scrolls out of view
  useEffect(() => {
    const el = root.current
    if (!el) return
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) setActive(false)
    }, { threshold: 0.05 })
    io.observe(el)
    return () => io.disconnect()
  }, [])

  const gridStyle = {
    gridTemplateColumns: `repeat(${g.cols}, minmax(0, 1fr))`,
    gridTemplateRows: `repeat(${g.rows}, minmax(0, 1fr))`,
  }
  const vars = {
    '--grid-active': colour(map.gridColorActive),
    ...Object.fromEntries(Object.entries(palette).map(([k, v]) => [`--c-${k}`, v])),
  }

  return (
    <section
      ref={root}
      className={`archive ${active ? 'is-active' : ''}`}
      style={vars}
      aria-labelledby="archive-title"
      onBlur={(e) => {
        if (!root.current.contains(e.relatedTarget) && !hovering.current) setActive(false)
      }}
      onKeyDown={(e) => {
        if (e.key === 'Escape' && active) {
          setActive(false)
          silentFocus.current = true
          root.current.querySelector('.trigger')?.focus()
          silentFocus.current = false
        }
      }}
    >
      <h2 id="archive-title" className="visually-hidden">Providence: map and archive</h2>
      <div className={`archive__frame ${desktop ? 'is-desktop' : 'is-mobile'}`} style={{ '--cols': g.cols }}>
        <MapLayer
          config={map}
          palette={palette}
          active={active}
          markers={markers}
          label="Map of Providence, Rhode Island"
          aspect={`${g.cols} / ${g.rows}`}
          caption={map.caption}
          frameProps={{
            onPointerEnter: () => (hovering.current = true),
            // leaving the map window with the mouse always returns it to black and white
            onPointerLeave: (e) => {
              hovering.current = false
              if (e.pointerType !== 'mouse') return
              setActive(false)
              if (root.current.contains(document.activeElement)) document.activeElement.blur()
            },
          }}
        >
          {/* 3 — grid lines */}
          <div className="archive__grid" style={gridStyle} aria-hidden="true">
            {Array.from({ length: g.cols * g.rows }, (_, i) => (
              <span key={i} />
            ))}
          </div>

          {/* the word that opens the map */}
          <div className="archive__trigger-layer" style={gridStyle}>
            <button
              ref={triggerRef}
              type="button"
              className="trigger"
              style={{ gridColumn: `${tp.col} / span ${tp.w}`, gridRow: `${tp.row} / span ${tp.h}`, '--mod-colour': colour(trigger.color) }}
              aria-expanded={active}
              aria-label={`${trigger.word}, ${trigger.lines.join(', ')}. Opens the map; activate again for the Providence documentation.`}
              onPointerEnter={(e) => e.pointerType === 'mouse' && activate()}
              onPointerDown={(e) => {
                // remember whether the map was already open when this touch began
                touchArmed.current = e.pointerType !== 'mouse' && !active
              }}
              onFocus={(e) => {
                // keyboard focus opens the map; a tap's focus is handled by onClick
                if (!silentFocus.current && e.target.matches(':focus-visible')) activate()
              }}
              onClick={() => {
                if (touchArmed.current || !active) {
                  touchArmed.current = false
                  activate()
                  return
                }
                navigate(trigger.href)
              }}
            >
              {/* each line rises from below inside its own mask */}
              <span className="trigger__word mask"><span className="mask__in">{trigger.word}</span></span>
              <span className="trigger__lines">
                {trigger.lines.map((l, i) => (
                  <span key={l} className="mask"><span className="mask__in" style={{ '--i': i + 1 }}>{l}</span></span>
                ))}
              </span>
            </button>
          </div>
          {/* 4 — modules, folded into the centre until activated */}
          <ul className="archive__modules" style={gridStyle} inert={!active} aria-hidden={!active}>
            {modules.map((m) => {
              const p = (desktop ? m.desktop : m.mobile) ?? m.desktop
              return (
                <li
                  key={m.id}
                  className={`mod mod--${m.kind} ${m.placeholder && !m.image ? 'mod--placeholder' : ''}`}
                  style={{ ...place(p, g), '--mod-colour': m.color ? colour(m.color) : 'transparent' }}
                >
                  <Link to={m.href} className="mod__link">
                    <ModuleBody m={m} />
                    <span className="mod__label">
                      <span className="mod__cat">{m.category}</span>
                      <span className="mod__title">{m.title}</span>
                      <span className="mod__arrow" aria-hidden="true">→</span>
                    </span>
                  </Link>
                </li>
              )
            })}
          </ul>

        </MapLayer>
      </div>
    </section>
  )
}
