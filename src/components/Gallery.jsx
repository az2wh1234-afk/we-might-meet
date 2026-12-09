import { useEffect, useState } from 'react'
import { Lightbox, MediaContent, MediaMeta } from './Media.jsx'

/**
 * Editorial media grid with a lightbox. Items use the shape described
 * under MEDIA ITEMS in site.js. `openId` opens one item on arrival
 * (used by links from the home map).
 */
export default function Gallery({ items, openId, label }) {
  const [open, setOpen] = useState(null)

  useEffect(() => {
    if (!openId) return
    const i = items.findIndex((m) => m.id === openId)
    if (i >= 0) setOpen(i)
  }, [openId, items])

  if (!items?.length) return null
  return (
    <>
      <ul className="doc-grid" aria-label={label}>
        {items.map((item, i) => (
          <li key={item.id} id={`entry-${item.id}`} className={`doc-item doc-item--${item.size ?? 'm'} doc-item--${item.type}`}>
            <figure>
              {item.type === 'text' ? (
                <MediaContent item={item} />
              ) : (
                <button type="button" className="doc-item__open" onClick={() => setOpen(i)} aria-label={`View larger: ${item.caption ?? item.alt ?? 'image'}`}>
                  <MediaContent item={item} />
                </button>
              )}
              <MediaMeta item={item} />
            </figure>
          </li>
        ))}
      </ul>
      <Lightbox items={items} index={open} onClose={() => setOpen(null)} onIndex={setOpen} />
    </>
  )
}
