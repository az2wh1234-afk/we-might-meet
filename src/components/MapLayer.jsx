/**
 * Geographic layer: a minimal raster tile map (no dependency).
 *
 * Deliberately limited, so it does not behave like a navigation app:
 * - drag to pan with a mouse or pen; touch dragging is left to page scroll
 * - zoom only with the + / − buttons or the keyboard (no wheel hijacking)
 * - panning is clamped to `bounds`
 *
 * Children are rendered above the tiles but inside the map frame
 * (the editorial grid and modules live there, see MapArchive).
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'

const TILE = 256
const clamp = (v, a, b) => Math.min(b, Math.max(a, v))

function project(lat, lng, z) {
  const s = TILE * 2 ** z
  const sin = Math.sin((lat * Math.PI) / 180)
  return {
    x: ((lng + 180) / 360) * s,
    y: (0.5 - Math.log((1 + sin) / (1 - sin)) / (4 * Math.PI)) * s,
  }
}
function unproject(x, y, z) {
  const s = TILE * 2 ** z
  const lng = (x / s) * 360 - 180
  const n = Math.PI - (2 * Math.PI * y) / s
  const lat = (180 / Math.PI) * Math.atan(0.5 * (Math.exp(n) - Math.exp(-n)))
  return { lat, lng }
}

/**
 * Builds the colour-mapping tables for the activated map: brightness is
 * split into bands and each band becomes one flat palette colour
 * (a posterised "gradient map", not a gradient).
 */
function bandTables(bands, palette) {
  const N = 128
  const hex = (c) => palette[c] ?? c
  const rgb = (h) => [1, 3, 5].map((i) => parseInt(hex(h).slice(i, i + 2), 16) / 255)
  const r = [], g = [], b = []
  for (let i = 0; i < N; i++) {
    const l = i / (N - 1)
    const band = bands.find((x) => l <= x.upTo) ?? bands[bands.length - 1]
    const [cr, cg, cb] = rgb(band.color)
    r.push(cr.toFixed(4)); g.push(cg.toFixed(4)); b.push(cb.toFixed(4))
  }
  return { r: r.join(' '), g: g.join(' '), b: b.join(' ') }
}

function tileUrl(tiles, z, x, y, retina) {
  const subs = tiles.subdomains ?? []
  const s = subs.length ? subs[Math.abs(x + y) % subs.length] : ''
  return tiles.url
    .replace('{s}', s)
    .replace('{z}', z)
    .replace('{x}', x)
    .replace('{y}', y)
    .replace('{r}', retina ? tiles.retina ?? '' : '')
}

