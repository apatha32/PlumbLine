'use client'

import { createContext, useContext, useState, type ReactNode } from 'react'

// Whether the mobile navigation drawer is open. It lives at the root so the menu button works even
// while the sidebar's data is still streaming in.
const NavContext = createContext<{ open: boolean; setOpen: (open: boolean | ((o: boolean) => boolean)) => void }>({
  open: false,
  setOpen: () => {},
})

export function NavProvider({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false)
  return <NavContext value={{ open, setOpen }}>{children}</NavContext>
}

export const useNav = () => useContext(NavContext)
