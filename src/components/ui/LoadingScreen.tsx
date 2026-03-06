import { useState, useEffect } from 'react'
import * as THREE from 'three'

export function LoadingScreen() {
  const [active, setActive] = useState(true)
  const [progress, setProgress] = useState(0)

  useEffect(() => {
    THREE.DefaultLoadingManager.onStart = () => setActive(true)
    THREE.DefaultLoadingManager.onLoad = () => {
      setTimeout(() => setActive(false), 300)
    }
    THREE.DefaultLoadingManager.onProgress = (_url, itemsLoaded, itemsTotal) => {
      setProgress((itemsLoaded / itemsTotal) * 100)
    }
  }, [])

  if (!active) return null

  return (
    <div className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-[var(--color-bg-primary)]">
      {/* HUD crosshair */}
      <div className="relative w-16 h-16 mb-6">
        {/* Outer frame */}
        <div className="absolute inset-0 border border-[var(--color-border)]" />
        {/* Corner marks */}
        <div className="hud-corner-tl" />
        <div className="hud-corner-tr" />
        <div className="hud-corner-bl" />
        <div className="hud-corner-br" />
        {/* Center dot */}
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[5px] h-[5px] bg-[var(--color-accent)]" />
        {/* Crosshair lines */}
        <div className="absolute top-1/2 left-0 right-0 h-px bg-[var(--color-accent)] opacity-20" />
        <div className="absolute left-1/2 top-0 bottom-0 w-px bg-[var(--color-accent)] opacity-20" />
        {/* Scanning line */}
        <div className="absolute left-0 right-0 h-px bg-[var(--color-accent)] opacity-30" style={{ animation: 'scan 2s ease-in-out infinite' }} />
      </div>
      <div className="mono text-[12px] text-[var(--color-accent)] tracking-wider">THE SENTINEL MONITOR</div>
      <div className="mono text-[9px] text-[var(--color-text-3)] mt-1.5 tracking-wider">
        INITIALIZING MISSION CONTROL... {Math.round(progress)}%
      </div>
    </div>
  )
}
