import { useMemo } from 'react'
import { useAppStore } from '../../store'
import { COMET_3I_ATLAS, dateToJD, SCENE_SCALE } from '../../utils/constants'
import { orbitalPosition } from '../../utils/orbital'

export function EphemerisBar() {
  const currentDate = useAppStore((s) => s.currentDate)
  const selectedObject = useAppStore((s) => s.selectedObject)
  const apiStatus = useAppStore((s) => s.apiStatus)
  const globalPanelOpen = useAppStore((s) => s.globalPanelOpen)
  const setGlobalPanelOpen = useAppStore((s) => s.setGlobalPanelOpen)

  const stats = useMemo(() => {
    const jd = dateToJD(currentDate)
    const pos = orbitalPosition(COMET_3I_ATLAS.orbitalElements, jd)
    const dSun = pos.length() / SCENE_SCALE

    // Approximate Earth position
    const earthAngle = ((jd - 2451545.0) / 365.25) * 2 * Math.PI
    const ex = Math.cos(earthAngle) * SCENE_SCALE
    const ez = -Math.sin(earthAngle) * SCENE_SCALE
    const dx = pos.x - ex, dz = pos.z - ez
    const dEarth = Math.sqrt(dx * dx + pos.y * pos.y + dz * dz) / SCENE_SCALE

    // Vis-viva velocity
    const mu = 4 * Math.PI * Math.PI
    const a = Math.abs(COMET_3I_ATLAS.orbitalElements.a)
    const v = Math.sqrt(mu * (2 / dSun + 1 / a)) * 149597870.7 / (365.25 * 86400)

    return { dSun: dSun.toFixed(3), dEarth: dEarth.toFixed(3), v: v.toFixed(1), jd: jd.toFixed(2) }
  }, [currentDate])

  const fmtDate = (d: Date) =>
    d.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' })
  const fmtTime = (d: Date) =>
    d.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false })

  const statusColor = apiStatus === 'success'
    ? 'bg-[var(--color-accent)]'
    : apiStatus === 'loading'
      ? 'bg-[var(--color-orange)] animate-pulse'
      : apiStatus === 'error'
        ? 'bg-[var(--color-orange)]'
        : 'bg-[var(--color-text-3)]'

  return (
    <div className="fixed top-0 left-0 right-0 z-50 h-[34px] flex items-center justify-between px-4 sm:px-8 bg-[rgba(6,7,10,0.92)] border-b border-[var(--color-border)]" style={{ backdropFilter: 'blur(16px)' }}>
      {/* Left: System ID + Status */}
      <div className="flex items-center gap-2 sm:gap-3 min-w-0">
        <div className="flex items-center gap-2 shrink-0">
          <span className="mono text-[9px] sm:text-[10px] text-[var(--color-accent)] tracking-widest font-medium">THE SENTINEL NETWORK</span>
          <div className={`w-[5px] h-[5px] ${statusColor}`} />
        </div>
        <div className="w-px h-3 bg-[var(--color-border)] hidden sm:block" />
        <span className="mono text-[10px] text-[var(--color-text-3)] hidden sm:block">
          {selectedObject ?? 'SOLAR SYSTEM'}
        </span>
      </div>

      {/* Center: Date + JD */}
      <div className="flex items-center gap-2 sm:gap-3">
        <span className="mono text-[10px] sm:text-[10px] text-[var(--color-text-1)]">
          {fmtDate(currentDate)}
        </span>
        <span className="mono text-[10px] text-[var(--color-text-3)] hidden sm:inline">
          {fmtTime(currentDate)} UTC
        </span>
        <div className="w-px h-3 bg-[var(--color-border)] hidden md:block" />
        <span className="mono text-[10px] text-[var(--color-text-3)] hidden md:inline">
          JD {stats.jd}
        </span>
      </div>

      {/* Right: Live 3I/ATLAS telemetry + Sentinel link */}
      <div className="flex items-center gap-2 sm:gap-3">
        <div className="hidden lg:flex items-center gap-3">
          <EphItem label="3I SUN" value={`${stats.dSun} AU`} />
          <div className="w-px h-3 bg-[var(--color-border)]" />
          <EphItem label="3I EARTH" value={`${stats.dEarth} AU`} />
          <div className="w-px h-3 bg-[var(--color-border)]" />
          <EphItem label="VEL" value={`${stats.v} km/s`} />
          <div className="w-px h-3 bg-[var(--color-border)]" />
        </div>
        <button
          onClick={() => setGlobalPanelOpen(!globalPanelOpen)}
          className={`mono text-[9px] sm:text-[10px] tracking-wider transition-all cursor-pointer px-2 py-1 border ${globalPanelOpen
            ? 'text-[var(--color-accent)] border-[var(--color-accent)] bg-[rgba(69,162,158,0.1)] shadow-[0_0_8px_rgba(69,162,158,0.3)]'
            : 'text-[var(--color-text-2)] border-[var(--color-border)] hover:text-[var(--color-text-1)] hover:border-[var(--color-accent-dim)]'
            }`}
        >
          [ NETWORK EVENTS ]
        </button>
        <div className="w-px h-3 bg-[var(--color-border)]" />
        <a
          href="https://thesentinelnetwork.substack.com/"
          target="_blank"
          rel="noopener noreferrer"
          className="mono text-[9px] sm:text-[10px] text-[var(--color-orange-dim)] hover:text-[var(--color-orange)] tracking-wider transition-colors cursor-pointer"
        >
          The Sentinel Report
        </a>
      </div>
    </div>
  )
}

function EphItem({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center gap-2.5">
      <span className="mono text-[9px] text-[var(--color-text-3)] tracking-wider">{label}</span>
      <span className="mono text-[10px] text-[var(--color-accent)]">{value}</span>
    </div>
  )
}
