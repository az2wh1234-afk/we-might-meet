import { useEffect, useRef, useState } from 'react'
import { nav, project } from '../content/site.js'
import { Link, useRouter } from '../lib/router.jsx'

export default function SiteHeader() {
  const [open, setOpen] = useState(false)
  const { path } = useRouter()
  const buttonRef = useRef(null)
  const panelRef = useRef(null)

  useEffect(() => setOpen(false), [path])

  useEffect(() => {
    if (!open) return
    document.body.classList.add('menu-open')
    panelRef.current?.querySelector('a')?.focus()
    const onKey = (e) => {
      if (e.key === 'Escape') {
        setOpen(false)
        buttonRef.current?.focus()
      }
      // keep focus inside the open menu
      if (e.key === 'Tab' && panelRef.current) {
        const items = [buttonRef.current, ...panelRef.current.querySelectorAll('a')]
        const first = items[0]
        const last = items[items.length - 1]
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault()
          last.focus()
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault()
          first.focus()
        }
      }
    }
    document.addEventListener('keydown', onKey)
    return () => {
      document.body.classList.remove('menu-open')
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  return (
    <header className={`site-header ${open ? 'is-open' : ''}`}>
      <div className="site-header__bar">
        <Link to="/" className="wordmark" aria-label={`${project.title} — home`}>
          We might meet…
        </Link>

        <nav className="site-nav" aria-label="Main">
          <ul>
            {nav.map((item) => (
              <li key={item.path}>
                <Link to={item.path} className="site-nav__link">
                  <span className="code" aria-hidden="true">{item.code}</span>
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <button
          ref={buttonRef}
          type="button"
          className="menu-button"
          aria-expanded={open}
          aria-controls="mobile-menu"
          onClick={() => setOpen((v) => !v)}
        >
          {open ? 'Close' : 'Menu'}
        </button>
      </div>

      <div id="mobile-menu" ref={panelRef} className="mobile-menu" hidden={!open}>
        <nav aria-label="Main (mobile)">
          <ul>
            <li>
              <Link to="/" className="mobile-menu__link">
                <span className="code" aria-hidden="true">00</span>Home
              </Link>
            </li>
            {nav.map((item) => (
              <li key={item.path}>
                <Link to={item.path} className="mobile-menu__link">
                  <span className="code" aria-hidden="true">{item.code}</span>
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <div className="mobile-menu__foot">
          <span>{project.artist}</span>
        </div>
      </div>
    </header>
  )
}
