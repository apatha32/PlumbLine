import { useLayoutEffect, useRef } from 'react'
import { dividers } from './content'
import { initCharts, initReveals, initSmoothScroll, ScrollTrigger } from './lib/motion'
import { BuildStatus } from './sections/BuildStatus'
import { Architecture } from './sections/Architecture'
import { Divider } from './sections/Divider'
import { Evaluation } from './sections/Evaluation'
import { Features } from './sections/Features'
import { Footer } from './sections/Footer'
import { Hero } from './sections/Hero'
import { Nav } from './sections/Nav'
import { Pipeline } from './sections/Pipeline'
import { Problem } from './sections/Problem'
import { Roadmap } from './sections/Roadmap'

export default function App() {
  const main = useRef<HTMLElement>(null)

  useLayoutEffect(() => {
    const stopScroll = initSmoothScroll()
    const stopReveals = main.current ? initReveals(main.current) : () => {}
    const stopCharts = main.current ? initCharts(main.current) : () => {}
    // web fonts change line heights: re-measure pins and triggers once they land
    document.fonts.ready.then(() => ScrollTrigger.refresh())
    return () => {
      stopCharts()
      stopReveals()
      stopScroll()
    }
  }, [])

  return (
    <>
      <Nav />
      <main id="main" ref={main}>
        <Hero />
        <BuildStatus />
        <Problem />
        <Divider image="steel" caption={dividers.steel.caption} statement={dividers.steel.statement} />
        <Pipeline />
        <Features />
        <Architecture />
        <Evaluation />
        <Roadmap />
      </main>
      <Footer />
    </>
  )
}
