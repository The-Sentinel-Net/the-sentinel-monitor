import { useEffect } from 'react'
import { useAppStore } from '../store'
import { fetchSBDB, fetchSentryHazards } from '../utils/api'
import { parseSBDBtoNeo } from '../utils/dataMerge'

/**
 * Hook to fetch NASA JPL data for 3I/ATLAS on mount.
 * Falls back to local constants if API is unavailable.
 */
export function useNasaData() {
  const setNasaData = useAppStore((s) => s.setNasaData)
  const setApiStatus = useAppStore((s) => s.setApiStatus)
  const addDynamicNeo = useAppStore((s) => s.addDynamicNeo)
  const nasaData = useAppStore((s) => s.nasaData)
  const apiStatus = useAppStore((s) => s.apiStatus)

  useEffect(() => {
    let cancelled = false

    async function load() {
      setApiStatus('loading')

      // 1. Try multiple designations since interstellar objects can be tricky
      const designations = ['3I', 'C/2025 N1', '3I/ATLAS']
      let data = null

      for (const des of designations) {
        data = await fetchSBDB(des)
        if (data?.object) break
      }

      if (cancelled) return

      if (data?.object) {
        setNasaData(data as unknown as Record<string, unknown>)
        setApiStatus('success')
      } else {
        setApiStatus('error')
        // We still have comprehensive local data in constants.ts
      }

      // 2. Fetch top Sentry Hazards to spawn physically
      try {
        const sentry = await fetchSentryHazards()
        let targets = ['99942', '101955'] // Always include Apophis and Bennu
        if (sentry?.data && !cancelled) {
          // Take top 5 threats
          const topThreats = sentry.data.slice(0, 5).map(t => t.des)
          targets = [...new Set([...targets, ...topThreats])]
        }

        // Fetch them in parallel
        const results = await Promise.all(targets.map(des => fetchSBDB(des)))
        if (!cancelled) {
          for (const neoData of results) {
            if (neoData && neoData.object) {
              const parsedNeo = parseSBDBtoNeo(neoData)
              if (parsedNeo) {
                addDynamicNeo(parsedNeo)
              }
            }
          }
        }
      } catch (err) {
        console.warn("Failed to load dynamic NEOs", err)
      }
    }

    load()
    return () => { cancelled = true }
  }, [setNasaData, setApiStatus, addDynamicNeo])

  return { nasaData, apiStatus }
}
