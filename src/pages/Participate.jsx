import PageHead from '../components/PageHead.jsx'
import Pending, { DraftFlag } from '../components/Pending.jsx'
import { installation, participation, posters } from '../content/site.js'
import { asset, has, showPlaceholders, useDocumentTitle } from '../lib/hooks.js'

/**
 * How to take part. Deliberately no link or QR code to the participation
 * web app: the work begins when someone finds a poster in the city.
 */
export default function Participate() {
  useDocumentTitle('Participate')
  const { steps, requirements, draft } = participation
  const facts = [
    ['Installation', installation.location, 'Location'],
    ['Dates', installation.dates, 'Dates'],
    ['Hours', installation.hours, 'Hours'],
  ].filter(([, v]) => has(v) || showPlaceholders)

  return (
    <>
      <PageHead code="02" title="Participate" />

      <section className="steps grid" aria-labelledby="steps-title">
        <h2 id="steps-title" className="label steps__label">
          How to participate <DraftFlag on={draft} />
        </h2>
        <ol className="steps__list">
          {steps.map((s, i) => (
            <li key={s.title} className="steps__item">
              <span className="steps__num" aria-hidden="true">{String(i + 1).padStart(2, '0')}</span>
              <div>
                <h3 className="steps__title">{s.title}</h3>
                <p className="steps__text">{s.text}</p>
              </div>
            </li>
          ))}
        </ol>
        <div className="steps__req">
          <h3 className="label">What you need <DraftFlag on={draft} /></h3>
          <ul>
            {requirements.map((r) => (
              <li key={r}>{r}</li>
            ))}
          </ul>
        </div>
      </section>

      {facts.length > 0 && (
        <section className="places grid" aria-labelledby="places-title">
          <h2 id="places-title" className="label places__label">Installation</h2>
          <dl className="places__table">
            {facts.map(([k, v, what]) => (
              <div key={k}>
                <dt>{k}</dt>
                <dd>{has(v) ? v : <Pending>{what} to be announced (site.js → installation).</Pending>}</dd>
              </div>
            ))}
          </dl>
        </section>
      )}

      <section className="part-posters grid" aria-labelledby="posters-title">
        <h2 id="posters-title" className="label part-posters__label">The posters</h2>
        {posters.map((p) => (
          <figure key={p.id} className={`part-posters__item part-posters__item--${p.id}`}>
            <img src={asset(p.src)} alt={p.alt} loading="lazy" decoding="async" />
            <figcaption className="media-meta">{p.caption}</figcaption>
          </figure>
        ))}
      </section>
    </>
  )
}
