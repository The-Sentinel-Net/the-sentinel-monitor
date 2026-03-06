import { useEffect, useRef } from 'react'
import { useAppStore } from '../store'

/**
 * Sync simulation state to/from URL search params.
 * Supports: ?date=2025-10-29&focus=3I/ATLAS&speed=10
 * Writes to URL as state changes (debounced).
 * Reads from URL on mount to restore shared links.
 */
export function useUrlState() {
  const isInitialized = useRef(false)
  const writeTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  // Read URL params on mount — restore state from shared link
  useEffect(() => {
    const params = new URLSearchParams(window.location.search)

    const dateStr = params.get('date')
    const focus = params.get('focus')
    const speed = params.get('speed')

    const store = useAppStore.getState()

    if (dateStr) {
      const parsed = new Date(dateStr)
      if (!isNaN(parsed.getTime())) {
        store.setCurrentDate(parsed)
      }
    }

    if (focus) {
      store.setSelectedObject(focus)
      store.setFlyToObject(focus)
    }

    if (speed) {
      const s = parseFloat(speed)
      if (isFinite(s) && s > 0 && s <= 604800) {
        store.setSpeedMultiplier(s)
      }
    }

    isInitialized.current = true
  }, [])

  // Write state changes to URL (debounced to avoid thrashing)
  useEffect(() => {
    const unsub = useAppStore.subscribe((state, prev) => {
      if (!isInitialized.current) return

      const changed =
        state.currentDate !== prev.currentDate ||
        state.selectedObject !== prev.selectedObject ||
        state.speedMultiplier !== prev.speedMultiplier

      if (!changed) return

      if (writeTimer.current) clearTimeout(writeTimer.current)
      writeTimer.current = setTimeout(() => {
        const params = new URLSearchParams()

        // Format date as YYYY-MM-DD
        const d = state.currentDate
        const yyyy = d.getUTCFullYear()
        const mm = String(d.getUTCMonth() + 1).padStart(2, '0')
        const dd = String(d.getUTCDate()).padStart(2, '0')
        params.set('date', `${yyyy}-${mm}-${dd}`)

        if (state.selectedObject) {
          params.set('focus', state.selectedObject)
        }

        if (state.speedMultiplier !== 1) {
          params.set('speed', String(state.speedMultiplier))
        }

        const newUrl = `${window.location.pathname}?${params.toString()}`
        window.history.replaceState(null, '', newUrl)
      }, 500)
    })

    return () => {
      unsub()
      if (writeTimer.current) clearTimeout(writeTimer.current)
    }
  }, [])
}
