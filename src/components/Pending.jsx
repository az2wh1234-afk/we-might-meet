import { showPlaceholders } from '../lib/hooks.js'

/**
 * A labelled, development-only marker for content still to come.
 * Renders nothing in the published build.
 */
export default function Pending({ children, block = false }) {
  if (!showPlaceholders) return null
  const Tag = block ? 'div' : 'span'
  return (
    <Tag className={`pending ${block ? 'pending--block' : ''}`}>
      <span className="pending__tag">Placeholder</span> {children}
    </Tag>
  )
}

/** Small "draft text" flag next to text that awaits final wording (dev only). */
export function DraftFlag({ on }) {
  if (!on || !showPlaceholders) return null
  return <span className="pending__tag pending__tag--draft">Draft text</span>
}
