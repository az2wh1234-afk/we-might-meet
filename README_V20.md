# Collective Music

Mobile-first participatory sound + light artwork. React + TypeScript + Vite, Tone.js, Supabase, Vercel.
V1.4 sources are archived in `legacy/`; this version uses `cm2_*` tables and does not touch the old ones. The seven audio stems in `public/audio/` are unchanged.

## Routes
| Path | Who | What |
|---|---|---|
| `/j/<CODE>/a?s=<spot>` | participants | QR A → always Layer 01. `s` = the start spot printed on that sticker (optional) |
| `/j/<CODE>/b?s=<spot>` | participants | QR B → always Layer 02 |
| `/host`, `/host/<id>` | artist (login) | sessions, destination, parameters, QR codes, live monitor |
| `/test` | artist (login) | indoor simulator (never writes to the database) |

Participant screens are minimal: a title, a short friendly card (“Help improve this artwork”, anonymity first) with an **optional** checkbox, and **Begin** (needed so the phone allows sound, location and compass); a quiet waiting screen with **Leave**; the experience itself (tap the screen → **Leave**); and a one-line end screen. There is no survey: everything collected is measured automatically, and only if the box is ticked.

## Setup
1. Supabase → Authentication → Providers: enable **Anonymous sign-ins** (participants) and **Email** (artist).
2. SQL Editor: run `supabase/v20_schema.sql` once. (Already ran it for an earlier version? Nothing new to run: this release changes no SQL behaviour.)
3. Authentication → Users → Add user (your email + password), then run:
   `insert into public.cm2_admins(user_id) select id from auth.users where email = 'YOU@EXAMPLE.COM';`
4. Environment variables (Vercel → Settings → Environment Variables, and `.env.local` locally; see `.env.example`): `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`. Anon key only — never the service_role key.
5. `npm install && npm run build` (runs `tsc --noEmit` then `vite build`). `npm test` runs the interaction-model and parameter checks.
6. Deploy to Vercel (framework preset: Vite). `vercel.json` rewrites all paths to the SPA.
7. Open `/host` → Create session → set destination → enter your **start spots** (one name per line, per layer) → Save → QR codes tab (one QR per spot; download the PNGs and print) → Start experiment. People who scan before you press Start see the waiting screen and begin automatically.

The destination never needs a redeploy: create a new session, or End → Reset an old one. Settings are locked by the database (not just the UI) while a session is active. Sessions saved before a parameter existed use that parameter's default, so old sessions sound and look as they did.

## Behaviour
- **Presence** (opposite layer connected, any distance) → faint second colour. **Proximity** (25 m → 8 m, configurable) → second light grows and Stage 3 stems fade in. **Arrival** (≤10 m, 3 s dwell, GPS error ≤25 m) → whole screen in the participant's own colour, independent of everyone else. **Collective** → the two colours blend across the screen.
- Same-layer participants never trigger Stage 3: the server returns opposite-layer peers only.
- Heartbeat every 3 s; presence expires after 20 s (configurable).

### Parameters (Setup tab, per session; same panel in `/test`)
**Light**
- *Base light brightness (while walking)* — brightness of the light far from the destination (default 0.30; 0 = dark start).
- *Extra brightness approaching the destination* — how much brighter it gets as you close in (default 0.35). Walking brightness = base + extra × progress, capped at 1.
- *Arrival brightness*, *Second light when connected*, *Second light grows within*, two colours.

**Filter** (the muffled low-pass on the music)
- *Filter cutoff when standing still (Hz)* — filter strength. Lower = more muffled when you stop (default 430; 100–5000).
- *Filter starts opening above (m/s)* — walking speed below which the sound stays fully filtered (default 0 = opens as soon as you move).
- *Filter fully open at (m/s)* — speed at which the filter is completely open (default 2 m/s ≈ brisk walk). Between the two speeds the cutoff rises smoothly.
- *Filter fully open within (m of destination)* — near the destination, and while another participant is close, the filter opens regardless of speed.

Defaults reproduce the previous sound exactly. Use `/test` (Speed slider + Start sound) to tune by ear before a session.

## Start spots (many QR stickers per layer)
Layer 01 stickers go in several places, Layer 02 stickers in several others. In Setup, list the places for each layer (one per line). The QR tab then makes one QR per place; its link is `/j/<CODE>/a?s=<place>`. Old untagged links (`/a`, `/b`) keep working and are counted as “(no tag)”. Spot names are stored in the session's `start_a_name` / `start_b_name` columns, one per line, so no database change was needed. Spots are never checked against anyone's position; they are only a label.

## Data
Two kinds of data, kept separate:

