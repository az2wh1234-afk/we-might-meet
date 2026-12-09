#!/usr/bin/env node
/**
 * Builds the Providence base map as a local SVG from real OpenStreetMap data.
 *
 *   npm run map                 → download OSM data (Overpass API) and write the SVG
 *   node scripts/build-map.mjs --if-missing   → only if the SVG is not there yet
 *                                               (runs automatically before `npm run build`)
 *   node scripts/build-map.mjs --from file.json → build from a saved Overpass response
 *
 * Output: public/assets/map/providence.svg
 * Nothing is drawn by hand: every street, building, river, park and the city
 * boundary comes from OpenStreetMap (© OpenStreetMap contributors, ODbL).
 * No API key and no paid service are needed, and the site never calls a
 * map server at runtime: the SVG is a static file deployed with the site.
 *
 * Commit the generated SVG so later deploys do not need to download anything.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const OUT = resolve(ROOT, 'public/assets/map/providence.svg')
const args = process.argv.slice(2)

if (args.includes('--if-missing') && existsSync(OUT)) {
  console.log('[map] public/assets/map/providence.svg exists, skipping download')
  process.exit(0)
}

// ── area: the map bounds from site.js, plus a margin so panning never shows an edge too soon
const { map } = await import(resolve(ROOT, 'src/content/site.js'))
const M = 0.03
const BBOX = {
  south: map.bounds.south - M,
  west: map.bounds.west - M,
  north: map.bounds.north + M,
  east: map.bounds.east + M,
}
const Z = 16 // SVG units are Web Mercator pixels at zoom 16 (≈ 1.8 m here)

// ── 1. data ───────────────────────────────────────────────────────────
const ENDPOINTS = [
  'https://overpass-api.de/api/interpreter',
  'https://overpass.private.coffee/api/interpreter',
  'https://overpass.kumi.systems/api/interpreter',
]
const bb = `${BBOX.south},${BBOX.west},${BBOX.north},${BBOX.east}`
const QUERY = `[out:json][timeout:300][maxsize:1073741824][bbox:${bb}];
(
  way["highway"];
  way["railway"~"^(rail|light_rail|subway|tram|narrow_gauge)$"];
  way["building"];
  relation["building"]["type"="multipolygon"];
  way["natural"~"^(water|coastline|wetland|wood)$"];
  relation["natural"~"^(water|wetland|wood)$"]["type"="multipolygon"];
  way["waterway"~"^(riverbank|river|canal|stream|dock)$"];
  relation["waterway"="riverbank"];
  way["leisure"~"^(park|garden|pitch|golf_course|nature_reserve|playground|recreation_ground)$"];
  relation["leisure"~"^(park|garden|golf_course|nature_reserve)$"]["type"="multipolygon"];
  way["landuse"~"^(grass|cemetery|forest|recreation_ground|meadow|village_green)$"];
  relation["landuse"~"^(cemetery|forest|recreation_ground|grass)$"]["type"="multipolygon"];
);
out geom;
relation["boundary"="administrative"]["admin_level"="8"]["name"="Providence"];
out geom;`

async function download() {
  let last
  for (const url of ENDPOINTS) {
    for (let attempt = 1; attempt <= 2; attempt++) {
      try {
        console.log(`[map] requesting OpenStreetMap data from ${new URL(url).host} (attempt ${attempt})…`)
        const res = await fetch(url, {
          method: 'POST',
          headers: {
            'content-type': 'application/x-www-form-urlencoded',
            'user-agent': 'we-might-meet-map-builder/1.0 (static site build; one request per build)',
          },
          body: 'data=' + encodeURIComponent(QUERY),
        })
        if (!res.ok) throw new Error(`HTTP ${res.status}`)
        const json = await res.json()
        if (!json.elements?.length) throw new Error('empty response')
        return json
      } catch (e) {
        last = e
        console.warn(`[map]   failed: ${e.message}`)
        await new Promise((r) => setTimeout(r, 4000 * attempt))
      }
    }
  }
  throw last
}

const fromIdx = args.indexOf('--from')
let data
if (fromIdx >= 0) {
  data = JSON.parse(readFileSync(resolve(args[fromIdx + 1]), 'utf8'))
} else {
  try {
    data = await download()
  } catch (e) {
    console.error(
      `\n[map] Could not download OpenStreetMap data (${e.message}).\n` +
        '[map] Run `npm run map` again later, or commit public/assets/map/providence.svg.\n',
    )
    process.exit(1)
  }
  if (args.includes('--save')) writeFileSync(resolve(ROOT, 'providence-osm.json'), JSON.stringify(data))
}

// ── 2. projection ─────────────────────────────────────────────────────
const S = 256 * 2 ** Z
const px = (lng) => ((lng + 180) / 360) * S
const py = (lat) => {
  const s = Math.sin((lat * Math.PI) / 180)
  return (0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)) * S
}
const X0 = px(BBOX.west)
const Y0 = py(BBOX.north)
const W = Math.round(px(BBOX.east) - X0)
const H = Math.round(py(BBOX.south) - Y0)
const pt = (g) => [Math.round(px(g.lon) - X0), Math.round(py(g.lat) - Y0)]

// ── 3. geometry helpers ───────────────────────────────────────────────
const key = (p) => p[0] + ',' + p[1]
const same = (a, b) => a[0] === b[0] && a[1] === b[1]
const area2 = (r) => {
  let s = 0
  for (let i = 0, n = r.length; i < n; i++) {
    const a = r[i], b = r[(i + 1) % n]
    s += a[0] * b[1] - b[0] * a[1]
  }
  return s
}
const orient = (r, positive) => ((area2(r) > 0) === positive ? r : r.slice().reverse())
const dedupe = (pts) => pts.filter((p, i) => i === 0 || !same(p, pts[i - 1]))

/** joins open line pieces end to end (reversing where needed) */
function joinLines(pieces) {
  const open = pieces.map((p) => p.slice())
  const out = []
  while (open.length) {
    let cur = open.shift()
    let grown = true
    while (grown && !same(cur[0], cur[cur.length - 1])) {
      grown = false
      for (let i = 0; i < open.length; i++) {
        const p = open[i]
        const head = cur[0], tail = cur[cur.length - 1]
        if (same(tail, p[0])) cur = cur.concat(p.slice(1))
        else if (same(tail, p[p.length - 1])) cur = cur.concat(p.slice(0, -1).reverse())
        else if (same(head, p[p.length - 1])) cur = p.concat(cur.slice(1))
        else if (same(head, p[0])) cur = p.slice().reverse().concat(cur.slice(1))
        else continue
        open.splice(i, 1)
        grown = true
        break
      }
    }
    out.push(cur)
  }
  return out
}

