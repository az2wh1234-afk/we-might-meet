/**
 * ─────────────────────────────────────────────────────────────
 *  SITE CONTENT & CONFIGURATION — We might meet…
 *  Edit this file to update text, dates, locations, media and links.
 *  You should not need to touch layout code to change content.
 *
 *  Conventions
 *  - `null`, '' or [] means "not provided yet".
 *    · In development (`npm run dev`) the site shows a clearly labelled
 *      placeholder in that spot, so you can see the structure.
 *    · In the published build (`npm run build`) empty sections are
 *      hidden. Nothing is invented.
 *  - Media paths are relative to /public, e.g.
 *    'assets/documentation/providence-2026/film-poster.jpg'.
 *  - Text arrays (e.g. `about.text`) are paragraphs.
 * ─────────────────────────────────────────────────────────────
 */

export const project = {
  title: 'We might meet…',
  // How the title is set on the posters and the home page.
  titleLines: ['We', 'might', 'meet…'],
  artist: 'Minkyeong Jo',
  institution: 'Rhode Island School of Design, Digital + Media',
  description: 'A participatory sound installation by Minkyeong Jo.',
}

/* ── ABOUT ──────────────────────────────────────────────────
   Final About text to be provided. One string per paragraph.
   Keep it about the project as a whole (not one iteration). */
export const about = {
  text: [],
}

/* ── PARTICIPATE ────────────────────────────────────────────
   No link to the participation web app on purpose: the work is
   reached by finding a poster and tapping/scanning it.
   `draft: true` marks text that is a placeholder for your final
   wording (labelled in development only). */
export const participation = {
  draft: true,
  steps: [
    { title: 'Find a poster.', text: 'Posters are placed in public spaces across the city. You might come across one without looking for it.' },
    { title: 'Tap or scan.', text: 'Tap your phone on the NFC tag, or scan the QR code printed below the poster.' },
    { title: 'Listen.', text: 'The experience opens on your smartphone and begins to play.' },
    { title: 'Walk.', text: 'The music changes as you move through the city.' },
    { title: 'See what happens.', text: 'You do not need to reach the sculptures. Someone else might be listening too.' },
  ],
  requirements: [
    'A smartphone with NFC or a camera to scan a QR code.',
    'A web browser and a data connection.',
    'Headphones are recommended.',
  ],
}

/* ── INSTALLATION (the sculptures) ──────────────────────────
   The only fixed location of the work. Leave values null until
   confirmed. Galleries take media items (see MEDIA ITEMS below). */
export const installation = {
  description: [], // final Installation text, one string per paragraph
  location: null, // e.g. 'Name of site, street, Providence, RI'
  dates: null, // e.g. 'April 20 – May 15, 2026'
  hours: null,
  materials: null, // e.g. 'PLA, 3D printed; plywood pedestals'
  dimensions: null, // e.g. 'Each 120 × 60 × 45 cm'
  views: [], // overall installation views
  details: [], // sculpture details
  negativeSpace: [], // the space between the two forms
  // Optional understated marker on the home map (only when lat/lng set).
  lat: null,
  lng: null,
  showOnMap: true,
  mapLabel: 'Sculptures',
}

/* ── SOUND ──────────────────────────────────────────────────
   The website does not reproduce the location-based experience.
   One optional full soundtrack recording; the player stays hidden
   until `soundtrack.src` points to a real file. */
export const sound = {
  heading: 'A Soundtrack to Your Journey',
  description: [], // final Sound text, one string per paragraph
  soundtrack: { src: '', title: 'Soundtrack' }, // e.g. 'assets/audio/soundtrack.mp3'
  waveform: { src: '', alt: '' }, // only your original waveform artwork
}

/* ── MEDIA ITEMS ────────────────────────────────────────────
   Used in Installation galleries and Documentation sections.
   { id, type, src, alt, caption, date, location, size }
   type:  'photo' | 'video' | 'sequence' | 'text' | 'poster'
   size:  'xl' (full width) | 'l' | 'm' | 's'
   video: src: 'assets/…/clip.mp4' (+ poster: 'assets/…/clip.jpg')
          or embed: 'https://player.vimeo.com/video/…'
   sequence: images: [{ src, alt }, …]
   text:  text: '…' (field notes, participant accounts you have recorded) */

/* ── DOCUMENTATION — one entry per city / iteration ─────────
   Add a new object to this array for a future iteration.
   Sections with no items are hidden in the published build. */
