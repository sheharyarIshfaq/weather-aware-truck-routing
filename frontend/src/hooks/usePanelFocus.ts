import { useCallback, useEffect, useRef, useState } from 'react'

const RESTORE_DELAY_MS = 700

// On phones the panel steps aside while the user watches the map, and comes back shortly after.
export function usePanelFocus(narrow: boolean) {
  const [quiet, setQuiet] = useState(false)
  const [collapsed, setCollapsed] = useState(false)
  const timer = useRef(0)

  const onFocusChange = useCallback(
    (focused: boolean) => {
      window.clearTimeout(timer.current)
      setQuiet(focused)
      if (focused) {
        if (narrow) setCollapsed(true)
        return
      }
      timer.current = window.setTimeout(() => setCollapsed(false), RESTORE_DELAY_MS)
    },
    [narrow],
  )

  useEffect(() => () => window.clearTimeout(timer.current), [])

  return {
    quiet,
    collapsed: narrow && collapsed,
    collapse: useCallback(() => setCollapsed(true), []),
    expand: useCallback(() => setCollapsed(false), []),
    onFocusChange,
  }
}