/** closed rings of a multipolygon relation, outers positive, inners negative */
function relationRings(rel) {
  const rings = []
  for (const role of ['outer', 'inner']) {
    const pieces = rel.members
      .filter((m) => m.type === 'way' && m.geometry && (m.role || 'outer') === role)
      .map((m) => dedupe(m.geometry.filter(Boolean).map(pt)))
      .filter((p) => p.length > 1)
    for (const r of joinLines(pieces)) {
      if (r.length < 4 || !same(r[0], r[r.length - 1])) continue
      rings.push(orient(r.slice(0, -1), role === 'outer'))
    }
  }
  return rings
}

/** clip a polyline to the box; returns the parts inside */
function clipLine(line) {
  const parts = []
  let cur = null
  const inside = (p) => p[0] >= 0 && p[0] <= W && p[1] >= 0 && p[1] <= H
  for (let i = 0; i < line.length - 1; i++) {
    const a = line[i], b = line[i + 1]
    // Liang–Barsky
    let t0 = 0, t1 = 1
    const dx = b[0] - a[0], dy = b[1] - a[1]
    const tests = [[-dx, a[0]], [dx, W - a[0]], [-dy, a[1]], [dy, H - a[1]]]
    let ok = true
    for (const [p, q] of tests) {
      if (p === 0) { if (q < 0) { ok = false; break } continue }
      const r = q / p
      if (p < 0) { if (r > t1) { ok = false; break } if (r > t0) t0 = r }
      else { if (r < t0) { ok = false; break } if (r < t1) t1 = r }
    }
    if (!ok) { if (cur) { parts.push(cur); cur = null } continue }
    const A = [a[0] + t0 * dx, a[1] + t0 * dy]
    const B = [a[0] + t1 * dx, a[1] + t1 * dy]
    if (!cur) cur = [A]
    cur.push(B)
    if (t1 < 1 || !inside(b)) { parts.push(cur); cur = null }
  }
  if (cur) parts.push(cur)
  return parts.filter((p) => p.length > 1)
}

