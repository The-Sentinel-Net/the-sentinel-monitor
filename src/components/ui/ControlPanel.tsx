import { useState, useRef } from 'react'
import { useAppStore } from '../../store'
import { ScreenshotButton } from './ScreenshotButton'

export function ControlPanel() {
  const [expanded, setExpanded] = useState(false)
  const pctRef = useRef<HTMLSpanElement>(null)
  const trackRef = useRef<HTMLDivElement>(null)
  
  const showGrid = useAppStore((s) => s.showGrid)
  const toggleGrid = useAppStore((s) => s.toggleGrid)
  const cameraMode = useAppStore((s) => s.cameraMode)
  const setCameraMode = useAppStore((s) => s.setCameraMode)
  const showInterstellarOrbits = useAppStore((s) => s.showInterstellarOrbits)
  const toggleInterstellarOrbits = useAppStore((s) => s.toggleInterstellarOrbits)
  const showNewComet = useAppStore((s) => s.showNewComet)
  const toggleNewComet = useAppStore((s) => s.toggleNewComet)
  const colorBlindMode = useAppStore((s) => s.colorBlindMode)
  const toggleColorBlindMode = useAppStore((s) => s.toggleColorBlindMode)
  const panelOpacity = useAppStore((s) => s.panelOpacity)
  const setPanelOpacity = useAppStore((s) => s.setPanelOpacity)

  const displaySettings = useAppStore((s) => s.displaySettings)
  const toggleDisplaySetting = useAppStore((s) => s.toggleDisplaySetting)

  const toggleAutoDirector = () => {
    if (cameraMode === 'auto_director') {
      setCameraMode('free')
      useAppStore.getState().setFlyToObject(null)
    } else {
      setCameraMode('auto_director')
    }
  }

  const toggles = [
    { key: 'auto', label: 'AUTO-DIRECTOR', value: cameraMode === 'auto_director', toggle: toggleAutoDirector },
    { key: 'grid', label: 'RADAR GRID', value: showGrid, toggle: toggleGrid },
    { key: 'interstellar', label: '1I/2I COMPARE', value: showInterstellarOrbits, toggle: toggleInterstellarOrbits },
    { key: 'c2026a1', label: 'C/2026 A1', value: showNewComet, toggle: toggleNewComet },
    { key: 'color-blind', label: 'ACCESSIBLE MODE', value: colorBlindMode, toggle: toggleColorBlindMode },
  ]

  const categories: ('planets' | 'comets' | 'asteroids' | 'spacecraft')[] = ['planets', 'comets', 'asteroids', 'spacecraft']
  const settings: ('orbits' | 'labels' | 'trails')[] = ['orbits', 'labels', 'trails']

  return (
    <div className="anim-fade w-full flex flex-col items-end">
      {!expanded ? (
        <button
          onClick={() => setExpanded(true)}
          className="panel px-2 py-1 mono text-[10px] text-[var(--color-text-3)] hover:text-[var(--color-accent)] transition-colors cursor-pointer tracking-wider"
        >
          [ DISPLAY ]
        </button>
      ) : (
        <div className="panel p-0 w-64 shadow-[0_0_20px_rgba(69,162,158,0.15)] border-[var(--color-accent)]/30">
          <div className="relative">
            <div className="hud-corner-tl" />
            <div className="hud-corner-tr" />
            <div className="hud-corner-bl" />
            <div className="hud-corner-br" />

            <div className="flex items-center justify-between px-3 py-2 border-b border-[var(--color-border)] bg-[var(--color-accent)]/5">
              <span className="mono text-[9px] text-[var(--color-accent)] tracking-wider font-bold">DISPLAY SUBSYSTEM</span>
              <button
                onClick={() => setExpanded(false)}
                className="text-[var(--color-text-3)] hover:text-[var(--color-accent)] mono text-[10px] cursor-pointer w-5 h-5 flex items-center justify-center transition-colors"
              >
                x
              </button>
            </div>

            {/* Path Settings Matrix */}
            <div className="px-3 py-3 border-b border-[var(--color-border)]">
              <div className="flex items-center justify-between mb-2">
                <span className="mono text-[9px] text-[var(--color-text-3)] tracking-wider">TELEMETRY LAYERS</span>
              </div>
              
              <div className="grid grid-cols-[1fr_auto_auto_auto] gap-x-4 gap-y-1 mb-1 px-1">
                <div className="mono text-[8px] text-[var(--color-text-3)]/0 text-left">_</div>
                <div className="mono text-[8px] text-[var(--color-accent)] opacity-80 text-center tracking-wider">ORB</div>
                <div className="mono text-[8px] text-[var(--color-accent)] opacity-80 text-center tracking-wider">LBL</div>
                <div className="mono text-[8px] text-[var(--color-accent)] opacity-80 text-center tracking-wider">TRL</div>
              </div>
              
              <div className="space-y-1.5 px-1">
                {categories.map(cat => (
                  <div key={cat} className="grid grid-cols-[1fr_auto_auto_auto] gap-x-4 items-center group">
                    <div className="mono text-[9px] text-[var(--color-text-2)] uppercase tracking-wider group-hover:text-white transition-colors">{cat}</div>
                    {settings.map(setting => {
                      const isActive = displaySettings[cat][setting]
                      return (
                        <button
                          key={setting}
                          onClick={() => toggleDisplaySetting(cat, setting)}
                          className="w-6 flex justify-center py-1 cursor-pointer"
                        >
                          <div className={`w-[7px] h-[7px] transition-all duration-300 ${
                            isActive 
                              ? 'bg-[var(--color-accent)] shadow-[0_0_8px_var(--color-accent)] scale-110' 
                              : 'bg-transparent border border-[var(--color-text-3)]/50 hover:border-[var(--color-accent)]/80'
                          }`} />
                        </button>
                      )
                    })}
                  </div>
                ))}
              </div>
            </div>

            {/* System Toggles */}
            <div className="px-3 py-2 space-y-1">
              {toggles.map((t) => (
                <button
                  key={t.key}
                  onClick={t.toggle}
                  className="flex items-center justify-between w-full group cursor-pointer py-1.5"
                >
                  <span className="mono text-[9px] text-[var(--color-text-3)] group-hover:text-[var(--color-text-2)] transition-colors tracking-wider">
                    {t.label}
                  </span>
                  <div className={`w-[14px] h-[6px] border transition-colors ${t.value ? 'bg-[var(--color-accent)] border-[var(--color-accent)] shadow-[0_0_5px_var(--color-accent)]' : 'bg-transparent border-[var(--color-text-3)]'}`} />
                </button>
              ))}
            </div>

            {/* Glass Opacity */}
            <div className="px-3 py-2.5 border-t border-[var(--color-border)]">
              <div className="flex items-center justify-between mb-2">
                <span className="mono text-[9px] text-[var(--color-text-3)] tracking-wider">GLASS OPACITY</span>
                <span ref={pctRef} className="mono text-[9px] text-[var(--color-accent)] tabular-nums">{Math.round(panelOpacity * 100)}%</span>
              </div>
              <div className="relative">
                {/* Glow track underlay */}
                <div
                  ref={trackRef}
                  className="absolute top-[3px] left-0 h-[2px] rounded-full"
                  style={{
                    width: `${panelOpacity * 100}%`,
                    background: 'linear-gradient(90deg, rgba(69,162,158,0.4), rgba(69,162,158,0.8))',
                    boxShadow: '0 0 8px rgba(69,162,158,0.4)',
                  }}
                />
                <input
                  type="range"
                  min="0"
                  max="100"
                  defaultValue={Math.round(panelOpacity * 100)}
                  onInput={(e) => {
                    const v = Number((e.target as HTMLInputElement).value)
                    const o = Math.max(0.06, v / 100)
                    // Direct DOM updates — zero React re-renders
                    const overlay = document.getElementById('ui-overlay')
                    if (overlay) overlay.style.opacity = String(o)
                    if (pctRef.current) pctRef.current.textContent = `${v}%`
                    if (trackRef.current) trackRef.current.style.width = `${v}%`
                  }}
                  onPointerUp={(e) => {
                    // Commit to store only on release
                    setPanelOpacity(Number((e.target as HTMLInputElement).value) / 100)
                  }}
                  onChange={() => { }} // React requires this for controlled warning suppression
                  className="w-full relative z-10"
                  style={{ background: 'rgba(255,255,255,0.06)' }}
                />
              </div>
            </div>

            {/* Capture */}
            <div className="px-3 py-2 border-t border-[var(--color-border)]">
              <ScreenshotButton />
            </div>

            {/* Controls hint */}
            <div className="px-3 py-2 border-t border-[var(--color-border)] bg-[var(--color-background)]/50">
              <div className="mono text-[9px] text-[var(--color-text-3)] opacity-60 leading-[1.6]">
                [ DRAG ] ORBIT <span className="mx-1 text-[var(--color-text-3)] opacity-30">|</span>
                [ SCRL ] ZOOM <br />
                [ R-DRG ] PAN <span className="mx-1 text-[var(--color-text-3)] opacity-30">|</span>
                [ SPC ] PAUSE
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

