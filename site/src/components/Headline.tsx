import type { ElementType } from 'react'

type Props = {
  lines: readonly string[]
  as?: ElementType
  className?: string
  id?: string
  /** Let initReveals animate it on scroll. Turn off when a section runs its own timeline. */
  reveal?: boolean
}

/** A headline whose lines reveal one by one from behind a mask (see initReveals). */
export function Headline({ lines, as: Tag = 'h2', className = '', id, reveal = true }: Props) {
  return (
    <Tag id={id} data-lines={reveal ? '' : undefined} className={className}>
      {lines.map((line, i) => (
        <span key={i} className="line-mask">
          <span>{line}</span>
        </span>
      ))}
    </Tag>
  )
}
