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
  text: [
    'Every day, we move through the city along our own paths, passing countless strangers. Most moments in which our journeys briefly intersect go unnoticed.',
    'This work begins with a question: What might emerge from these passing encounters?',
    'We might meet… is a participatory multimedia installation that explores encounters and their possibilities within our everyday journeys.',
    'Participants move through the city carrying different pieces of music. Each composition exists independently and evolves alongside the participant’s journey. When their paths intersect, the separate compositions can come together to create a new musical experience.',
    'The work creates conditions for unexpected encounters to occur. What might we encounter, and what might emerge from these encounters?',
    'We might meet…',
    'What? When? Where? How?',
  ],
}

/* ── PARTICIPATE ────────────────────────────────────────────
   No link to the participation web app on purpose: the work is
   reached by finding a poster and tapping/scanning it.
   `draft: true` marks text that is a placeholder for your final
   wording (labelled in development only). */
export const participation = {
  draft: false,
  steps: [
    { title: 'Find a Poster', text: 'Discover a poster somewhere in the city.' },
    { title: 'Tap or Scan', text: 'Tap your phone on the NFC tag or scan the QR code.' },
    { title: 'Begin Listening', text: 'Play the music and begin your own journey.' },
    { title: 'Walk and Listen', text: 'Walk through the city and experience how the music changes with your movement and location.' },
    { title: 'We Might Meet…', text: 'Your path might intersect with another participant’s. Your separate compositions might come together as one.' },
  ],
  requirements: [
    'A smartphone (required)',
    'Headphones (recommended)',
    'Internet connection',
    'Location access enabled',
  ],
}

/* ── INSTALLATION (the sculptures) ──────────────────────────
   The only fixed location of the work. Leave values null until
   confirmed. Galleries take media items (see MEDIA ITEMS below). */
