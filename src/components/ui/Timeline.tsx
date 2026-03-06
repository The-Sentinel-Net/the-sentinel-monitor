import { useCallback, useMemo, useRef } from 'react'
import { useAppStore } from '../../store'
import { useSentinelData } from '../../hooks/useSentinelData'
import { SIM_START, SIM_END } from '../../utils/constants'

const SPEEDS = [
  { label: '1x', value: 1 },
  { label: '1H/s', value: 3600 },
  { label: '1D/s', value: 86400 },
  { label: '1W/s', value: 604800 },
  { label: '1M/s', value: 2592000 },
]

const MARKS = [
  { date: new Date('2025-07-01'), label: 'DISCOVERY' },
  { date: new Date('2025-10-29'), label: 'PERIHELION' },
  { date: new Date('2025-12-19'), label: 'EARTH CA' },
  { date: new Date('2026-04-01'), label: 'JUP FLYBY' },
  { date: new Date('2028-01-15'), label: 'SAT ZONE' },
  { date: new Date('2031-06-01'), label: 'OUTER SYS' },
]

const GLOBAL_EVENTS = [
  { date: new Date('2025-11-15T14:30:00Z'), type: 'flare', label: 'X-CLASS FLARE' },
  { date: new Date('2025-12-05T08:15:00Z'), type: 'fireball', label: 'ATMOSPHERIC IMPACT' },
  { date: new Date('2026-02-12T22:00:00Z'), type: 'cme', label: 'EARTH-DIRECTED CME' },
]

