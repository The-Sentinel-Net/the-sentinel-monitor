import { create } from 'zustand'
import * as THREE from 'three'
import { SIM_DEFAULT } from '../utils/constants'

/**
 * High-frequency simulation clock (milliseconds since epoch).
 * Updated every frame in useSimulation for smooth 60 FPS positions.
 * Read by useFrame consumers via direct import — bypasses React.
 */
export const simClock = { ms: SIM_DEFAULT.getTime() }

interface AppState {
  // Simulation time
  currentDate: Date
  setCurrentDate: (date: Date) => void

  // Playback
  speedMultiplier: number
  setSpeedMultiplier: (speed: number) => void
  isPaused: boolean
  togglePause: () => void
  setPaused: (paused: boolean) => void

  isLiveMode: boolean
  setLiveMode: (live: boolean) => void

  // Selection
  selectedObject: string | null
  setSelectedObject: (name: string | null) => void

  // Camera
  cameraTarget: THREE.Vector3
  setCameraTarget: (target: THREE.Vector3) => void
  cameraMode: 'free' | 'follow' | 'auto_director'
  setCameraMode: (mode: 'free' | 'follow' | 'auto_director') => void
  flyToObject: string | null
  setFlyToObject: (name: string | null) => void
  flyRequestId: number

  // Interstellar comparison
  showInterstellarOrbits: boolean
  toggleInterstellarOrbits: () => void

  // New Comet (C/2026 A1)
  showNewComet: boolean
  toggleNewComet: () => void

  // Screenshot
  screenshotRequested: boolean
  requestScreenshot: () => void
  clearScreenshot: () => void

  // Visualization toggles (Master)
  showOrbits: boolean
  toggleOrbits: () => void
  showLabels: boolean
  toggleLabels: () => void
  showTrail: boolean
  toggleTrail: () => void
  showGrid: boolean
  toggleGrid: () => void

  // Granular Display Settings
  displaySettings: {
    planets: { orbits: boolean; labels: boolean; trails: boolean }
    comets: { orbits: boolean; labels: boolean; trails: boolean }
    asteroids: { orbits: boolean; labels: boolean; trails: boolean }
    spacecraft: { orbits: boolean; labels: boolean; trails: boolean }
  }
  toggleDisplaySetting: (category: 'planets' | 'comets' | 'asteroids' | 'spacecraft', setting: 'orbits' | 'labels' | 'trails') => void

  // Info panel
  infoPanelOpen: boolean
  setInfoPanelOpen: (open: boolean) => void

  // Substack overlay
  substackOpen: boolean
  setSubstackOpen: (open: boolean) => void

  // NASA API data
  nasaData: Record<string, unknown> | null
  setNasaData: (data: Record<string, unknown> | null) => void
  apiStatus: 'idle' | 'loading' | 'success' | 'error'
  setApiStatus: (status: 'idle' | 'loading' | 'success' | 'error') => void
  // Sentinel Watch
  sentinelPanelOpen: boolean
  setSentinelPanelOpen: (open: boolean) => void
  selectedBriefingDate: string | null
  setSelectedBriefingDate: (date: string | null) => void

  // Global System Panel
  globalPanelOpen: boolean
  setGlobalPanelOpen: (open: boolean) => void

  // Accessibility
  colorBlindMode: boolean
  toggleColorBlindMode: () => void

  // Panel glass opacity
  panelOpacity: number
  setPanelOpacity: (opacity: number) => void

  // Dynamic objects loaded from NASA APIs
  dynamicNeos: import('../types').DynamicNeoData[]
  addDynamicNeo: (neo: import('../types').DynamicNeoData) => void

  // Space Weather
  cmeData: any[]
  setCmeData: (data: any[]) => void

  // Performance/Quality settings
  qualitySettings: import('../hooks/usePerformanceTier').QualitySettings | null
  setQualitySettings: (settings: import('../hooks/usePerformanceTier').QualitySettings) => void
  qualityTierOverride: import('../hooks/usePerformanceTier').QualityTier | null
  setQualityTierOverride: (tier: import('../hooks/usePerformanceTier').QualityTier | null) => void
}