export const iterations = [
  {
    id: 'providence-2026',
    city: 'Providence',
    region: 'Rhode Island',
    year: 2026,
    summary: '', // optional short intro for this iteration
    info: {
      dates: null,
      location: null, // installation site
      medium: null, // e.g. 'Location-based participatory sound installation'
      materials: null,
      dimensions: null,
    },
    credits: [
      { role: 'Artist', name: 'Minkyeong Jo' },
      // { role: 'Fabrication assistance', name: '…' },
    ],
    acknowledgments: '',
    sections: {
      film: [],
      urban: [],
      participation: [],
      installation: [],
      identity: [
        { id: 'poster-a', type: 'poster', size: 'm', src: 'assets/posters/poster-a.jpg', alt: 'Poster A: "We might meet…" set over black form A on the right. "might" and "meet…" turn white where they cross the form. Small text: "Tap your phone here to find out." with an NFC symbol.', caption: 'Poster A', date: 2026 },
        { id: 'poster-b', type: 'poster', size: 'm', src: 'assets/posters/poster-b.jpg', alt: 'Poster B: "We might meet…" set over black form B on the left. "might" and "meet…" turn white where they cross the form. Small text: "Tap your phone here to find out." with an NFC symbol.', caption: 'Poster B', date: 2026 },
      ],
      soundProcess: [],
      sculptureProcess: [],
      technical: [],
    },
  },
]

/* Section titles and order on a documentation page. */
export const documentationSections = [
  { key: 'film', title: 'Film', note: 'Main project documentation video.' },
  { key: 'urban', title: 'Urban Intervention', note: 'Posters distributed throughout the city.' },
  { key: 'participation', title: 'Participation', note: 'Participants discovering posters, listening and walking. Records of encounters.' },
  { key: 'installation', title: 'Installation', note: 'Installation photographs, sculpture details, setup.' },
  { key: 'identity', title: 'Visual Identity', note: 'Poster designs, graphic development, visual experiments.' },
  { key: 'soundProcess', title: 'Sound Process', note: 'Composition process, Ableton Live screenshots, musical experiments.' },
  { key: 'sculptureProcess', title: 'Sculpture Process', note: 'Waveform-to-form development, Blender, 3D printing, pedestal construction.' },
  { key: 'technical', title: 'Technical Development', note: 'Participation web application, interface, prototypes, location-based audio, testing.' },
]

/* ── POSTERS (used on Participate) ──────────────────────────── */
export const posters = iterations[0].sections.identity.filter((m) => m.type === 'poster')

/* ── SILHOUETTES ────────────────────────────────────────────
   Vectorised from the original silhouette files (your originals are
   kept in public/assets/silhouettes/source/). `box` = position and size
   of each form when the two stand together and the flower appears
   between them (measured from the homepage design). */
export const silhouettes = {
  A: { src: 'assets/silhouettes/silhouette-a.svg', label: 'Form A', box: { x: 284, y: 4190, w: 719, h: 1233.6 } },
  B: { src: 'assets/silhouettes/silhouette-b.svg', label: 'Form B', box: { x: 1085, y: 4139.3, w: 601, h: 1284.3 } },
}

/* ── PALETTE — only for the activated home map ─────────────── */
export const palette = {
  pink: '#F67CF6',
  cream: '#F6F6BE',
  cyan: '#01C7F6',
  yellow: '#F6F663',
  peach: '#F2BAA5',
}

/* ── HOME MAP ───────────────────────────────────────────────
   Raster tiles: CARTO "light" (OpenStreetMap data), free for
   non-commercial use with attribution. `center` only frames the city;
   it does not mark any part of the artwork. */
export const map = {
  center: { lat: 41.824, lng: -71.4128 },
  zoom: 14,
  minZoom: 12,
  maxZoom: 17,
  bounds: { north: 41.88, south: 41.77, west: -71.5, east: -71.33 },
  tiles: {
    url: 'https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png',
    subdomains: ['a', 'b', 'c', 'd'],
    retina: '@2x',
    attribution: [
      { label: '© OpenStreetMap contributors', url: 'https://www.openstreetmap.org/copyright' },
      { label: '© CARTO', url: 'https://carto.com/attributions' },
    ],
  },
  grid: {
    desktop: { cols: 8, rows: 5 }, // ≥ 900px wide
    mobile: { cols: 4, rows: 9 },
  },
  caption: 'Tiles are arranged editorially. They do not mark locations.',

  // PROVIDENCE: hover / focus / first tap activates the map;
  // click / Enter / second tap opens this iteration's documentation.
  trigger: {
    word: 'Providence',
    lines: ['Rhode Island', '2026'],
    color: 'yellow',
    href: '/documentation/providence-2026',
    desktop: { col: 3, row: 3, w: 4, h: 1 },
    mobile: { col: 1, row: 5, w: 4, h: 1 },
  },

  // Activated map colours: brightness bands → flat palette colours.
  colorBands: [
    { upTo: 0.5, color: '#000000' },
    { upTo: 0.78, color: 'pink' },
    { upTo: 0.875, color: 'cyan' },
    { upTo: 0.935, color: 'yellow' },
    { upTo: 0.985, color: 'peach' },
    { upTo: 1, color: 'cream' },
  ],
  gridColorActive: 'pink',
}