export const installation = {
  description: [
    'The sculptures are generated from the waveforms of their respective musical compositions. Like the music that exists independently, each sculpture has its own distinct form.',
    'When different forms are placed together, a new form emerges from the negative space between them, belonging to no individual sculpture.',
    'Along a path traversed by countless people, the installation plants the possibility of an encounter.',
    'The form that emerges between the sculptures invites us to imagine what might arise when separate entities meet within the countless passing moments of everyday life.',
  ],
  location: null, // e.g. 'Name of site, street, Providence, RI'
  dates: null, // e.g. 'April 20 – May 15, 2026'
  hours: null,
  materials: null, // e.g. 'PLA, 3D printed; plywood pedestals'
  dimensions: null, // e.g. 'Each 120 × 60 × 45 cm'
  views: [
    // overall installation views
    { id: 'installation-view-01', type: 'photo', size: 'l', src: 'assets/installation/installation-view-01.jpg', caption: 'Installation view', alt: 'Two white 3D-printed sculptures on white plinths on a Providence sidewalk, facing each other. Their curving tops lean toward one another, leaving an open shape in the space between them. Behind them are a street, bare trees and a brick campus gate.' },
  ],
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
  heading: '', // optional heading above the text (none for now)
  description: [
    'The musical compositions are designed to exist independently while also being able to come together as one.',
    'Each composition gradually evolves in response to your movement and location, becoming a soundtrack to your own journey through the city.',
    'When different journeys intersect, their music can come together to create a new musical experience.',
    'Although the music is composed in advance, when and how it is experienced depend on each participant’s journey.',
    'Your journey becomes part of the music.',
  ],
  soundtrack: { src: 'assets/audio/soundtrack.mp3', title: 'Soundtrack' }, // title is not shown; used for screen readers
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
      medium: 'Participatory multimedia installation',
      components: 'Interactive web application, music, sculptures, posters, NFC, QR codes',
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
      installation: [
        { id: 'installation-01', type: 'photo', size: 'l', src: 'assets/installation/installation-view-01.jpg', caption: 'Installation view', alt: 'Two white 3D-printed sculptures on white plinths on a Providence sidewalk in daylight, facing each other, with a street, bare trees and a brick campus gate behind them.' },
        { id: 'installation-02', type: 'photo', size: 'l', src: 'assets/documentation/providence-2026/installation-02-night-pair.jpg', caption: 'Installation view, night', alt: 'The two sculptures at night, lit from within so their lower halves glow white, facing each other across a narrow gap on their plinths between parked cars.' },
        { id: 'installation-03', type: 'photo', size: 'l', src: 'assets/documentation/providence-2026/installation-03-phone-prompt.jpg', caption: 'What did you meet?', alt: 'A hand holds a phone beside a glowing sculpture. The screen reads "What did you meet? Leave your answer on the pedestal." Handwritten words are visible on the plinths.' },
        { id: 'installation-04', type: 'photo', size: 'l', src: 'assets/documentation/providence-2026/installation-04-pedestal-writing.jpg', caption: 'Answers left on the pedestals', alt: 'Close-up of the tops of the two plinths under the glowing sculptures, with handwritten notes in marker, including "This is True Music" with small drawings, and other messages in red and blue.' },
        { id: 'installation-05', type: 'photo', size: 'm', src: 'assets/documentation/providence-2026/installation-05-participants.jpg', caption: 'Participants writing on the pedestal', alt: 'A group of people gathered around a glowing sculpture at dusk, one person writing on the plinth with a marker.' },
        { id: 'installation-06', type: 'photo', size: 'm', src: 'assets/documentation/providence-2026/installation-06-dusk.jpg', caption: 'Installation view, dusk', alt: 'The two sculptures on tall white plinths at dusk, seen from the side; one glows from within. Behind them are a street with parked cars, bicycles and holiday lights.' },
      ],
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
  { key: 'film', title: 'Film', note: 'Full documentation film of the work.' },
  { key: 'urban', title: 'Urban Intervention', note: 'Posters placed throughout the city.' },
  { key: 'participation', title: 'Participation', note: 'Participants’ journeys and experiences.' },
  { key: 'installation', title: 'Installation', note: 'Records of the installation site.' },
  { key: 'identity', title: 'Design Process', note: 'Poster design and graphic experiments.' },
  { key: 'soundProcess', title: 'Sound Process', note: 'Composition process and Ableton Live screenshots.' },
  { key: 'sculptureProcess', title: 'Sculpture Process', note: 'Blender screenshots, waveform-to-form conversion and 3D printing.' },
  { key: 'technical', title: 'Development', note: 'Web application prototypes, interface and testing.' },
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
  // Base map: a static SVG built from OpenStreetMap data by
  // scripts/build-map.mjs (`npm run map`). No tile server or API key.
  geo: {
    src: 'assets/map/providence.svg',
    attribution: [
      { label: '© OpenStreetMap contributors', url: 'https://www.openstreetmap.org/copyright' },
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

  // Activated map colours (the map is grey until PROVIDENCE is activated).
  // Palette keys or hex values.
  colors: {
    water: 'cyan', // rivers, ponds, the bay — #01C7F6
    land: 'cream', // land and parks — #F6F6BE
    building: '#d9d9d9', // neutral light grey
    road: '#9a9a9a', // neutral grey (streets, paths, rail, city boundary)
  },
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
    id: 'about', kind: 'cta', color: 'cream', status: 'published',
    title: 'About', category: 'About', href: '/about', text: 'About',
    desktop: { col: 6, row: 1, w: 2, h: 1 }, mobile: { col: 3, row: 1, w: 2, h: 1 },
  },
  {
    id: 'participate', kind: 'cta', color: 'pink', status: 'published',
    title: 'How to take part', category: 'Participate', href: '/participate', text: 'Participate ↗',
    desktop: { col: 1, row: 1, w: 2, h: 1 }, mobile: { col: 1, row: 3, w: 2, h: 1 },
  },
  {
    id: 'installation', kind: 'cta', color: 'peach', status: 'published',
    title: 'Installation', category: 'Installation', href: '/installation', text: 'Installation',
    desktop: { col: 1, row: 3, w: 2, h: 1 }, mobile: { col: 1, row: 7, w: 2, h: 1 },
  },
  {
    id: 'sound', kind: 'cta', color: 'cyan', status: 'published',
    title: 'Sound', category: 'Sound', href: '/sound', text: 'Sound',
    desktop: { col: 7, row: 3, w: 2, h: 1 }, mobile: { col: 3, row: 4, w: 2, h: 1 },
  },
  {
    id: 'documentation', kind: 'cta', color: 'yellow', status: 'published',
    title: 'Documentation', category: 'Documentation', href: '/documentation', text: 'Documentation',
    desktop: { col: 4, row: 5, w: 2, h: 1 }, mobile: { col: 3, row: 8, w: 2, h: 1 },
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
  { path: '/about', label: 'About' },
  { path: '/participate', label: 'Participate' },
  { path: '/installation', label: 'Installation' },
  { path: '/sound', label: 'Sound' },
  { path: '/documentation', label: 'Documentation' },
]
