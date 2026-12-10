import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vite'

// GitHub Pages serves this repo at https://<user>.github.io/<repo>/.
// The deploy workflow sets BASE_PATH from the repo name; locally it falls back to "/PlumbLine/".
const base = process.env.BASE_PATH ?? '/PlumbLine/'

export default defineConfig({
  base,
  plugins: [react(), tailwindcss()],
  build: {
    rollupOptions: {
      // Two pages: the launch page and the Build Dashboard (served at <base>/dashboard/).
      input: {
        main: fileURLToPath(new URL('./index.html', import.meta.url)),
        dashboard: fileURLToPath(new URL('./dashboard/index.html', import.meta.url)),
      },
    },
  },
})
