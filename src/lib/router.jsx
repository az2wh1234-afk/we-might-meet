/**
 * A very small client-side router (no dependency).
 * Uses clean URLs (history API). vercel.json rewrites every path to
 * index.html so deep links work in production.
 */
import { createContext, useCallback, useContext, useEffect, useState } from 'react'

const RouterContext = createContext({ path: '/', navigate: () => {} })

// Set window.__HASH_ROUTER__ = true before the app loads to use #/paths
// (only needed for static previews that cannot rewrite URLs).
const useHash = () => typeof window !== 'undefined' && window.__HASH_ROUTER__ === true

// Hash mode uses plain names (#about), home = no hash.
const toHash = (to) => (to === '/' ? '' : to.replace(/^\//, ''))

function readPath() {
  if (useHash()) {
    const h = decodeURIComponent(window.location.hash.replace(/^#\/?/, ''))
    return h ? `/${h}` : '/'
  }
  return window.location.pathname || '/'
}

export function RouterProvider({ children }) {
  const [path, setPath] = useState(readPath)

  useEffect(() => {
    const onChange = () => setPath(readPath())
    window.addEventListener('popstate', onChange)
    window.addEventListener('hashchange', onChange)
    return () => {
      window.removeEventListener('popstate', onChange)
      window.removeEventListener('hashchange', onChange)
    }
  }, [])

  const navigate = useCallback((to) => {
    if (to === readPath()) return
    if (useHash()) window.location.hash = toHash(to)
    else window.history.pushState({}, '', to)
    setPath(to)
  }, [])

  return <RouterContext.Provider value={{ path, navigate }}>{children}</RouterContext.Provider>
}

export const useRouter = () => useContext(RouterContext)

export function href(to) {
  return useHash() ? `#${toHash(to)}` : to
}

export function Link({ to, children, onClick, ...rest }) {
  const { path, navigate } = useRouter()
  const external = /^(https?:|mailto:|tel:)/.test(to)
  if (external) {
    return (
      <a href={to} target="_blank" rel="noreferrer noopener" {...rest}>
        {children}
      </a>
    )
  }
  const current = path === to
  return (
    <a
      href={href(to)}
      aria-current={current ? 'page' : undefined}
      onClick={(e) => {
        onClick?.(e)
        if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return
        e.preventDefault()
        navigate(to)
      }}
      {...rest}
    >
      {children}
    </a>
  )
}