/** position along the box border, clockwise on screen from the top-left corner */
const P = 2 * (W + H)
function borderT(p) {
  const e = 0.75
  if (p[1] <= e) return p[0]
  if (p[0] >= W - e) return W + p[1]
  if (p[1] >= H - e) return W + H + (W - p[0])
  return 2 * W + H + (H - p[1])
}
const CORNERS = [[W, 0, W], [W, H, W + H], [0, H, 2 * W + H], [0, 0, P]] // x, y, t

/**
 * Sea polygons from coastline ways. OSM convention: land on the left,
 * water on the right. Open pieces are closed by walking the box border
 * clockwise from each exit to the next entry.
 */
function coastWater(ways) {
  const chains = joinLines(ways.map((w) => dedupe(w.geometry.map(pt))))
  const rings = []
  const islands = []
  const open = []
  for (const c of chains) {
    if (same(c[0], c[c.length - 1]) && c.length > 3) {
      islands.push(c.slice(0, -1))
      continue
    }
    for (const part of clipLine(c)) {
      const t0 = borderT(part[0]), t1 = borderT(part[part.length - 1])
      const onBorder = (p) => p[0] <= 0.75 || p[1] <= 0.75 || p[0] >= W - 0.75 || p[1] >= H - 0.75
      if (!onBorder(part[0]) || !onBorder(part[part.length - 1])) {
        console.warn('[map] coastline piece ends inside the map area (incomplete data), skipped')
        continue
      }
      open.push({ pts: part, tin: t0, tout: t1 })
    }
  }
  const used = new Set()
  for (let s = 0; s < open.length; s++) {
    if (used.has(s)) continue
    const ring = []
    let i = s
    for (let guard = 0; guard < open.length + 1; guard++) {
      used.add(i)
      ring.push(...open[i].pts)
      const tout = open[i].tout
      // next entry clockwise from this exit
      let best = -1, bestD = Infinity
      for (let j = 0; j < open.length; j++) {
        if (used.has(j) && j !== s) continue
        const d = (((open[j].tin - tout) % P) + P) % P
        if (d < bestD) { bestD = d; best = j }
      }
      // corners passed on the way
      for (const [cx, cy, ct] of CORNERS.concat(CORNERS.map(([x, y, t]) => [x, y, t + P]))) {
        const d = ct - tout
        if (d > 0 && d < bestD) ring.push([cx, cy])
      }
      if (best === s || best === -1) break
      i = best
    }
    rings.push(ring.map((p) => [Math.round(p[0]), Math.round(p[1])]))
  }
  // water outward-positive, islands negative
  return rings.map((r) => orient(r, true)).concat(islands.map((r) => orient(r, false)))
}

