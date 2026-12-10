// Downloads the credited Unsplash photos once, then renders self-hosted,
// monochrome AVIF + WebP variants into public/images.
// Run: npm run images   (outputs are committed; CI never hits the network)
import { mkdir, readFile, writeFile, access } from 'node:fs/promises'
import path from 'node:path'
import sharp from 'sharp'

const root = path.resolve(import.meta.dirname, '..')
const cacheDir = path.join(root, 'scripts', '.cache')
const outDir = path.join(root, 'public', 'images')

// Keep in sync with IMAGE_CREDITS.md and src/content.ts
const photos = [
  { name: 'hero-crane', id: 'photo-1601647994144-3c5d75f9df35', widths: [640, 1280, 1920], quality: 42,
    // portrait original: keep the crane towers and the building's top floors
    crop: { left: 0, top: 1000, width: 2400, height: 2000 } },
  { name: 'steel-frame', id: 'photo-1509024368907-57294758cfc5', widths: [640, 1280, 1920], quality: 45 },
  { name: 'blueprints', id: 'photo-1603901622056-0a5bee231395', widths: [480, 960, 1440], quality: 48 },
  { name: 'concrete-pour', id: 'photo-1685464196332-ed9c9da28d9a', widths: [480, 960, 1440], quality: 48 },
  { name: 'framer', id: 'photo-1587582423116-ec07293f0395', widths: [640, 1280, 1920], quality: 45 },
]

const exists = (p) => access(p).then(() => true, () => false)

await mkdir(cacheDir, { recursive: true })
await mkdir(outDir, { recursive: true })

for (const photo of photos) {
  const src = path.join(cacheDir, `${photo.name}.jpg`)
  if (!(await exists(src))) {
    const url = `https://images.unsplash.com/${photo.id}?fm=jpg&q=90&w=2400`
    const res = await fetch(url)
    if (!res.ok) throw new Error(`${photo.name}: HTTP ${res.status}`)
    await writeFile(src, Buffer.from(await res.arrayBuffer()))
  }
  const input = await readFile(src)
  for (const w of photo.widths) {
    const source = photo.crop ? sharp(input).extract(photo.crop) : sharp(input)
    const base = source
      .resize({ width: w, withoutEnlargement: true })
      .grayscale()
      .linear(1.08, -10) // a touch more contrast for the monolithic look
    const avif = path.join(outDir, `${photo.name}-${w}.avif`)
    const webp = path.join(outDir, `${photo.name}-${w}.webp`)
    await base.clone().avif({ quality: photo.quality, effort: 6 }).toFile(avif)
    await base.clone().webp({ quality: photo.quality + 20 }).toFile(webp)
  }
  const meta = await sharp(input).metadata()
  console.log(`${photo.name}: ${meta.width}x${meta.height}`)
}

// Film-grain tile used by the .grain overlay. Seeded, so it is reproducible.
{
  const n = 128
  const buf = Buffer.alloc(n * n * 2)
  let seed = 7
  const rand = () => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff
  for (let i = 0; i < n * n; i++) {
    buf[i * 2] = Math.round(rand() * 255)
    buf[i * 2 + 1] = 255
  }
  await sharp(buf, { raw: { width: n, height: n, channels: 2 } }).png({ compressionLevel: 9 }).toFile(path.join(outDir, 'grain.png'))
  console.log('grain: 128x128')
}