export default function MapLayer({ config, palette = {}, active = false, markers = [], label = 'Map', aspect, caption, frameProps, children }) {
  const frame = useRef(null)
  const [size, setSize] = useState({ w: 0, h: 0 })
  const [zoom, setZoom] = useState(config.zoom)
  const [center, setCenter] = useState(config.center)
  const [drag, setDrag] = useState(null) // { x0, y0, dx, dy }
  const retina = typeof window !== 'undefined' && window.devicePixelRatio > 1.3

  useEffect(() => {
    const el = frame.current
    if (!el) return
    const ro = new ResizeObserver(([e]) => setSize({ w: e.contentRect.width, h: e.contentRect.height }))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  // keep the centre inside bounds
  const clampCenter = useCallback(
    (c) => {
      const b = config.bounds
      if (!b) return c
      return { lat: clamp(c.lat, b.south, b.north), lng: clamp(c.lng, b.west, b.east) }
    },
    [config.bounds],
  )

  const panBy = useCallback(
    (dx, dy) => {
      setCenter((c) => {
        const p = project(c.lat, c.lng, zoom)
        return clampCenter(unproject(p.x - dx, p.y - dy, zoom))
      })
    },
    [zoom, clampCenter],
  )

  const zoomBy = (d) => setZoom((z) => clamp(z + d, config.minZoom, config.maxZoom))

  // tiles in view
  const { tiles, origin } = useMemo(() => {
    if (!size.w) return { tiles: [], origin: { x: 0, y: 0 } }
    const c = project(center.lat, center.lng, zoom)
    const ox = c.x - size.w / 2
    const oy = c.y - size.h / 2
    const max = 2 ** zoom
    const out = []
    for (let tx = Math.floor(ox / TILE); tx <= Math.floor((ox + size.w) / TILE); tx++) {
      for (let ty = Math.floor(oy / TILE); ty <= Math.floor((oy + size.h) / TILE); ty++) {
        if (ty < 0 || ty >= max) continue
        const wx = ((tx % max) + max) % max
        out.push({ key: `${zoom}/${tx}/${ty}`, x: tx * TILE - ox, y: ty * TILE - oy, src: tileUrl(config.tiles, zoom, wx, ty, retina) })
      }
    }
    return { tiles: out, origin: { x: ox, y: oy } }
  }, [size, center, zoom, config.tiles, retina])

  // pointer panning (mouse / pen only)
  const onPointerDown = (e) => {
    if (e.pointerType === 'touch' || e.button !== 0) return
    if (e.target.closest('a, button')) return
    frame.current.setPointerCapture(e.pointerId)
    setDrag({ x0: e.clientX, y0: e.clientY, dx: 0, dy: 0 })
  }
  const onPointerMove = (e) => {
    if (!drag) return
    setDrag({ ...drag, dx: e.clientX - drag.x0, dy: e.clientY - drag.y0 })
  }
  const endDrag = () => {
    if (!drag) return
    panBy(drag.dx, drag.dy)
    setDrag(null)
  }

  const onKeyDown = (e) => {
    if (e.target !== frame.current) return
    const step = 120
    const map = { ArrowLeft: [step, 0], ArrowRight: [-step, 0], ArrowUp: [0, step], ArrowDown: [0, -step] }
    if (map[e.key]) {
      e.preventDefault()
      panBy(...map[e.key])
    } else if (e.key === '+' || e.key === '=') zoomBy(1)
    else if (e.key === '-' || e.key === '_') zoomBy(-1)
  }

  const shift = drag ? `translate3d(${drag.dx}px, ${drag.dy}px, 0)` : undefined
  const tables = useMemo(() => (config.colorBands ? bandTables(config.colorBands, palette) : null), [config.colorBands, palette])
  const tileImgs = tiles.map((t) => (
    <img key={t.key} className="map__tile" src={t.src} alt="" draggable="false" decoding="async" style={{ left: t.x, top: t.y }} />
  ))

  return (
    <div className="map-wrap">
    <div
      ref={frame}
      style={{ aspectRatio: aspect }}
      className={`map ${drag ? 'is-dragging' : ''}`}
      tabIndex={0}
      role="region"
      aria-label={`${label}. Use arrow keys to move the map, plus and minus to zoom.`}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={endDrag}
      onPointerCancel={endDrag}
      onKeyDown={onKeyDown}
      {...frameProps}
    >
      {/* 1 — geographic layer: greyscale, and its colour version revealed from the centre */}
      {tables && (
        <svg className="map__defs" aria-hidden="true" focusable="false">
          <filter id="wmma-palette" colorInterpolationFilters="sRGB">
            <feColorMatrix type="matrix" values="0.2126 0.7152 0.0722 0 0  0.2126 0.7152 0.0722 0 0  0.2126 0.7152 0.0722 0 0  0 0 0 1 0" />
            <feComponentTransfer>
              <feFuncR type="discrete" tableValues={tables.r} />
              <feFuncG type="discrete" tableValues={tables.g} />
              <feFuncB type="discrete" tableValues={tables.b} />
            </feComponentTransfer>
          </filter>
        </svg>
      )}
      <div className="map__tiles map__tiles--mono" style={{ transform: shift }} aria-hidden="true">
        {tileImgs}
      </div>
      {tables && (
        <div className={`map__colour ${active ? 'is-on' : ''}`} aria-hidden="true">
          <div className="map__tiles map__tiles--colour" style={{ transform: shift }}>
            {tileImgs}
          </div>
        </div>
      )}

      {/* 2 — optional geographic markers (move with the map) */}
      <div className="map__markers" style={{ transform: shift }}>
        {markers.map((m) => {
          const p = project(m.lat, m.lng, zoom)
          return (
            <span key={m.id} className="map__marker" style={{ left: p.x - origin.x, top: p.y - origin.y }}>
              <span className="map__marker-dot" aria-hidden="true" />
              <span className="map__marker-label">{m.label}</span>
            </span>
          )
        })}
      </div>

      {/* 3 + 4 — editorial grid and modules (anchored, never move) */}
      {children}

      {/* required data credit, kept as small as possible */}
      <p className="map__credit">
        {config.tiles.attribution.map((a) => (
          <a key={a.url} href={a.url} target="_blank" rel="noreferrer noopener">{a.label}</a>
        ))}
      </p>
    </div>

    </div>
  )
}
