import { useEffect, useRef, useState } from 'react'
import { asset } from '../lib/hooks.js'

const RATIO = { photo: '3 / 2', video: '16 / 9', sequence: '4 / 5', poster: '2481 / 3508', text: 'auto', observation: 'auto' }
const TYPE_LABEL = { photo: 'Photograph', video: 'Video', sequence: 'Sequence', text: 'Record', observation: 'Observation', poster: 'Poster' }

export const typeLabel = (t) => TYPE_LABEL[t] ?? t

/** Clearly labelled empty frame. Never shows invented content. */
export function Placeholder({ type = 'photo', caption, ratio }) {
  return (
    <div className="placeholder" style={{ aspectRatio: ratio ?? (type === 'observation' || type === 'text' ? '2 / 1' : RATIO[type]) }} role="img" aria-label={`Placeholder: ${caption ?? typeLabel(type)}`}>
      <svg className="placeholder__x" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
        <line x1="0" y1="0" x2="100" y2="100" vectorEffect="non-scaling-stroke" />
        <line x1="100" y1="0" x2="0" y2="100" vectorEffect="non-scaling-stroke" />
      </svg>
      <span className="placeholder__label">
        Placeholder
        <br />
        {typeLabel(type)}
      </span>
    </div>
  )
}

/** Renders one media item at its natural ratio. `large` = inside the lightbox. */
export function MediaContent({ item, large = false, index = 0 }) {
  if (item.placeholder) return <Placeholder type={item.type} caption={item.caption} />

  if (item.type === 'observation' || item.type === 'text') {
    return (
      <blockquote className="observation">
        <p>{item.text}</p>
      </blockquote>
    )
  }
  if (item.type === 'video') {
    if (item.embed) {
      return (
        <div className="video-embed" style={{ aspectRatio: RATIO.video }}>
          <iframe src={item.embed} title={item.caption ?? 'Video'} loading="lazy" allow="fullscreen; picture-in-picture" allowFullScreen />
        </div>
      )
    }
    return (
      <video
        className="media-el"
        src={asset(item.src)}
        poster={item.poster ? asset(item.poster) : undefined}
        controls
        preload={large ? 'metadata' : 'none'}
        playsInline
      />
    )
  }
  if (item.type === 'sequence') {
    const imgs = item.images ?? []
    const img = imgs[index] ?? imgs[0]
    if (!img) return <Placeholder type="sequence" caption={item.caption} />
    return <img className="media-el" src={asset(img.src)} alt={img.alt ?? ''} loading="lazy" decoding="async" />
  }
  return (
    <img
      className="media-el"
      src={asset(item.src)}
      srcSet={item.srcSet}
      sizes={large ? '100vw' : '(min-width: 1024px) 60vw, 100vw'}
      alt={item.alt ?? ''}
      loading="lazy"
      decoding="async"
    />
  )
}

export function MediaMeta({ item, code }) {
  return (
    <figcaption className="media-meta">
      {code && <span className="media-meta__code">{code}</span>}
      <span className="media-meta__type">{typeLabel(item.type)}</span>
      <span className="media-meta__caption">{item.caption}</span>
      {item.date && <span className="media-meta__date">{item.date}</span>}
      {item.location && <span className="media-meta__loc">{item.location}</span>}
    </figcaption>
  )
}

/**
 * Lightbox built on the native <dialog>: focus is trapped and
 * Escape closes it. Left/right arrows move between items, and
 * through the frames of an image sequence.
 */
export function Lightbox({ items, index, onClose, onIndex }) {
  const ref = useRef(null)
  const [frame, setFrame] = useState(0)
  const item = index != null ? items[index] : null

  useEffect(() => {
    const d = ref.current
    if (!d) return
    if (item && !d.open) d.showModal()
    if (!item && d.open) d.close()
  }, [item])

  useEffect(() => setFrame(0), [index])

  useEffect(() => {
    if (!item) return
    const onKey = (e) => {
      const seq = item.type === 'sequence' ? item.images?.length ?? 0 : 0
      if (e.key === 'ArrowRight') {
        if (seq && frame < seq - 1) setFrame(frame + 1)
        else onIndex((index + 1) % items.length)
      }
      if (e.key === 'ArrowLeft') {
        if (seq && frame > 0) setFrame(frame - 1)
        else onIndex((index - 1 + items.length) % items.length)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [item, frame, index, items.length, onIndex])

  return (
    <dialog ref={ref} className="lightbox" onClose={onClose} aria-label={item?.caption ?? 'Media viewer'}>
      {item && (
        <>
          <div className="lightbox__bar">
            <span className="label">
              {String(index + 1).padStart(2, '0')} / {String(items.length).padStart(2, '0')}
            </span>
            <div className="lightbox__controls">
              <button type="button" onClick={() => onIndex((index - 1 + items.length) % items.length)} aria-label="Previous item">←</button>
              <button type="button" onClick={() => onIndex((index + 1) % items.length)} aria-label="Next item">→</button>
              <button type="button" onClick={onClose} className="lightbox__close">Close</button>
            </div>
          </div>
          <figure className={`lightbox__figure lightbox__figure--${item.type}`}>
            <div className="lightbox__media">
              <MediaContent item={item} large index={frame} />
            </div>
            {item.type === 'sequence' && item.images?.length > 1 && (
              <p className="label lightbox__frames" aria-live="polite">
                Frame {frame + 1} of {item.images.length}
              </p>
            )}
            <MediaMeta item={item} />
          </figure>
        </>
      )}
    </dialog>
  )
}
