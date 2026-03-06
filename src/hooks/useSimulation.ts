import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { useAppStore, simClock } from '../store'

/**
 * Hook that advances the simulation time each frame.
 *
 * Performance strategy:
 * - simClock.ms is updated every frame for smooth 60 FPS positions
 *   in useFrame consumers (Planet, Comet).
 * - Zustand store (currentDate) is updated at ~10 Hz to drive React UI
 *   (labels, EphemerisBar, Timeline) without a 60 FPS re-render cascade.
 */
export function useSimulation() {
  const lastStateUpdate = useRef(0)
  // Track the last time we pushed to the store to avoid self-triggering updates
  const lastPushedTime = useRef(simClock.ms)

  useFrame((_, delta) => {
    const state = useAppStore.getState()

    if (state.isPaused) {
      // Sync strictly when paused
      simClock.ms = state.currentDate.getTime()
      lastPushedTime.current = simClock.ms
      return
    }

    if (state.isLiveMode) {
      simClock.ms = Date.now()
    } else {
      // Detect external date jumps (e.g. user dragged timeline)
      // Only update if the store time is different from what we last pushed
      const storeMs = state.currentDate.getTime()
      if (storeMs !== lastPushedTime.current) {
        simClock.ms = storeMs
        // Reset the state update timer so the external jump isn't immediately
        // overwritten by a stale tick in the store push block below.
        lastStateUpdate.current = 0
      }

      // Advance high-frequency clock
      // Cap per-frame advance to ~1 day (86.4M ms) to prevent inner planets
      // from teleporting at extreme speeds (1M/s = 2.6M× → 3 days/frame uncapped).
      // At 60fps this gives a visual ceiling of ~60 days/second — still very fast
      // but smooth enough that Mercury (88d period) moves ≤1% of orbit per frame.
      const MAX_MS_PER_FRAME = 86_400_000 // 1 day in ms
      const dt = Math.min(delta, 0.1)
      const msToAdd = Math.min(dt * state.speedMultiplier * 1000, MAX_MS_PER_FRAME)
      simClock.ms += msToAdd
    }

    // Push to React state at ~10 Hz
    const dtForUpdate = Math.min(delta, 0.1)
    lastStateUpdate.current += dtForUpdate
    if (lastStateUpdate.current >= 0.1) {
      lastStateUpdate.current = 0
      const newDate = new Date(simClock.ms)
      // Store the INTEGER timestamp that matches what the Date object holds
      // This prevents the "sawtooth" bug where float simTime !== int date.time
      lastPushedTime.current = newDate.getTime()
      state.setCurrentDate(newDate)
    }
  }, -2)
}
