/** Page title block: wayfinding code + oversized title + optional lead. */
export default function PageHead({ code, title, lead, children }) {
  return (
    <header className="page-head grid">
      <p className="page-head__code label" aria-hidden="true">{code}</p>
      <h1 className="page-head__title" tabIndex={-1} data-page-title>
        {title}
      </h1>
      {lead && <p className="page-head__lead">{lead}</p>}
      {children}
    </header>
  )
}

/** Shows a value, or a visible "TBC" marker when it is not decided. */
export function Value({ children, fallback = 'TBC' }) {
  if (children === null || children === undefined || children === '') {
    return <span className="tbc">{fallback}</span>
  }
  return children
}
