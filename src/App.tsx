import React, { Suspense, useEffect } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import { OrbitControls, AdaptiveEvents, AdaptiveDpr } from '@react-three/drei'
import { EffectComposer, Bloom, Vignette, ChromaticAberration, ToneMapping } from '@react-three/postprocessing'
import { ToneMappingMode } from 'postprocessing'
import { SolarSystem } from './components/scene/SolarSystem'
import { CameraController } from './components/scene/CameraController'
import { InfoPanel } from './components/ui/InfoPanel'
import { ControlPanel } from './components/ui/ControlPanel'
import { ObjectBrowser } from './components/ui/ObjectBrowser'
import { Timeline } from './components/ui/Timeline'
import { EphemerisBar } from './components/ui/EphemerisBar'
import { LoadingScreen } from './components/ui/LoadingScreen'
import { useNasaData } from './hooks/useNasaData'
import { useUrlState } from './hooks/useUrlState'
import { useAppStore } from './store'
import { SentinelPanel } from './components/sentinel/SentinelPanel'
import { GlobalSystemPanel } from './components/ui/GlobalSystemPanel'
import { usePerformanceTier, useFpsMonitor } from './hooks/usePerformanceTier'

function KeyboardHandler() {
  // ... existing component logic ...
  const togglePause = useAppStore((s) => s.togglePause)
  const setPaused = useAppStore((s) => s.setPaused)
  const speed = useAppStore((s) => s.speedMultiplier)
  const setSpeed = useAppStore((s) => s.setSpeedMultiplier)
  const setLiveMode = useAppStore((s) => s.setLiveMode)

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement) return
      switch (e.code) {
        case 'Space':
          e.preventDefault()
          togglePause()
          break
        case 'ArrowUp':
          e.preventDefault()
          setLiveMode(false)
          setPaused(false)
          // Accelerate simulation up to 1W/s (604800)
          setSpeed(Math.min(604800, speed * 3))
          break
        case 'ArrowDown':
          e.preventDefault()
          setLiveMode(false)
          setPaused(false)
          setSpeed(Math.max(1, speed / 3))
          break
      }
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [togglePause, setPaused, speed, setSpeed, setLiveMode])

  return null
}

/** Monitors performance and handles auto-downgrade */
function PerformanceController() {
  usePerformanceTier()
  const tick = useFpsMonitor()
  useFrame(tick)
  return <AdaptiveDpr pixelated />
}

function PostProcessingController() {
  const quality = useAppStore((s) => s.qualitySettings)
  const initialOffset = React.useMemo<[number, number]>(() => [0.0004, 0.0004], [])

  if (!quality) return <></>

  // ALWAYS keep EffectComposer mounted to prevent WebGL pipeline tearing (black screen)
  // when the auto-downgrade monitor switches tiers on the fly.
  const isEnabled = quality.postprocessing !== 'none'

  return (
    <EffectComposer enabled={isEnabled} multisampling={quality.msaaSamples}>
      {quality.postprocessing !== 'none' ? (
        <Bloom
          luminanceThreshold={0.2}
          luminanceSmoothing={0.9}
          intensity={quality.bloomIntensity}
          mipmapBlur
        />
      ) : <></>}
      {quality.postprocessing === 'full' ? (
        <Vignette
          offset={0.3}
          darkness={0.55}
        />
      ) : <></>}
      {quality.postprocessing === 'full' ? (
        <ChromaticAberration
          offset={initialOffset as any}
          radialModulation
          modulationOffset={0.5}
        />
      ) : <></>}
      {/* We always include ToneMapping so the color space doesn't drastically jump,
          even if postprocessing is technically bypassed when enabled=false, 
          R3F's native tone mapping will take over. */}
      {/* @ts-ignore - R3F postprocessing type mismatch for ToneMapping */}
      <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
    </EffectComposer>
  )
}