// ── 4. sort OSM features into layers ─────────────────────────────────
const L = {
  green: [], water: [], buildings: [],
  waterLines: { river: [], stream: [] },
  roads: {}, rail: [], boundary: [],
}
const coast = []
const ROAD = {
  motorway: 'major', trunk: 'major', primary: 'major',
  motorway_link: 'secondary', trunk_link: 'secondary', primary_link: 'secondary',
  secondary: 'secondary', secondary_link: 'secondary',
  tertiary: 'tertiary', tertiary_link: 'tertiary',
  residential: 'minor', unclassified: 'minor', living_street: 'minor', road: 'minor', pedestrian: 'minor',
  service: 'service',
  footway: 'path', path: 'path', cycleway: 'path', steps: 'path', track: 'path', bridleway: 'path',
}
const GREEN = /^(park|garden|pitch|golf_course|nature_reserve|playground|recreation_ground|grass|cemetery|forest|meadow|village_green|wood|wetland)$/

const isArea = (t) =>
  t.building || t.natural === 'water' || t.waterway === 'riverbank' || t.waterway === 'dock' ||
  GREEN.test(t.leisure || '') || GREEN.test(t.landuse || '') || GREEN.test(t.natural || '')

for (const el of data.elements) {
  const t = el.tags || {}
  if (el.type === 'way' && el.geometry) {
    const line = dedupe(el.geometry.filter(Boolean).map(pt))
    if (line.length < 2) continue
    const closed = same(line[0], line[line.length - 1]) && line.length > 3
    if (t.natural === 'coastline') { coast.push(el); continue }
    if (closed && isArea(t) && !t.highway) {
      const ring = line.slice(0, -1)
      if (t.building) L.buildings.push(orient(ring, true))
      else if (t.natural === 'water' || t.waterway === 'riverbank' || t.waterway === 'dock') L.water.push(orient(ring, true))
      else L.green.push(orient(ring, true))
      continue
    }
    if (t.highway && ROAD[t.highway] && t.area !== 'yes') {
      if (t.highway === 'footway' && (t.footway === 'sidewalk' || t.footway === 'crossing')) continue
      ;(L.roads[ROAD[t.highway]] ??= []).push(line)
    } else if (t.railway && t.railway !== 'abandoned' && t.railway !== 'disused') {
      L.rail.push(line)
    } else if (t.waterway === 'river' || t.waterway === 'canal') L.waterLines.river.push(line)
    else if (t.waterway === 'stream') L.waterLines.stream.push(line)
  } else if (el.type === 'relation' && el.members) {
    if (t.boundary === 'administrative') {
      for (const m of el.members) if (m.type === 'way' && m.geometry && m.role !== 'subarea') L.boundary.push(dedupe(m.geometry.filter(Boolean).map(pt)))
      continue
    }
    const rings = relationRings(el)
    if (!rings.length) continue
    if (t.building) L.buildings.push(...rings)
    else if (t.natural === 'water' || t.waterway === 'riverbank') L.water.push(...rings)
    else L.green.push(...rings)
  }
}
L.water.push(...coastWater(coast))

// ── 5. SVG ────────────────────────────────────────────────────────────
/** Douglas–Peucker; tolerance in zoom-16 pixels (1.5 ≈ 2.7 m), only removes redundant points */
function simplify(pts, tol = 1.5) {
  if (pts.length < 4) return pts
  const keep = new Uint8Array(pts.length)
  keep[0] = keep[pts.length - 1] = 1
  const stack = [[0, pts.length - 1]]
  while (stack.length) {
    const [a, b] = stack.pop()
    const [ax, ay] = pts[a], [bx, by] = pts[b]
    const dx = bx - ax, dy = by - ay, len = Math.hypot(dx, dy) || 1
    let max = 0, idx = -1
    for (let i = a + 1; i < b; i++) {
      const d = Math.abs(dy * pts[i][0] - dx * pts[i][1] + bx * ay - by * ax) / len
      if (d > max) { max = d; idx = i }
    }
    if (max > tol) { keep[idx] = 1; stack.push([a, idx], [idx, b]) }
  }
  return pts.filter((_, i) => keep[i])
}
function pathD(items, close) {
  let d = ''
  for (const raw of items) {
    const pts = simplify(raw)
    if (pts.length < 2) continue
    d += `M${pts[0][0]} ${pts[0][1]}l`
    let prev = pts[0]
    let first = true
    for (let i = 1; i < pts.length; i++) {
      const dx = pts[i][0] - prev[0], dy = pts[i][1] - prev[1]
      if (!dx && !dy) continue
      d += (first || dx < 0 ? '' : ' ') + dx + (dy < 0 ? '' : ' ') + dy
      first = false
      prev = pts[i]
    }
    if (first) d = d.slice(0, d.lastIndexOf('M'))
    else if (close) d += 'z'
  }
  return d
}