**Live (needed for the artwork, no consent involved):** each participant's *latest* position, replaced every 3 s so opposite-layer phones can react. It is deleted when the participant presses Leave (in the experience or on the waiting screen) and when you End or Reset the session. If someone just closes the page, their last position stays until the session ends. Opposite-layer participants receive each other's pseudonymous id, position and accuracy while the session runs. Compass heading never leaves the phone.

**Anonymous measurements (only if the participant ticks “Sure, count me in”; the server enforces this):**
- `joined` — start-spot tag, device kind (ios / android / other)
- `audio_activated`, `stage2_entered`, `destination_reached`, `opposite_presence_detected`, `collective_*`, `gps_lost` / `gps_restored`, `left_early`, `left_waiting`, `experience_ended`
- `walk_sample` every 10 s — distance to the destination in 5 m steps, speed, GPS ok, nearest opposite participant in 5 m steps, collective state, stage, proximity. **No coordinates, no path on a map.**
- `audio_blocked`, `returned` (seconds spent in background), `connection_restored` (seconds offline), `compass_status`

No name, email, phone, device id, IP or free text is collected. Participant ids are hashes that change every session and run, so the same person cannot be followed across sessions. Records are not linked to a name, so one person's data cannot be looked up and deleted afterwards. Nothing is deleted automatically.

**Data tab (artist):** per start spot — joined, started, reached, reached %, median time to reach, met other layer %, left early, GPS-weak %. Exports: participants summary CSV, walk-samples CSV (approach curves, pauses, speed), raw events CSV. Numbers describe only participants who ticked the box; the tab shows how many that is out of everyone who joined. Someone who closes the page without Leave has no end event, so they show as “dropped”. Presence of a start tag depends on the sticker used.

The phone's own permission prompts (location, motion) and the short card on the first screen are the only notices shown. If your venue or jurisdiction requires more, provide it outside the app.

## Verification status (honest)
- `npm test` — interaction-model scenarios, parameter checks and statistics/CSV/spot-tag checks pass in the authoring sandbox.
- TypeScript was checked there only against stand-in type declarations, because npm was unreachable. **Run `npm install && npm run build` yourself first** and fix anything it reports.
- Participant screens (consent card, spot tag, events sent / not sent) and the Host Setup / QR / Data tabs were exercised in browser emulation with stubbed Supabase / audio / GPS.
- Not verified: SQL has never been run against a Supabase project; the Vite production build; any behaviour on real phones; how the new light/filter values look and sound on a real device.

## Field-test checklist (real phones)
- [ ] iPhone Safari: Begin → location, motion/orientation and sound all work (check the ringer switch).
- [ ] Android Chrome: same.
- [ ] Every sticker opens the correct layer from anywhere; refresh/re-scan rejoins.
- [ ] Tick the box, walk, press Leave → Data tab shows that spot with the right outcome; untick → nothing appears.
- [ ] Data tab: per-spot numbers and the three CSV exports open correctly (Excel / Numbers).
- [ ] Stage 2 at ~60 m; volume 60→100 % over the first 10 m; walking away does not raise it.
- [ ] Filter: muffled when still, opens at the speeds you set, fully open near the destination.
- [ ] Base light brightness looks right outdoors in daylight and at night.
- [ ] Arrival alone: whole screen lit and stays lit; no flicker at the radius edge.
- [ ] Second colour appears when the other layer connects, from far away; grows on approach; follows phone rotation, falls back to a soft glow without compass.
- [ ] 25 m → 8 m collective fade; separating fades back; two colours blend.
- [ ] Screen lock / backgrounding: sound and presence recover on return.
- [ ] Airplane mode ~20 s → "Connection lost", then recovery.
- [ ] End session → music and light fade out; Leave works on the waiting screen and mid-experience.
- [ ] Two phones' loops sound in sync (estimated from the server clock; not guaranteed).

## Troubleshooting
- Anonymous sign-in error → step 1. "Artist access required" → step 3.
- Silent on iPhone → check the ringer switch and tap the screen once.
- No direction light → compass permission denied or no magnetometer; the soft-glow fallback is intentional.

## Start page, light colours, font (latest)
- **Start page**: scanning QR A shows poster 2 first, QR B shows poster 1 (the opposite layer's poster, full screen, uncropped). Swap in `src/copy.ts` → `posterFor`. Posters live in `public/posters/`. Scroll down: description, permission list, reassurance, optional “Sure, count me in” card, **Begin your journey**.
- **Light colours**: your own light is white; other participants' light is warm (`#ffb066`). Both are editable in Setup → Light (`ownColor`, `peerColor`). Old sessions with `color0/color1` fall back to the new defaults.
- **Font**: Source Sans 3 Variable, self-hosted in `src/fonts.css (embedded)` (no npm package, no external request).
- During the walk the panel only shows **Leave**.