export const useAppStore = create<AppState>((set) => ({
  // ... existing fields ...
  currentDate: SIM_DEFAULT,
  setCurrentDate: (date) => set({ currentDate: date }),

  speedMultiplier: 86400,
  setSpeedMultiplier: (speed) => set({ speedMultiplier: speed }),
  isPaused: false,
  togglePause: () => set((s) => ({ isPaused: !s.isPaused, isLiveMode: false })),
  setPaused: (paused) => set({ isPaused: paused, isLiveMode: paused ? false : useAppStore.getState().isLiveMode }),

  isLiveMode: false,
  setLiveMode: (live) => set({ isLiveMode: live }),

  selectedObject: '3I/ATLAS',
  setSelectedObject: (name) => set({ selectedObject: name }),

  cameraTarget: new THREE.Vector3(0, 0, 0),
  setCameraTarget: (target) => set({ cameraTarget: target }),
  cameraMode: 'free',
  setCameraMode: (mode) => set({ cameraMode: mode }),
  flyToObject: null,
  flyRequestId: 0,
  setFlyToObject: (name) => set((s) => ({
    flyToObject: name,
    cameraMode: s.cameraMode === 'auto_director' ? 'auto_director' : (name ? 'follow' : 'free'),
    flyRequestId: s.flyRequestId + 1
  })),

  showInterstellarOrbits: false,
  toggleInterstellarOrbits: () => set((s) => ({ showInterstellarOrbits: !s.showInterstellarOrbits })),

  showNewComet: true,
  toggleNewComet: () => set((s) => ({ showNewComet: !s.showNewComet })),

  screenshotRequested: false,
  requestScreenshot: () => set({ screenshotRequested: true }),
  clearScreenshot: () => set({ screenshotRequested: false }),

  showOrbits: true,
  toggleOrbits: () => set((s) => ({ showOrbits: !s.showOrbits })),
  showLabels: true,
  toggleLabels: () => set((s) => ({ showLabels: !s.showLabels })),
  showTrail: true,
  toggleTrail: () => set((s) => ({ showTrail: !s.showTrail })),
  showGrid: false,
  toggleGrid: () => set((s) => ({ showGrid: !s.showGrid })),

  displaySettings: {
    planets: { orbits: true, labels: true, trails: true },
    comets: { orbits: true, labels: true, trails: true },
    asteroids: { orbits: false, labels: false, trails: false },
    spacecraft: { orbits: true, labels: true, trails: true },
  },
  toggleDisplaySetting: (category, setting) => set((s) => ({
    displaySettings: {
      ...s.displaySettings,
      [category]: {
        ...s.displaySettings[category],
        [setting]: !s.displaySettings[category][setting]
      }
    }
  })),

  infoPanelOpen: true,
  setInfoPanelOpen: (open) => set({ infoPanelOpen: open }),

  substackOpen: false,
  setSubstackOpen: (open) => set({ substackOpen: open }),

  nasaData: null,
  setNasaData: (data) => set({ nasaData: data }),
  apiStatus: 'idle',
  setApiStatus: (status) => set({ apiStatus: status }),

  sentinelPanelOpen: false,
  setSentinelPanelOpen: (open) => set({ sentinelPanelOpen: open }),
  selectedBriefingDate: null,
  setSelectedBriefingDate: (date) => set({ selectedBriefingDate: date }),

  globalPanelOpen: false,
  setGlobalPanelOpen: (open) => set({ globalPanelOpen: open }),

  colorBlindMode: false,
  toggleColorBlindMode: () => set((s) => ({ colorBlindMode: !s.colorBlindMode })),

  panelOpacity: 0.75,
  setPanelOpacity: (opacity) => set({ panelOpacity: opacity }),

  dynamicNeos: [],
  addDynamicNeo: (neo) => set((s) => {
    // avoid duplicates
    if (s.dynamicNeos.some(n => n.name === neo.name || n.des === neo.des)) {
      return s
    }
    return { dynamicNeos: [...s.dynamicNeos, neo] }
  }),

  cmeData: [],
  setCmeData: (data) => set({ cmeData: data }),

  qualitySettings: null,
  setQualitySettings: (settings) => set({ qualitySettings: settings }),
  qualityTierOverride: null,
  setQualityTierOverride: (tier) => set({ qualityTierOverride: tier }),
}))
