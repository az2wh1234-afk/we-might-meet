import Gallery from '../components/Gallery.jsx'
import PageHead from '../components/PageHead.jsx'
import Pending from '../components/Pending.jsx'
import { installation } from '../content/site.js'
import { has, showPlaceholders, useDocumentTitle } from '../lib/hooks.js'

const GALLERIES = [
  { key: 'views', title: 'Installation views' },
  { key: 'details', title: 'Sculpture details' },
  { key: 'negativeSpace', title: 'The space between' },
]

/** The completed physical installation and its surroundings. */
export default function Installation() {
  useDocumentTitle('Installation')
  const facts = [
    ['Materials', installation.materials],
    ['Dimensions', installation.dimensions],
    ['Location', installation.location],
    ['Dates', installation.dates],
  ].filter(([, v]) => has(v) || showPlaceholders)

  return (
    <>
      <PageHead code="03" title="Installation" />

      <div className="inst-intro grid">
        <div className="inst-text">
          {installation.description.length > 0 ? (
            installation.description.map((p) => <p key={p.slice(0, 32)}>{p}</p>)
          ) : (
            <Pending block>Final Installation text (site.js → installation.description).</Pending>
          )}
        </div>
        {facts.length > 0 && (
          <dl className="info__table inst-facts">
            {facts.map(([k, v]) => (
              <div key={k}>
                <dt>{k}</dt>
                <dd>{has(v) ? v : <Pending>to be provided</Pending>}</dd>
              </div>
            ))}
          </dl>
        )}
      </div>

      {GALLERIES.map((g) => {
        const items = installation[g.key]
        if (!items.length && !showPlaceholders) return null
        return (
          <section key={g.key} className="doc-section" aria-labelledby={`inst-${g.key}`}>
            <h2 id={`inst-${g.key}`} className="doc-section__title grid">
              <span>{g.title}</span>
            </h2>
            {items.length ? (
              <Gallery items={items} label={g.title} />
            ) : (
              <div className="grid">
                <Pending block>Photographs to be added (site.js → installation.{g.key}).</Pending>
              </div>
            )}
          </section>
        )
      })}
    </>
  )
}
