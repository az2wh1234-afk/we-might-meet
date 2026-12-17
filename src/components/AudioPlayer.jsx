import { useEffect, useRef, useState } from 'react'
import { asset } from '../lib/hooks.js'

const EVENT = 'wmma:audio-play'
const fmt = (s) => {
  if (!Number.isFinite(s)) return '–:––'
  const m = Math.floor(s / 60)
  return `${m}:${String(Math.floor(s % 60)).padStart(2, '0')}`
}

/**
 * Minimal player. Never autoplays. Only one player sounds at a time.
 * With no `src` it renders as "forthcoming".
 */
export default function AudioPlayer({ id, src, title, compact = false, showTitle = true }) {
  const audio = useRef(null)
  const [playing, setPlaying] = useState(false)
  const [time, setTime] = useState(0)
  const [duration, setDuration] = useState(NaN)

  useEffect(() => {
    const onOther = (e) => {
      if (e.detail !== id) audio.current?.pause()
    }
    window.addEventListener(EVENT, onOther)
    return () => window.removeEventListener(EVENT, onOther)
  }, [id])

  if (!src) {
    return (
      <div className={`player player--empty ${compact ? 'player--compact' : ''}`}>
        <span className="player__button" aria-hidden="true" />
        <span className="player__title">{title}</span>
        <span className="player__time tbc">Audio forthcoming</span>
      </div>
    )
  }

  const toggle = () => {
    const a = audio.current
    if (!a) return
    if (a.paused) {
      window.dispatchEvent(new CustomEvent(EVENT, { detail: id }))
      a.play()
    } else a.pause()
  }

  return (
    <div className={`player ${playing ? 'is-playing' : ''} ${compact ? 'player--compact' : ''} ${showTitle ? '' : 'player--notitle'}`}>
      <audio
        ref={audio}
        src={asset(src)}
        preload="metadata"
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onEnded={() => setPlaying(false)}
        onTimeUpdate={(e) => setTime(e.currentTarget.currentTime)}
        onLoadedMetadata={(e) => setDuration(e.currentTarget.duration)}
      />
      <button type="button" className="player__button" onClick={toggle} aria-label={`${playing ? 'Pause' : 'Play'} ${title}`}>
        <span className={playing ? 'icon-pause' : 'icon-play'} aria-hidden="true" />
      </button>
      {showTitle && <span className="player__title">{title}</span>}
      <input
        className="player__range"
        type="range"
        min="0"
        max={Number.isFinite(duration) ? duration : 0}
        step="0.1"
        value={time}
        onChange={(e) => {
          audio.current.currentTime = Number(e.target.value)
          setTime(Number(e.target.value))
        }}
        aria-label={`Seek ${title}`}
        aria-valuetext={`${fmt(time)} of ${fmt(duration)}`}
        style={{ '--pos': Number.isFinite(duration) && duration ? time / duration : 0 }}
      />
      <span className="player__time">
        {fmt(time)} / {fmt(duration)}
      </span>
    </div>
  )
}
