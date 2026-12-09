import { useEffect, useRef } from 'react'
import SiteFooter from './components/SiteFooter.jsx'
import SiteHeader from './components/SiteHeader.jsx'
import { RouterProvider, useRouter } from './lib/router.jsx'
import About from './pages/About.jsx'
import Documentation from './pages/Documentation.jsx'
import Home from './pages/Home.jsx'
import Installation from './pages/Installation.jsx'
import NotFound from './pages/NotFound.jsx'
import Participate from './pages/Participate.jsx'
import Sound from './pages/Sound.jsx'

const ROUTES = {
  '/': Home,
  '/about': About,
  '/participate': Participate,
  '/installation': Installation,
  '/documentation': Documentation,
  '/sound': Sound,
}

function Routes() {
  const { path } = useRouter()
  const clean = path.replace(/\/+$/, '') || '/'
  // '/documentation/poster-a' → page '/documentation', param 'poster-a'
  const [, segment = '', ...rest] = clean.split('/')
  const base = `/${segment}`
  const Page = ROUTES[base] ?? NotFound
  const param = rest.join('/') || null
  const first = useRef(true)

  // On navigation: scroll to top and move focus to the new page title.
  useEffect(() => {
    if (first.current) {
      first.current = false
      return
    }
    window.scrollTo(0, 0)
    document.querySelector('[data-page-title]')?.focus({ preventScroll: true })
  }, [clean])

  return (
    <main id="main" className={`page page--${base === '/' ? 'home' : segment}`}>
      <Page param={param} />
    </main>
  )
}

/** No title bar or navigation on the home page: the composition starts at the top. */
function Header() {
  const { path } = useRouter()
  if ((path.replace(/\/+$/, '') || '/') === '/') return null
  return <SiteHeader />
}

export default function App() {
  return (
    <RouterProvider>
      <a
        className="skip-link"
        href="#main"
        onClick={(e) => {
          e.preventDefault()
          document.querySelector('[data-page-title]')?.focus()
        }}
      >
        Skip to content
      </a>
      <Header />
      <Routes />
      <SiteFooter />
    </RouterProvider>
  )
}