// Greys chosen so the brightness bands in site.js (map.colorBands)
// give each kind of feature its own palette colour when activated:
// land → cream, green → peach, buildings → yellow, water → cyan, lines → pink.
const C = {
  land: '#fdfdfd',
  green: '#f0f0f0',
  water: '#d1d1d1',
  building: '#e2e2e2',
  casing: '#9c9c9c',
  road: '#ffffff',
  line: '#9c9c9c',
}
// stroke widths in zoom-16 pixels (÷4 for the default zoom 14)
const R = {
  major: [18, 13], secondary: [15, 10.5], tertiary: [13, 9], minor: [10, 6.5], service: [6, 3.5],
}
const lineAttrs = 'fill="none" stroke-linecap="round" stroke-linejoin="round"'

const parts = []
parts.push(`<rect width="${W}" height="${H}" fill="${C.land}"/>`)
parts.push(`<path fill="${C.green}" d="${pathD(L.green, true)}"/>`)
parts.push(`<path fill="${C.water}" d="${pathD(L.water, true)}"/>`)
parts.push(`<path ${lineAttrs} stroke="${C.water}" stroke-width="10" d="${pathD(L.waterLines.river)}"/>`)
parts.push(`<path ${lineAttrs} stroke="${C.water}" stroke-width="4" d="${pathD(L.waterLines.stream)}"/>`)
parts.push(`<path fill="${C.building}" d="${pathD(L.buildings, true)}"/>`)
parts.push(`<path ${lineAttrs} stroke="${C.line}" stroke-width="1.6" d="${pathD(L.roads.path || [])}"/>`)
const order = ['service', 'minor', 'tertiary', 'secondary', 'major']
for (const k of order) parts.push(`<path ${lineAttrs} stroke="${C.casing}" stroke-width="${R[k][0]}" d="${pathD(L.roads[k] || [])}"/>`)
for (const k of order) parts.push(`<path ${lineAttrs} stroke="${C.road}" stroke-width="${R[k][1]}" d="${pathD(L.roads[k] || [])}"/>`)
parts.push(`<path ${lineAttrs} stroke="${C.line}" stroke-width="2.5" d="${pathD(L.rail)}"/>`)
parts.push(`<path ${lineAttrs} stroke="${C.line}" stroke-width="3" stroke-dasharray="14 8" d="${pathD(L.boundary)}"/>`)

const svg =
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}"` +
  ` data-zoom="${Z}" data-west="${BBOX.west}" data-north="${BBOX.north}" data-east="${BBOX.east}" data-south="${BBOX.south}">\n` +
  `<!-- Providence, Rhode Island. Map data © OpenStreetMap contributors, available under the Open Database License (ODbL): https://www.openstreetmap.org/copyright. Generated ${new Date().toISOString().slice(0, 10)} by scripts/build-map.mjs -->\n` +
  parts.filter((p) => !/ d=""/.test(p)).join('\n') +
  '\n</svg>\n'

mkdirSync(dirname(OUT), { recursive: true })
writeFileSync(OUT, svg)
const count = (a) => a.length
console.log(
  `[map] wrote public/assets/map/providence.svg (${(svg.length / 1024 / 1024).toFixed(2)} MB): ` +
    `${count(L.buildings)} buildings, ${Object.values(L.roads).reduce((s, a) => s + a.length, 0)} streets, ` +
    `${count(L.water)} water areas, ${count(L.green)} green areas, ${count(L.rail)} rail lines`,
)
