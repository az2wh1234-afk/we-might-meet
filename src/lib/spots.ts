/** Start spots: each QR sticker carries a tag (?s=Library%20steps) so we can tell which sticker a participant scanned.
 *  The list of spot names per layer is kept in the session's start_a_name / start_b_name columns, one name per line. */
export const MAX_SPOT_LEN = 40;
export function parseSpots(text: string | null | undefined): string[] {
  const out: string[] = [];
  for (const line of (text ?? '').split(/\r?\n/)) { const t = line.trim().replace(/\s+/g, ' ').slice(0, MAX_SPOT_LEN); if (t && !out.includes(t)) out.push(t); }
  return out;
}
export const joinSpots = (spots: string[]): string | null => (spots.length ? spots.join('\n') : null);
export const spotUrl = (base: string, code: string, layerKey: 'a' | 'b', spot: string | null): string =>
  `${base}/j/${code}/${layerKey}${spot ? `?s=${encodeURIComponent(spot)}` : ''}`;
/** Reads the tag from a location.search string; returns '' when absent. */
export function readSpotParam(search: string): string {
  try { return (new URLSearchParams(search).get('s') ?? '').trim().replace(/\s+/g, ' ').slice(0, MAX_SPOT_LEN); } catch { return ''; }
}
export const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'spot';
