import { credits, nav } from '../content/site.js'
import Pending from './Pending.jsx'
import { Link } from '../lib/router.jsx'

/** Footer carries credits and contact (there is no separate Info page). */
export default function SiteFooter() {
  const { email, links } = credits.contact
  return (
    <footer className="site-footer">
      <div className="grid">
        <p className="site-footer__title">
          <Link
            to="/"
            onClick={() => {
              const smooth = !window.matchMedia('(prefers-reduced-motion: reduce)').matches
              window.scrollTo({ top: 0, behavior: smooth ? 'smooth' : 'auto' })
            }}
          >
            We might meet…
          </Link>
        </p>
        <dl className="site-footer__meta" aria-label="Credits">
          {credits.rows.map(([k, v]) => (
            <div key={k}>
              <dt>{k}</dt>
              <dd>{v}</dd>
            </div>
          ))}
        </dl>
        <nav className="site-footer__nav" aria-label="Footer">
          <ul>
            {nav.map((n) => (
              <li key={n.path}><Link to={n.path}>{n.label}</Link></li>
            ))}
          </ul>
        </nav>
        <div className="site-footer__contact">
          {(email || links.length > 0) && <p className="label">Contact</p>}
          {email ? <a href={`mailto:${email}`}>{email}</a> : <Pending>Email (site.js → credits.contact)</Pending>}
          {links.map((l) => (
            <Link key={l.url} to={l.url}>{l.label} ↗</Link>
          ))}
        </div>
      </div>
    </footer>
  )
}