export default function App() {
  useNasaData()
  useUrlState()
  const colorBlindMode = useAppStore((s) => s.colorBlindMode)
  const panelOpacity = useAppStore((s) => s.panelOpacity)
  const quality = useAppStore((s) => s.qualitySettings)

  return (
    <div
      className={`w-full h-full relative bg-[var(--color-bg-primary)] ${colorBlindMode ? 'theme-color-blind' : ''}`}
    >
      {/* 3D Canvas */}
      <Canvas
        camera={{ position: [6, 5, 10], fov: 48, near: 0.01, far: 50000 }}
        gl={{
          antialias: false,
          alpha: false,
          powerPreference: 'high-performance',
          preserveDrawingBuffer: true,
          logarithmicDepthBuffer: true
        }}
        dpr={quality?.dpr ?? [1, 2]}
        shadows={!!quality && quality.shadowMapSize > 0}
      >
        <PerformanceController />
        <AdaptiveEvents />
        <fog attach="fog" args={['#06070a', 120, 450]} />

        <Suspense fallback={null}>
          <SolarSystem />
        </Suspense>

        <OrbitControls
          makeDefault
          enableDamping
          dampingFactor={0.06}
          rotateSpeed={0.4}
          zoomSpeed={0.7}
          panSpeed={0.4}
          minDistance={0.5}
          maxDistance={120}
          enablePan
          onStart={() => useAppStore.getState().setFlyToObject(null)}
        />
        <CameraController />

        <PostProcessingController />
      </Canvas>

      {/* ── ENTIRE UI OVERLAY — single opacity layer for GPU-composited glass effect ── */}
      <div id="ui-overlay" className="pointer-events-none" style={{ opacity: Math.max(0.06, panelOpacity) }}>

        {/* Persistent Ephemeris Header */}
        <div className="pointer-events-auto">
          <EphemerisBar />
        </div>

        {/* LEFT COLUMN — Data Panel */}
        <div className="pointer-events-auto">
          <InfoPanel />
        </div>

        <div className="pointer-events-auto">
          <GlobalSystemPanel />
        </div>
        <div className="pointer-events-auto">
          <Timeline />
        </div>
        <div className="pointer-events-auto">
          <SentinelPanel />
        </div>

        {/* HUD Corner Markers */}
        <div className="fixed top-[32px] left-0 w-5 h-5 pointer-events-none z-30">
          <div className="absolute top-0 left-0 w-3 h-px bg-[var(--color-accent)] opacity-12" />
          <div className="absolute top-0 left-0 w-px h-3 bg-[var(--color-accent)] opacity-12" />
        </div>
        <div className="fixed top-[32px] right-0 w-5 h-5 pointer-events-none z-30">
          <div className="absolute top-0 right-0 w-3 h-px bg-[var(--color-accent)] opacity-12" />
          <div className="absolute top-0 right-0 w-px h-3 bg-[var(--color-accent)] opacity-12" />
        </div>
        <div className="fixed bottom-0 left-0 w-5 h-5 pointer-events-none z-30">
          <div className="absolute bottom-0 left-0 w-3 h-px bg-[var(--color-accent)] opacity-12" />
          <div className="absolute bottom-0 left-0 w-px h-3 bg-[var(--color-accent)] opacity-12" />
        </div>
        <div className="fixed bottom-0 right-0 w-5 h-5 pointer-events-none z-30">
          <div className="absolute bottom-0 right-0 w-3 h-px bg-[var(--color-accent)] opacity-12" />
          <div className="absolute bottom-0 right-0 w-px h-3 bg-[var(--color-accent)] opacity-12" />
        </div>
      </div>

      {/* RIGHT COLUMN — outside opacity wrapper so the glass slider stays visible */}
      <div className="fixed top-[44px] right-3 z-50 flex flex-col items-end gap-2 max-h-[calc(100vh-120px)] overflow-y-auto no-scrollbar">
        <ControlPanel />
        <ObjectBrowser />
      </div>

      <KeyboardHandler />
      <LoadingScreen />

      {/* Attribution */}
      <div className="hidden sm:block fixed bottom-1 right-3 z-[100] mono text-[9px] text-[var(--color-text-3)] pointer-events-none opacity-40">
        NASA/JPL-Caltech &middot; Solar System Scope (CC BY 4.0) &middot; Keplerian Mechanics
      </div>
    </div>
  )
}
