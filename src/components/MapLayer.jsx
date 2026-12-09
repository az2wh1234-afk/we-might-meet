/**
 * Geographic layer: a locally hosted SVG map of Providence built from
 * OpenStreetMap data (scripts/build-map.mjs). No tile server, no API key.
 * The SVG is loaded once and drawn into a canvas for the current view
 * (centre + zoom), so it stays sharp at every zoom level. Drawing happens only
 * when the view changes; panning and the colour reveal move finished bitmaps,
 * which keeps the hover transition smooth even with a large, detailed map.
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
import { asset } from '../lib/hooks.js'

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
 * Tags each layer of the generated SVG (scripts/build-map.mjs) with a class,
 * so CSS can recolour the real geographic shapes. The generator draws every
 * kind of feature as one path with a known grey; that grey identifies it.
 */
function classify(root) {
  const fill = { '#fdfdfd': 'land', '#f0f0f0': 'green', '#d1d1d1': 'water', '#e2e2e2': 'building' }
  for (const el of root.querySelectorAll('rect, path')) {
    const f = el.getAttribute('fill')
    const st = el.getAttribute('stroke')
    const w = Number(el.getAttribute('stroke-width'))
    let k = fill[f]
    if (!k && st === '#d1d1d1') k = 'waterline'
    else if (!k && st === '#ffffff') k = 'road'
    else if (!k && st === '#9c9c9c') k = el.hasAttribute('stroke-dasharray') ? 'boundary' : w <= 1.6 ? 'path' : w <= 2.5 ? 'rail' : 'casing'
    if (k) el.setAttribute('class', `geo-${k}`)
  }
}

/** SVG text → decoded <img> (for canvas drawing) */
function svgImage(text) {
  const url = URL.createObjectURL(new Blob([text], { type: 'image/svg+xml' }))
  const img = new Image()
  img.decoding = 'async'
  img.src = url
  return img.decode().then(() => img)
}

/** the activated colours, written into the SVG as a style sheet */
function colourStyle(c) {
  const land = c.land ?? '#fdfdfd'
  return (
    `.geo-land,.geo-green{fill:${land}}` +
    `.geo-water{fill:${c.water}}.geo-waterline{stroke:${c.water}}` +
    `.geo-building{fill:${c.building}}` +
    `.geo-road,.geo-path,.geo-rail,.geo-boundary{stroke:${c.road}}` +
    // streets at their own width, without the darker edge
    `.geo-casing{stroke:${land}}`
  )
}

/** loads the map SVG once: { mono, colour (images), zoom, west, north } */
const geoCache = new Map()
function loadGeo(src, colours) {
  const k = src + JSON.stringify(colours)
  if (!geoCache.has(k)) {
    geoCache.set(
      k,
      fetch(src)
        .then((r) => (r.ok ? r.text() : Promise.reject(new Error(`map ${r.status}`))))
        .then(async (text) => {
          const doc = new DOMParser().parseFromString(text, 'image/svg+xml')
          const root = doc.documentElement
          if (root.nodeName !== 'svg') throw new Error('map is not an SVG')
          const info = {
            zoom: Number(root.getAttribute('data-zoom')),
            west: Number(root.getAttribute('data-west')),
            north: Number(root.getAttribute('data-north')),
          }
          const mono = await svgImage(text)
          let colour = null
          if (colours) {
            classify(root)
            const style = doc.createElementNS('http://www.w3.org/2000/svg', 'style')
            style.textContent = colourStyle(colours)
            root.insertBefore(style, root.firstChild)
            colour = svgImage(new XMLSerializer().serializeToString(root))
          }
          return { ...info, mono, colour }
        }),
    )
  }
  return geoCache.get(k)
}
function useGeo(src, colours) {
  const [geo, setGeo] = useState(null)
  const key = JSON.stringify(colours)
  useEffect(() => {
    let live = true
    loadGeo(src, colours).then(
      (g) => {
        if (!live) return
        setGeo({ ...g, colour: null })
        // the coloured version is prepared after the grey map is on screen
        g.colour?.then((img) => live && setGeo({ ...g, colour: img }))
      },
      (e) => console.warn('[map]', e.message),
    )
    return () => {
      live = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [src, key])
  return geo
}

/** draws one view of the map image into a canvas, only when the view changes */
function GeoCanvas({ img, view, size }) {
  const ref = useRef(null)
  useEffect(() => {
    const cv = ref.current
    if (!cv || !img || !view || !size.w) return
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    const w = Math.round(size.w * dpr), h = Math.round(size.h * dpr)
    if (cv.width !== w || cv.height !== h) {
      cv.width = w
      cv.height = h
    }
    const ctx = cv.getContext('2d')
    ctx.imageSmoothingEnabled = true
    ctx.clearRect(0, 0, w, h)
    const [x, y, vw, vh] = view
    ctx.drawImage(img, x, y, vw, vh, 0, 0, w, h)
  }, [img, view, size])
  return <canvas ref={ref} className="map__geo" />
}

export default function MapLayer({ config, palette = {}, active = false, markers = [], label = 'Map', aspect, caption, frameProps, children }) {
  const frame = useRef(null)
  const [size, setSize] = useState({ w: 0, h: 0 })
  const [zoom, setZoom] = useState(config.zoom)
  const [center, setCenter] = useState(config.center)
  const [drag, setDrag] = useState(null) // { x0, y0, dx, dy }
  const colours = useMemo(
    () => (config.colors ? Object.fromEntries(Object.entries(config.colors).map(([k, v]) => [k, palette[v] ?? v])) : null),
    [config.colors, palette],
  )
  const geo = useGeo(asset(config.geo.src), colours)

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

  // top-left of the view in world pixels (for markers), and the SVG viewBox for this view
  const { origin, viewBox } = useMemo(() => {
    if (!size.w) return { origin: { x: 0, y: 0 }, viewBox: null }
    const c = project(center.lat, center.lng, zoom)
    const o = { x: c.x - size.w / 2, y: c.y - size.h / 2 }
    if (!geo) return { origin: o, viewBox: null }
    const k = 2 ** (geo.zoom - zoom) // SVG units per screen pixel
    const g0 = project(geo.north, geo.west, geo.zoom)
    const cg = project(center.lat, center.lng, geo.zoom)
    const vb = [cg.x - g0.x - (size.w / 2) * k, cg.y - g0.y - (size.h / 2) * k, size.w * k, size.h * k]
    return { origin: o, viewBox: vb }
  }, [size, center, zoom, geo])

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
      {/* 1 — geographic layer: grey, and a coloured copy revealed from the centre */}
      <div className="map__tiles map__tiles--mono" style={{ transform: shift }} aria-hidden="true">
        {viewBox && <GeoCanvas img={geo.mono} view={viewBox} size={size} />}
      </div>
      {config.colors && (
        <div className={`map__colour ${active ? 'is-on' : ''}`} aria-hidden="true">
          <div className="map__tiles map__tiles--colour" style={{ transform: shift }}>
            {viewBox && geo.colour && <GeoCanvas img={geo.colour} view={viewBox} size={size} />}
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
        {config.geo.attribution.map((a) => (
          <a key={a.url} href={a.url} target="_blank" rel="noreferrer noopener">{a.label}</a>
        ))}
      </p>
    </div>

    </div>
  )
}
