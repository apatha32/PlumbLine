import { roadmap, type Status } from '../content'
import { MaskReveal } from '../components/MaskReveal'
import { SectionHeader } from '../components/SectionHeader'

const chip: Record<Status, string> = {
  Shipped: 'bg-accent text-ink',
  'In progress': 'border border-accent text-accent',
  Planned: 'border border-white/20 text-mute',
}

export function Roadmap() {
  return (
    <section id="build-log" aria-labelledby="build-log-title" className="relative bg-ink">
      <div className="blueprint-grid absolute inset-0" aria-hidden />
      <div className="relative mx-auto max-w-7xl px-5 py-24 md:px-8 md:py-36">
        <SectionHeader
          index="06"
          label={roadmap.label}
          sheet={roadmap.sheet}
          lines={roadmap.headlineLines}
          headingId="build-log-title"
        />
        <div className="grid gap-12 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <MaskReveal
              image="framer"
              sizes="(min-width: 1024px) 480px, 100vw"
              caption={roadmap.photoCaption}
              className="aspect-[4/3] lg:sticky lg:top-28 lg:aspect-[4/5]"
            />
          </div>
          <ol className="relative lg:col-span-7">
            <span aria-hidden className="absolute top-2 bottom-2 left-[7px] w-px bg-white/12" />
            {roadmap.items.map((item, i) => (
              <li key={item.title} data-reveal className="relative grid grid-cols-[1fr_auto] gap-x-4 pb-10 pl-10 last:pb-0">
                <span
                  aria-hidden
                  className={`absolute top-1.5 left-0 size-[15px] rounded-full border ${
                    item.status === 'Shipped' ? 'border-accent bg-accent' : item.status === 'In progress' ? 'border-accent bg-ink' : 'border-white/25 bg-ink'
                  }`}
                />
                <div>
                  <p className="label text-[0.65rem] text-mute">M{String(i).padStart(2, '0')}</p>
                  <h3 className="mt-1 text-2xl font-semibold tracking-tight">{item.title}</h3>
                  <p className="mt-2 max-w-md leading-relaxed text-mute">{item.detail}</p>
                </div>
                <span className={`label h-fit rounded-full px-2.5 py-1 text-[0.65rem] whitespace-nowrap ${chip[item.status]}`}>
                  {item.status === 'In progress' && (
                    <span aria-hidden className="mr-1.5 inline-block size-1.5 animate-pulse rounded-full bg-accent align-middle" />
                  )}
                  {item.status}
                </span>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  )
}
