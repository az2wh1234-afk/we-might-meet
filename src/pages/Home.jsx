/**
 * HOME — the vertically scrolling composition (We / might / meet… → HERE),
 * followed by the Providence map.
 *
 * All positions are fractions of the artboard width (2024 px in the
 * design), written in container-query units (cqw), so the composition
 * keeps its proportions at every screen width.
 */
import { useEffect, useRef, useState } from 'react'
import Encounter from '../components/Encounter.jsx'
import MapArchive from '../components/MapArchive.jsx'
import { project } from '../content/site.js'
import { useDocumentTitle, useEnterProgress, useReducedMotion } from '../lib/hooks.js'

const FLIP_MIGHT = 68
const FLIP_MEET = 129

export default function Home() {
  useDocumentTitle(null)
  const group = useRef(null)
  const reduced = useReducedMotion()
  // one progress value drives both the forms meeting and HERE rising
  useEnterProgress(group, { disabled: reduced, untilCentered: true })

  // Black/white flips as words come up the screen: each flip happens when
  // the word's top passes 3/4 of the screen height. Values are the word
  // tops in % of the poster width (cqw):
  //   68  → "might" → black ground
  //   129 → "meet…" → white ground again
  const board = useRef(null)
  const [inverted, setInverted] = useState(false)
  useEffect(() => {
    let frame = 0
    const check = () => {
      frame = 0
      const r = board.current?.getBoundingClientRect()
      if (!r) return
      const vh = window.innerHeight
      const top = r.top + window.scrollY // board top in the page
      // scroll positions where each word passes 3/4 of the screen height…
      let y1 = top + (FLIP_MIGHT / 100) * r.width - vh * 0.75
      let y2 = top + (FLIP_MEET / 100) * r.width - vh * 0.75
      // …but on tall screens (phones, tablets) the words are already visible
      // on load: keep the first screen white and the black part at least
      // half a screen long.
      y1 = Math.max(y1, vh * 0.15)
      y2 = Math.max(y2, y1 + vh * 0.5)
      setInverted(window.scrollY > y1 && window.scrollY < y2)
    }
    const request = () => {
      if (!frame) frame = requestAnimationFrame(check)
    }
    check()
    window.addEventListener('scroll', request, { passive: true })
    window.addEventListener('resize', request)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('scroll', request)
      window.removeEventListener('resize', request)
    }
  }, [])

  return (
    <>
      <section className={`poster ${inverted ? 'is-inverted' : ''}`} aria-labelledby="home-title">
        <div ref={board} className="poster__board">
          {/* 01 — We might / form A at the right edge */}
          <Encounter show="A" className="poster__form poster__form--a" />
          {/* 03 — form B at the left edge */}
          <Encounter show="B" className="poster__form poster__form--b" />

          <h1 id="home-title" className="poster__title" tabIndex={-1} data-page-title>
            <span className="poster__word poster__word--we">We</span>{' '}
            <span className="poster__word poster__word--might">might</span>{' '}
            <span className="poster__word poster__word--meet">meet…</span>
          </h1>

          <p className="visually-hidden">
            {project.title} — {project.description}
          </p>
        </div>
      </section>

      {/* 04 — HERE: sized to fit one screen. The forms meet and the word
          rises together, both driven by the same scroll progress. */}
      <section className={`here ${inverted ? 'is-inverted' : ''}`} aria-label="Here">
        <div ref={group} className="here__group">
          <Encounter show="both" className="here__forms" />
          <p className="here__word">HERE</p>
        </div>
      </section>

      <MapArchive />
    </>
  )
}
