import AudioPlayer from '../components/AudioPlayer.jsx'
import PageHead from '../components/PageHead.jsx'
import Pending from '../components/Pending.jsx'
import { sound } from '../content/site.js'
import { asset, useDocumentTitle } from '../lib/hooks.js'

/**
 * Minimal on purpose: the location-based music is not reproduced here.
 * One optional complete recording appears only once a file is provided.
 */
export default function Sound() {
  useDocumentTitle('Sound')
  const { heading, description, soundtrack, waveform } = sound
  return (
    <>
      <PageHead code="04" title="Sound" />
      <section className="sound grid" aria-labelledby="sound-title">
        <h2 id="sound-title" className="sound__heading">{heading}</h2>
        <div className="sound__text">
          {description.length > 0 ? (
            description.map((p) => <p key={p.slice(0, 32)}>{p}</p>)
          ) : (
            <Pending block>Final Sound text (site.js → sound.description).</Pending>
          )}
        </div>
        {waveform.src && (
          <figure className="sound__waveform">
            <img src={asset(waveform.src)} alt={waveform.alt} loading="lazy" decoding="async" />
          </figure>
        )}
        {soundtrack.src ? (
          <div className="sound__player">
            <AudioPlayer id="soundtrack" src={soundtrack.src} title={soundtrack.title} />
          </div>
        ) : (
          <div className="sound__player">
            <Pending block>Optional soundtrack recording; the player appears once site.js → sound.soundtrack.src is set.</Pending>
          </div>
        )}
      </section>
    </>
  )
}
