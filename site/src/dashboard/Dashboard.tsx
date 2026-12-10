import { useLayoutEffect, useRef } from 'react'
import { initCharts, initReveals, initSmoothScroll, ScrollTrigger } from '../lib/motion'
import { Footer } from '../sections/Footer'
import { Nav } from '../sections/Nav'
import { dashNav, header } from './copy'
import { Activity } from './sections/Activity'
import { Decisions } from './sections/Decisions'
import { Evals } from './sections/Evals'
import { Header } from './sections/Header'
import { Issues } from './sections/Issues'
import { Labelling } from './sections/Labelling'
import { Milestones } from './sections/Milestones'
import { Pipeline } from './sections/Pipeline'
import { RealSynthetic } from './sections/RealSynthetic'

export function Dashboard() {
  const main = useRef<HTMLElement>(null)

  useLayoutEffect(() => {
    const stopScroll = initSmoothScroll()
    const stopReveals = main.current ? initReveals(main.current) : () => {}
    const stopCharts = main.current ? initCharts(main.current) : () => {}
    document.fonts.ready.then(() => ScrollTrigger.refresh())
    return () => {
      stopCharts()
      stopReveals()
      stopScroll()
    }
  }, [])

  return (
    <>
      <Nav
        links={[{ label: header.launch, href: import.meta.env.BASE_URL }, ...dashNav]}
        homeHref={import.meta.env.BASE_URL}
        homeLabel="Plumbline launch page"
      />
      <main id="main" ref={main}>
        <Header />
        <Milestones />
        <Pipeline />
        <Issues />
        <RealSynthetic />
        <Labelling />
        <Evals />
        <Decisions />
        <Activity />
      </main>
      <Footer />
    </>
  )
}
