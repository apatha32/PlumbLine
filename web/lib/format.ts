const nf = new Intl.NumberFormat('en-US')
export const num = (n: number | null | undefined) => (n === null || n === undefined ? '—' : nf.format(n))
export const pct = (part: number, whole: number) => (whole ? `${Math.round((100 * part) / whole)}%` : '—')
export const plural = (n: number, one: string, many = `${one}s`) => `${num(n)} ${n === 1 ? one : many}`
/** "Mar 20, 2025", in UTC so the server and every reader agree. */
export const day = (iso: string | null | undefined) =>
  iso
    ? new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' })
    : '—'
export const usd = (n: number) => n.toLocaleString('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: 2 })
export const DOC_KIND: Record<string, string> = {
  spec_book: 'Spec book',
  drawing_set: 'Drawing set',
  addendum: 'Addendum',
  bid_result: 'Bid result',
  rfi_log: 'RFI log',
  schedule: 'Schedule',
  other: 'Other',
}
export const METHOD: Record<string, string> = {
  text_layer: 'PDF text layer',
  ocr: 'OCR',
  blank: 'Blank',
  ocr_pending: 'OCR pending',
}
