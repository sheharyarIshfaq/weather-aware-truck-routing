import Box from '@mui/material/Box'
import ButtonBase from '@mui/material/ButtonBase'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { colors } from '../theme.ts'

const FADE_PX = 28

type Props = { children: ReactNode; moreLabel?: string }

export function ScrollArea({ children, moreLabel }: Props) {
  const area = useRef<HTMLDivElement>(null)
  const [edges, setEdges] = useState({ above: false, below: false })

  useEffect(() => {
    const element = area.current
    if (!element) return
    const update = () => {
      const above = element.scrollTop > 1
      const below = element.scrollTop + element.clientHeight < element.scrollHeight - 1
      setEdges((current) => (current.above === above && current.below === below ? current : { above, below }))
    }
    update()
    element.addEventListener('scroll', update, { passive: true })
    const observer = new ResizeObserver(update)
    observer.observe(element)
    for (const child of element.children) observer.observe(child)
    return () => {
      element.removeEventListener('scroll', update)
      observer.disconnect()
    }
  }, [children])

  function scrollDown() {
    const element = area.current
    element?.scrollBy({ top: element.clientHeight * 0.8, behavior: 'smooth' })
  }

  return (
    <Box sx={{ flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column' }}>
      <Box
        ref={area}
        sx={{
          overflow: 'auto',
          flex: 1,
          minHeight: 0,
          maskImage: fadeMask(edges.above, edges.below),
        }}
      >
        {children}
      </Box>
      {moreLabel && (edges.above || edges.below) && (
        <ButtonBase
          onClick={scrollDown}
          tabIndex={edges.below ? 0 : -1}
          aria-hidden={!edges.below}
          sx={{
            gap: 0.5,
            py: 1,
            borderTop: `1px solid ${colors.border}`,
            color: colors.accent,
            fontSize: 14,
            fontWeight: 600,
            visibility: edges.below ? 'visible' : 'hidden',
          }}
        >
          {moreLabel}
          <svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
            <path d="M6 2.5v7M3 6.5l3 3 3-3" />
          </svg>
        </ButtonBase>
      )}
    </Box>
  )
}

function fadeMask(above: boolean, below: boolean) {
  if (!above && !below) return 'none'
  const top = above ? `transparent, #000 ${FADE_PX}px` : '#000, #000'
  const bottom = below ? `#000 calc(100% - ${FADE_PX}px), transparent` : '#000'
  return `linear-gradient(to bottom, ${top}, ${bottom})`
}