/**
 * MAP MODULES — tiles on the home map (anchored to the grid, not to
 * geographic coordinates).
 * kind:   'type' | 'image' | 'video' | 'forms' | 'cta'
 * href:   a page ('/sound') or documentation target
 *         ('/documentation/providence-2026/<section key or item id>')
 * color:  palette key for the activated state
 * desktop / mobile: { col, row, w, h } (1-based grid cells)
 * placeholder: true → shown in development only, until `image` is set
 * status: 'published' | 'hidden'
 */
export const mapModules = [
  {
    id: 'participate', kind: 'cta', color: 'pink', status: 'published',
    title: 'How to take part', category: 'Participate', href: '/participate', text: 'Participate ↗',
    desktop: { col: 1, row: 1, w: 2, h: 1 }, mobile: { col: 1, row: 4, w: 2, h: 1 },
  },
  {
    id: 'poster-a', kind: 'image', status: 'published',
    title: 'Poster A', category: 'Poster', href: '/documentation/providence-2026/poster-a',
    image: 'assets/posters/poster-a.jpg', focus: '50% 0%',
    desktop: { col: 6, row: 1, w: 1, h: 2 }, mobile: { col: 4, row: 1, w: 1, h: 2 },
  },
  {
    id: 'sound', kind: 'forms', form: 'AB', color: 'cream', status: 'published',
    title: 'A Soundtrack to Your Journey', category: 'Sound', href: '/sound',
    desktop: { col: 8, row: 1, w: 1, h: 2 }, mobile: { col: 3, row: 3, w: 2, h: 2 },
  },
  {
    id: 'installation', kind: 'cta', color: 'peach', status: 'published',
    title: 'Installation', category: 'Installation', href: '/installation', text: 'Installation',
    desktop: { col: 1, row: 3, w: 2, h: 1 }, mobile: { col: 1, row: 8, w: 2, h: 1 },
  },
  {
    id: 'meet', kind: 'type', color: 'cyan', status: 'published', size: 'xl',
    title: 'About the work', category: 'About', href: '/about', lines: ['meet…'],
    desktop: { col: 7, row: 3, w: 1, h: 1 }, mobile: { col: 3, row: 6, w: 1, h: 1 },
  },
  {
    id: 'sculpture', kind: 'image', color: 'yellow', status: 'published', placeholder: true,
    title: 'Sculptures, installed', category: 'Installation', href: '/documentation/providence-2026/installation',
    image: '',
    desktop: { col: 2, row: 4, w: 2, h: 2 }, mobile: { col: 1, row: 6, w: 2, h: 2 },
  },
  {
    id: 'poster-b', kind: 'image', status: 'published',
    title: 'Poster B', category: 'Poster', href: '/documentation/providence-2026/poster-b',
    image: 'assets/posters/poster-b.jpg', focus: '50% 0%',
    desktop: { col: 5, row: 4, w: 1, h: 2 }, mobile: { col: 4, row: 6, w: 1, h: 2 },
  },
  {
    id: 'film', kind: 'video', color: 'cyan', status: 'published', placeholder: true,
    title: 'Documentation film', category: 'Film', href: '/documentation/providence-2026/film',
    image: '',
    desktop: { col: 6, row: 4, w: 2, h: 1 }, mobile: { col: 1, row: 9, w: 3, h: 1 },
  },
  {
    id: 'encounters', kind: 'image', color: 'pink', status: 'published', placeholder: true,
    title: 'Participation', category: 'Participation', href: '/documentation/providence-2026/participation',
    image: '',
    desktop: { col: 8, row: 4, w: 1, h: 2 }, mobile: { col: 3, row: 8, w: 2, h: 1 },
  },
]

/* ── FOOTER: credits and contact ───────────────────────────── */
export const credits = {
  rows: [
    ['Artist', 'Minkyeong Jo'],
    ['Project', 'We might meet…'],
    ['Context', 'Rhode Island School of Design, MFA Digital + Media'],
  ],
  contact: {
    email: '', // e.g. 'name@example.com'
    links: [
      // { label: 'Instagram', url: 'https://instagram.com/…' },
    ],
  },
}

/* ── NAVIGATION ─────────────────────────────────────────────── */
export const nav = [
  { path: '/about', label: 'About', code: '01' },
  { path: '/participate', label: 'Participate', code: '02' },
  { path: '/installation', label: 'Installation', code: '03' },
  { path: '/sound', label: 'Sound', code: '04' },
  { path: '/documentation', label: 'Documentation', code: '05' },
]
