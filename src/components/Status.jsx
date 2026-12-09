/** The NFC symbol used on the posters. */
export function NfcGlyph({ className = '' }) {
  return (
    <svg className={`nfc ${className}`} viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path d="M6.5 9.2c.9 1.6.9 4 0 5.6M10.4 6.8c1.8 3.1 1.8 7.3 0 10.4M14.3 4.4c2.8 4.6 2.8 10.6 0 15.2" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
    </svg>
  )
}
