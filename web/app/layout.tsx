import '@fontsource-variable/inter-tight'
import '@fontsource-variable/jetbrains-mono'
import './globals.css'
import type { Metadata, Viewport } from 'next'
import { Suspense, type ReactNode } from 'react'
import { CommandPalette } from '@/components/CommandPalette'
import { NavProvider } from '@/components/NavState'
import { Sidebar, SidebarFallback } from '@/components/Sidebar'
import { Topbar } from '@/components/Topbar'

export const metadata: Metadata = {
  title: { default: 'Plumbline', template: '%s · Plumbline' },
  description: 'Construction RFI copilot, in development. Real public bid documents; predictions arrive milestone by milestone.',
  robots: { index: false },
}

export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: dark)', color: '#0b0b0c' },
    { media: '(prefers-color-scheme: light)', color: '#f2f0eb' },
  ],
}

// Theme before first paint: the saved choice, else the system's (see the Next.js guide on preventing
// a flash before hydration).
const THEME = `(function(){try{var m=document.cookie.match(/(?:^|; )theme=(light|dark)/);var t=m?m[1]:(matchMedia('(prefers-color-scheme: light)').matches?'light':'dark');document.documentElement.setAttribute('data-theme',t)}catch(e){}})()`

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" data-theme="dark" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME }} />
      </head>
      <body className="blueprint min-h-dvh text-[0.9375rem] text-fg">
        <a
          href="#main"
          className="fixed top-2 left-2 z-50 -translate-y-16 rounded-md bg-accent px-3 py-2 text-sm font-medium text-ink focus:translate-y-0"
        >
          Skip to content
        </a>
        <NavProvider>
        <div className="flex min-h-dvh">
          <Suspense fallback={<SidebarFallback />}>
            <Sidebar />
          </Suspense>
          <div className="flex min-w-0 flex-1 flex-col">
            <Topbar />
            <main id="main" tabIndex={-1} className="mx-auto w-full max-w-[1400px] flex-1 px-4 pt-8 pb-12 outline-none md:px-8 md:pt-12">
              {children}
            </main>
          </div>
        </div>
        </NavProvider>
        <Suspense>
          <CommandPalette />
        </Suspense>
      </body>
    </html>
  )
}
