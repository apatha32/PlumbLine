# Plumbline launch page

Vite + React + TypeScript + Tailwind CSS v4, GSAP ScrollTrigger and Lenis. Deployed to GitHub Pages
by `.github/workflows/deploy-site.yml`.

```bash
npm install
npm run dev        # http://localhost:5173/PlumbLine/
npm run build      # outputs dist/
npm run preview
```

- **Copy:** all text is in [`src/content.ts`](src/content.ts). To turn on the Live Demo button, set `site.demoUrl`.
- **Photos:** `npm run images` downloads the credited Unsplash photos into `scripts/.cache/` (git-ignored)
  and writes grayscale AVIF/WebP variants to `public/images/`. Credits: [`IMAGE_CREDITS.md`](IMAGE_CREDITS.md).
- **OG image and favicons:** `npm run og` (needs the cache from `npm run images`).
- **Base path:** `vite.config.ts` reads `BASE_PATH`; CI sets it to `/<repo-name>/`. Locally it defaults to `/PlumbLine/`.
- **Accent colour:** safety orange `#FF6A13`, defined once in `src/index.css` (`--color-accent`). On light
  backgrounds text uses the darker `--color-accent-ink` for contrast.
- **Motion:** `prefers-reduced-motion` disables Lenis, scroll-scrub, parallax and Ken Burns and keeps plain fades.
