/**
 * DOCUMENTATION — an archive organised by city and iteration.
 *   /documentation                              list of iterations
 *   /documentation/providence-2026              one iteration
 *   /documentation/providence-2026/film         …scrolled to a section
 *   /documentation/providence-2026/poster-a     …with one item opened
 */
import { useEffect } from 'react'
import Gallery from '../components/Gallery.jsx'
import PageHead from '../components/PageHead.jsx'
import Pending from '../components/Pending.jsx'
import { documentationSections, iterations } from '../content/site.js'
import { has, showPlaceholders, useDocumentTitle } from '../lib/hooks.js'
import { Link } from '../lib/router.jsx'

const iterationTitle = (it) => `${it.city} — ${it.year}`

function Index() {
  useDocumentTitle('Documentation')
  return (
    <>
      <PageHead code="05" title="Documentation" lead="Records of each realisation of the work, by city." />
      <ul className="iterations">
        {iterations.map((it) => (
          <li key={it.id}>
            <Link to={`/documentation/${it.id}`} className="iterations__row grid">
              <span className="iterations__city">{it.city}</span>
              <span className="iterations__year">{it.year}</span>
              <span className="iterations__region">{it.region}</span>
              <span className="iterations__arrow" aria-hidden="true">→</span>
            </Link>
          </li>
        ))}
      </ul>
    </>
  )
}

function Iteration({ it, target }) {
  useDocumentTitle(`${iterationTitle(it)} — Documentation`)

  const sections = documentationSections
    .map((s) => ({ ...s, items: it.sections[s.key] ?? [] }))
    .filter((s) => s.items.length > 0 || showPlaceholders)

  const infoRows = [
    ['Artist', it.credits.find((c) => c.role === 'Artist')?.name],
    ['Year', it.year],
    ['Location', it.info.location ?? `${it.city}, ${it.region}`],
    ['Installation dates', it.info.dates],
    ['Medium', it.info.medium],
    ['Materials', it.info.materials],
    ['Dimensions', it.info.dimensions],
  ].filter(([, v]) => has(v) || showPlaceholders)
  const otherCredits = it.credits.filter((c) => c.role !== 'Artist')

  // arriving with a section key → scroll there
  useEffect(() => {
    if (!target) return
    const el = document.getElementById(`section-${target}`)
    if (el) el.scrollIntoView({ block: 'start' })
  }, [target])

  const go = (key) => document.getElementById(`section-${key}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' })

  return (
    <>
      <PageHead code="05" title={iterationTitle(it)} lead={it.summary || undefined}>
        <p className="page-head__back label">
          <Link to="/documentation">Documentation</Link> / {it.city}
        </p>
      </PageHead>

      <nav className="doc-sections grid" aria-label="Sections">
        {sections.map((s) => (
          <button key={s.key} type="button" className="filter" onClick={() => go(s.key)}>
            {s.title}
          </button>
        ))}
        <button type="button" className="filter" onClick={() => go('info')}>
          Project information
        </button>
      </nav>

      {sections.map((s, i) => (
        <section key={s.key} id={`section-${s.key}`} className="doc-section" aria-labelledby={`h-${s.key}`}>
          <h2 id={`h-${s.key}`} className="doc-section__title grid">
            <span className="code" aria-hidden="true">{String(i + 1).padStart(2, '0')}</span>
            <span>{s.title}</span>
          </h2>
          {s.items.length ? (
            <Gallery items={s.items} openId={target} label={s.title} />
          ) : (
            <div className="grid">
              <Pending block>{s.note} (site.js → iterations → sections.{s.key})</Pending>
            </div>
          )}
        </section>
      ))}

      <section id="section-info" className="doc-section" aria-labelledby="h-info">
        <h2 id="h-info" className="doc-section__title grid">
          <span>Project information and credits</span>
        </h2>
        <div className="grid">
          <dl className="info__table doc-info">
            {infoRows.map(([k, v]) => (
              <div key={k}>
                <dt>{k}</dt>
                <dd>{has(v) ? v : <Pending>to be provided</Pending>}</dd>
              </div>
            ))}
            {otherCredits.map((c) => (
              <div key={c.role + c.name}>
                <dt>{c.role}</dt>
                <dd>{c.name}</dd>
              </div>
            ))}
            {(has(it.acknowledgments) || showPlaceholders) && (
              <div>
                <dt>Acknowledgments</dt>
                <dd>{has(it.acknowledgments) ? it.acknowledgments : <Pending>to be provided</Pending>}</dd>
              </div>
            )}
          </dl>
        </div>
      </section>
    </>
  )
}

export default function Documentation({ param }) {
  if (!param) return <Index />
  const [id, target] = param.split('/')
  const it = iterations.find((x) => x.id === id)
  if (!it) return <Index />
  return <Iteration it={it} target={target} />
}
