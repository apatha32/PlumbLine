const nf = new Intl.NumberFormat('en-US')

export const num = (n: number) => nf.format(n)

/** "79%" from a fraction or a part/whole pair. */
export const pct = (part: number, whole = 1) => (whole ? `${Math.round((100 * part) / whole)}%` : '–')

/** "Dec 10, 2026" from an ISO date or timestamp, in UTC so every reader sees the same day. */
export const day = (iso: string) =>
  new Date(iso.length === 10 ? `${iso}T00:00:00Z` : iso).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  })

export const shortSha = (sha: string) => sha.slice(0, 7)

export const docKind: Record<string, string> = {
  spec_book: 'spec book',
  drawing_set: 'drawing set',
  addendum: 'addendum',
  bid_result: 'bid result',
}

export const plural = (n: number, one: string, many = `${one}s`) => `${num(n)} ${n === 1 ? one : many}`
