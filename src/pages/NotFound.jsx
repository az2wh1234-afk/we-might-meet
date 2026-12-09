import PageHead from '../components/PageHead.jsx'
import { useDocumentTitle } from '../lib/hooks.js'
import { Link } from '../lib/router.jsx'

export default function NotFound() {
  useDocumentTitle('Not found')
  return (
    <>
      <PageHead code="404" title="Not here." lead="This page does not exist." />
      <p className="grid">
        <Link to="/" className="text-link notfound__link">Back to the start →</Link>
      </p>
    </>
  )
}