export function Timeline() {
  const { briefings } = useSentinelData()
  const setSentinelPanelOpen = useAppStore((s) => s.setSentinelPanelOpen)
  const setSelectedBriefingDate = useAppStore((s) => s.setSelectedBriefingDate)
  const currentDate = useAppStore((s) => s.currentDate)
  const setCurrentDate = useAppStore((s) => s.setCurrentDate)
  const speed = useAppStore((s) => s.speedMultiplier)
  const setSpeed = useAppStore((s) => s.setSpeedMultiplier)
  const isPaused = useAppStore((s) => s.isPaused)
  const togglePause = useAppStore((s) => s.togglePause)
  const setPaused = useAppStore((s) => s.setPaused)
  const isLiveMode = useAppStore((s) => s.isLiveMode)
  const setLiveMode = useAppStore((s) => s.setLiveMode)

  const wasPlayingRef = useRef(false)

  const t0 = SIM_START.getTime()
  const t1 = SIM_END.getTime()
  const range = t1 - t0

  const progress = useMemo(
    () => Math.max(0, Math.min(1, (currentDate.getTime() - t0) / range)),
    [currentDate, t0, range]
  )

  const onSliderDown = useCallback(() => {
    wasPlayingRef.current = !useAppStore.getState().isPaused
    setPaused(true)
  }, [setPaused])

  const onSliderUp = useCallback(() => {
    if (wasPlayingRef.current) setPaused(false)
  }, [setPaused])

  const onSlide = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      setLiveMode(false)
      setCurrentDate(new Date(t0 + parseFloat(e.target.value) * range))
    },
    [t0, range, setCurrentDate, setLiveMode]
  )

  const fmtDate = (d: Date) =>
    d.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' })
  const fmtTime = (d: Date) =>
    d.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false })

  const goLive = useCallback(() => {
    setLiveMode(true)
    setCurrentDate(new Date())
    setSpeed(1)
    setPaused(false)
  }, [setLiveMode, setCurrentDate, setSpeed, setPaused])

  const isLiveNow = isLiveMode && !isPaused
  const statusText = isPaused ? 'PAUSED' : (isLiveNow ? 'LIVE NOW' : 'PLAYING')

  return (
    <div className="fixed bottom-3 left-1/2 -translate-x-1/2 z-50 w-[min(96vw,700px)] panel anim-up">
      <div className="relative">
        <div className="hud-corner-tl" />
        <div className="hud-corner-tr" />
        <div className="hud-corner-bl" />
        <div className="hud-corner-br" />

        <div className="px-3 sm:px-4 py-2 sm:py-2.5">
          {/* Top row: date + speed controls */}
          <div className="flex items-center justify-between mb-2 sm:mb-2.5">
            <div className="flex items-center gap-2 sm:gap-2.5">
              <span className="mono text-[10px] sm:text-[12px] text-[var(--color-text-1)] tracking-tight">
                {fmtDate(currentDate)} {fmtTime(currentDate)}
              </span>
              <span className={`mono text-[9px] sm:text-[10px] tracking-wider ${isPaused ? 'text-[var(--color-orange)]' : (isLiveNow ? 'text-[#00e5ff] animate-pulse drop-shadow-[0_0_5px_#00e5ff]' : 'text-[var(--color-accent)]')}`}>
                {statusText}
              </span>
            </div>

            <div className="flex items-center gap-2.5 sm:gap-2.5">
              <button
                onClick={goLive}
                className={`px-2 py-1 border text-[10px] sm:text-[10px] transition-all cursor-pointer mr-2 ${isLiveNow
                  ? 'border-transparent bg-[#00e5ff] text-black shadow-[0_0_10px_#00e5ff]'
                  : 'border-[var(--color-accent)] text-[var(--color-accent)] hover:bg-[var(--color-accent)] hover:text-black hover:shadow-[0_0_10px_var(--color-accent)]'
                  }`}
              >
                LIVE
              </button>
              <button
                onClick={togglePause}
                className="w-8 h-8 sm:w-6 sm:h-6 flex items-center justify-center border border-[var(--color-border)] text-[var(--color-accent)] text-[12px] sm:text-[10px] hover:border-[var(--color-accent)] hover:bg-[rgba(69,162,158,0.1)] hover:shadow-[0_0_8px_rgba(69,162,158,0.2)] transition-all cursor-pointer"
              >
                {isPaused ? '>' : '||'}
              </button>

              <div className="flex border border-[var(--color-border)]">
                {SPEEDS.map((s) => (
                  <button
                    key={s.value}
                    onClick={() => { setSpeed(s.value); setLiveMode(false); setPaused(false) }}
                    className={`px-2 sm:px-2.5 py-2 sm:py-1.5 mono text-[9px] sm:text-[9px] transition-all cursor-pointer tracking-wider border-r border-[var(--color-border)] last:border-r-0 ${speed === s.value
                      ? 'text-[var(--color-accent)] bg-[rgba(69,162,158,0.1)] shadow-[inset_0_0_8px_rgba(69,162,158,0.2)]'
                      : 'text-[var(--color-text-3)] hover:text-[var(--color-text-1)] hover:bg-[rgba(255,255,255,0.02)]'
                      }`}
                  >
                    {s.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Slider with marks */}
          <div className="relative pt-3.5">
            {/* Science event tick marks */}
            <div className="absolute top-0 left-0 w-full pointer-events-none">
              {MARKS.map((m) => {
                const pct = ((m.date.getTime() - t0) / range) * 100
                if (pct < 0 || pct > 100) return null
                return (
                  <div
                    key={m.label}
                    className="absolute flex flex-col items-center"
                    style={{ left: `${pct}%`, transform: 'translateX(-50%)' }}
                  >
                    <div className="mono text-[9px] text-[var(--color-text-3)] whitespace-nowrap mb-px tracking-wider">
                      {m.label}
                    </div>
                    <div className="w-px h-1.5 bg-[var(--color-accent)] opacity-20" />
                  </div>
                )
              })}

              {/* Intel Markers */}
              {briefings.map((dateStr) => {
                const date = new Date(dateStr)
                const pct = ((date.getTime() - t0) / range) * 100
                if (pct < 0 || pct > 100) return null
                return (
                  <button
                    key={dateStr}
                    onClick={() => {
                      setPaused(true)
                      setCurrentDate(date)
                      setSelectedBriefingDate(dateStr)
                      setSentinelPanelOpen(true)
                    }}
                    className="absolute top-3 w-4 h-4 -ml-2 flex items-center justify-center group cursor-pointer z-50 hover:scale-125 transition-transform pointer-events-auto"
                    style={{ left: `${pct}%` }}
                    title={`Intelligence Briefing: ${dateStr}`}
                  >
                    <div className="w-2 h-2 rounded-full bg-teal-400 shadow-[0_0_10px_rgba(45,212,191,0.8)] animate-pulse" />
                  </button>
                )
              })}

              {/* Global Event Markers */}
              {GLOBAL_EVENTS.map((m, i) => {
                const pct = ((m.date.getTime() - t0) / range) * 100
                if (pct < 0 || pct > 100) return null

                const isFireball = m.type === 'fireball'
                const colorClass = isFireball ? 'bg-[var(--color-orange)] shadow-[0_0_10px_rgba(255,109,0,0.8)]' : 'bg-[#ecc94b] shadow-[0_0_10px_rgba(236,201,75,0.8)]'

                return (
                  <button
                    key={'global-evt-' + i}
                    onClick={() => {
                      setPaused(true)
                      setCurrentDate(m.date)
                      useAppStore.getState().setGlobalPanelOpen(true)
                    }}
                    className="absolute top-3 w-4 h-4 -ml-2 flex flex-col items-center justify-center group cursor-pointer z-50 hover:scale-125 transition-transform pointer-events-auto"
                    style={{ left: `${pct}%` }}
                    title={m.label}
                  >
                    <div className={`w-1.5 h-1.5 rounded-full ${colorClass} animate-pulse`} />
                  </button>
                )
              })}


            </div>

            <input
              type="range"
              min={0}
              max={1}
              step={0.0001}
              value={progress}
              onChange={onSlide}
              onPointerDown={onSliderDown}
              onPointerUp={onSliderUp}
              className="w-full"
              style={{
                background: `linear-gradient(to right, var(--color-accent) ${progress * 100}%, rgba(69,162,158,0.08) ${progress * 100}%)`,
              }}
            />

          </div>

          {/* Event jump buttons */}
          <div className="flex items-center mt-2 sm:mt-2.5">
            <div className="flex gap-2 sm:gap-2.5 flex-wrap">
              {MARKS.map((m) => (
                <button
                  key={m.label}
                  onClick={() => { setCurrentDate(m.date); setLiveMode(false) }}
                  className="mono text-[9px] sm:text-[9px] text-[var(--color-text-3)] hover:text-[var(--color-accent)] hover:border-[var(--color-accent-dim)] hover:bg-[rgba(69,162,158,0.05)] px-2 sm:px-3 py-2 sm:py-1.5 border border-[var(--color-border)] transition-all cursor-pointer tracking-wider"
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
