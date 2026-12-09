import Encounter from '../components/Encounter.jsx'
import PageHead from '../components/PageHead.jsx'
import Pending from '../components/Pending.jsx'
import { about, project } from '../content/site.js'
import { useDocumentTitle } from '../lib/hooks.js'

/** About the project as a whole (not one iteration). Minimal by design. */
export default function About() {
  useDocumentTitle('About')
  return (
    <>
      <PageHead code="01" title="About" />
      <div className="about-body grid">
        <figure className="about-figure">
          <Encounter className="about-figure__forms" decorative={false} />
        </figure>
        <div className="about-sections">
          <p className="about-artist">
            <span className="label">Artist</span>
            {project.artist}
          </p>
          {about.text.length > 0 ? (
            <div className="about-text">
              {about.text.map((p) => (
                <p key={p.slice(0, 32)}>{p}</p>
              ))}
            </div>
          ) : (
            <Pending block>Final About text (site.js → about.text).</Pending>
          )}
        </div>
      </div>
    </>
  )
}
