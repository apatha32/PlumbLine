// Renders the Open Graph card (1200x630 JPEG), favicons and the touch icon into public/.
// Run after `npm run images` (it reuses the cached hero photo).
import path from 'node:path'
import sharp from 'sharp'

const root = path.resolve(import.meta.dirname, '..')
const pub = (f) => path.join(root, 'public', f)
const hero = path.join(root, 'scripts', '.cache', 'hero-crane.jpg')

const W = 1200
const H = 630
const font = "'Inter Tight', 'Helvetica Neue', Helvetica, Arial, sans-serif"
const mono = "'JetBrains Mono', Menlo, monospace"

const grid = Array.from({ length: 10 }, (_, i) => `<path d="M${(i + 1) * 120} 0V${H}"/>`).join('') +
  Array.from({ length: 5 }, (_, i) => `<path d="M0 ${(i + 1) * 120}H${W}"/>`).join('')

const overlay = `
<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">
  <defs>
    <linearGradient id="l" x1="0" x2="1"><stop offset="0" stop-color="#0B0B0C" stop-opacity=".95"/><stop offset=".65" stop-color="#0B0B0C" stop-opacity=".55"/><stop offset="1" stop-color="#0B0B0C" stop-opacity=".2"/></linearGradient>
    <linearGradient id="b" x1="0" y1="0" x2="0" y2="1"><stop offset=".5" stop-color="#0B0B0C" stop-opacity="0"/><stop offset="1" stop-color="#0B0B0C" stop-opacity=".9"/></linearGradient>
  </defs>
  <rect width="${W}" height="${H}" fill="#FF6A13" opacity=".16" style="mix-blend-mode:multiply"/>
  <rect width="${W}" height="${H}" fill="url(#l)"/>
  <rect width="${W}" height="${H}" fill="url(#b)"/>
  <g stroke="#fff" stroke-opacity=".08">${grid}</g>
  <path d="M840 70V560" stroke="#FF6A13" stroke-opacity=".6"/>
  <g transform="translate(72 64)">
    <rect width="44" height="44" rx="11" fill="#F2F0EB"/>
    <path d="M22 9v16" stroke="#0B0B0C" stroke-width="2.6" stroke-linecap="round"/>
    <path d="M14.5 24.5h15L22 38z" fill="#FF6A13"/>
    <text x="60" y="31" font-family="${font}" font-size="28" font-weight="600" fill="#F2F0EB" letter-spacing="-0.5">Plumbline</text>
  </g>
  <g font-family="${mono}" font-size="15" letter-spacing="2" fill="#A1A1A6">
    <circle cx="78" cy="205" r="5" fill="#FF6A13"/>
    <text x="94" y="210">IN DEVELOPMENT · CONSTRUCTION RFI COPILOT</text>
  </g>
  <g font-family="${font}" font-weight="600" font-size="76" fill="#F2F0EB" letter-spacing="-3">
    <text x="70" y="318">Every RFI answered.</text>
    <text x="70" y="404">Every delay seen coming.</text>
  </g>
  <text x="72" y="470" font-family="${font}" font-size="24" fill="#D9D7D2">Cited answers, ML routing and schedule-risk alerts from messy construction docs.</text>
  <g font-family="${mono}" font-size="14" letter-spacing="2" fill="#A1A1A6">
    <text x="72" y="566">APATHA32.GITHUB.IO/PLUMBLINE</text>
    <text x="1128" y="566" text-anchor="end">A-000 · COVER</text>
  </g>
</svg>`

await sharp(hero)
  .extract({ left: 0, top: 1200, width: 2400, height: 1260 })
  .resize(W, H)
  .grayscale()
  .linear(1.05, -12)
  .composite([{ input: Buffer.from(overlay) }])
  .jpeg({ quality: 86, mozjpeg: true })
  .toFile(pub('og.jpg'))

const mark = (size, radius = 8) => `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" width="${size}" height="${size}">
  <rect width="32" height="32" rx="${radius}" fill="#F2F0EB"/>
  <path d="M16 5v12" stroke="#0B0B0C" stroke-width="2" stroke-linecap="round"/>
  <path d="M10.5 17h11L16 27z" fill="#FF6A13"/>
</svg>`

const fs = await import('node:fs/promises')
await fs.writeFile(pub('favicon.svg'), mark(32).trim() + '\n')
await sharp(Buffer.from(mark(32))).resize(32, 32).png().toFile(pub('favicon-32.png'))
await sharp(Buffer.from(mark(180, 0))).resize(180, 180).png().toFile(pub('apple-touch-icon.png'))
console.log('og.jpg, favicon.svg, favicon-32.png, apple-touch-icon.png')
