import { useState, useMemo, useEffect, useRef } from 'react'
import { useAppStore } from '../../store'
import { COMET_3I_ATLAS, COMET_C2026_A1, ATLAS_ROTATION, PLANETS, SUN_DATA } from '../../utils/constants'
import { mergeSBDBToCometData } from '../../utils/dataMerge'
import type { NasaSBDBResponse } from '../../types'
import type { CometData } from '../../types'
import { PanelHeader, SectionLabel, Row, Stat, Tag, Callout, StatusDot, HudCorners, CompRow } from './SharedUI'
import { msToJD } from '../../utils/constants'
import { orbitalPosition } from '../../utils/orbital'
import * as THREE from 'three'

type Tab = 'overview' | 'orbit' | 'physical' | 'timeline' | 'approaches'

export function InfoPanel() {
  const [tab, setTab] = useState<Tab>('overview')
  const selectedObject = useAppStore((s) => s.selectedObject)
  const infoPanelOpen = useAppStore((s) => s.infoPanelOpen)
  const setInfoPanelOpen = useAppStore((s) => s.setInfoPanelOpen)
  const apiStatus = useAppStore((s) => s.apiStatus)
  const nasaData = useAppStore((s) => s.nasaData)

  const activeCometData = useMemo(() => {
    return mergeSBDBToCometData(COMET_3I_ATLAS, nasaData as NasaSBDBResponse | null)
  }, [nasaData])

  if (!infoPanelOpen) {
    return (
      <button
        onClick={() => setInfoPanelOpen(true)}
        className="fixed top-[44px] left-3 z-50 panel px-3 py-1.5 mono text-[10px] text-[var(--color-accent-dim)] hover:text-[var(--color-accent)] hover:border-[var(--color-accent)] transition-all cursor-pointer tracking-widest flex items-center gap-1.5"
      >
        <span className="w-[4px] h-[4px] bg-[var(--color-accent)] inline-block" style={{ boxShadow: '0 0 6px var(--color-accent)' }} />
        DATA PANEL
      </button>
    )
  }

  // Non-ATLAS selection (Planets, Sun, or other Comets)
  if (selectedObject && selectedObject !== '3I/ATLAS') {
    return (
      <div className="fixed bottom-0 left-0 right-0 sm:bottom-auto sm:right-auto sm:top-[44px] sm:left-3 z-50 w-full sm:w-[320px] panel anim-up sm:anim-left max-h-[50vh] sm:max-h-[calc(100vh-200px)] flex flex-col">
        <div className="relative">
          <HudCorners />
          <div className="px-3.5 pt-3 pb-2.5">
            <PanelHeader title={selectedObject} onClose={() => setInfoPanelOpen(false)} />
          </div>
          <div className="h-px bg-[var(--color-border)]" />
          <div className="px-3.5 py-3 overflow-y-auto flex-1">
            {selectedObject === 'Sun' ? <SunInfo /> :
              selectedObject === 'C/2026 A1' ? <CometInfo data={COMET_C2026_A1} /> :
                <PlanetInfo name={selectedObject} />
            }
          </div>
          <div className="h-px bg-[var(--color-border)]" />
          <div className="px-3.5 py-2.5">
            <button
              onClick={() => useAppStore.getState().setSelectedObject('3I/ATLAS')}
              className="w-full py-1.5 mono text-[10px] text-[var(--color-accent-dim)] border border-[var(--color-border)] hover:text-[var(--color-accent)] transition-colors cursor-pointer tracking-wider"
            >
              &lt; BACK TO 3I/ATLAS
            </button>
          </div>
        </div>
      </div>
    )
  }

  const tabs: { id: Tab; label: string }[] = [
    { id: 'overview', label: 'OVW' },
    { id: 'orbit', label: 'ORB' },
    { id: 'physical', label: 'PHYS' },
    { id: 'timeline', label: 'LOG' },
    { id: 'approaches', label: 'CA' },
  ]

  return (
    <div className="fixed bottom-0 left-0 right-0 sm:bottom-auto sm:right-auto sm:top-[44px] sm:left-3 z-50 w-full sm:w-[320px] panel anim-up sm:anim-left max-h-[50vh] sm:max-h-[calc(100vh-200px)] flex flex-col">
      <div className="relative">
        <HudCorners />

        {/* Header */}
        <div className="px-3.5 pt-3 pb-2.5">
          <div className="flex items-center justify-between mb-1.5">
            <div className="flex items-center gap-2">
              <h2 className="display text-[14px] font-semibold text-[var(--color-text-1)] tracking-tight">
                3I / ATLAS
              </h2>
              <StatusDot status={apiStatus} />
            </div>
            <button
              onClick={() => setInfoPanelOpen(false)}
              className="text-[var(--color-text-3)] hover:text-[var(--color-accent)] mono text-[10px] cursor-pointer w-5 h-5 flex items-center justify-center transition-colors"
            >
              x
            </button>
          </div>
          <div className="mono text-[9px] text-[var(--color-text-3)] tracking-wider">
            C/2025 N1 // INTERSTELLAR COMET
          </div>

          {/* Tabs */}
          <div className="flex mt-2.5 border border-[var(--color-border)]">
            {tabs.map((t) => (
              <button
                key={t.id}
                onClick={() => setTab(t.id)}
                className={`flex-1 py-1.5 mono text-[9px] transition-all cursor-pointer tracking-wider border-r border-[var(--color-border)] last:border-r-0 relative ${tab === t.id
                  ? 'text-[var(--color-accent)] bg-[rgba(69,162,158,0.05)]'
                  : 'text-[var(--color-text-3)] hover:text-[var(--color-text-1)] hover:bg-[rgba(255,255,255,0.02)]'
                  }`}
              >
                {tab === t.id && (
                  <div className="absolute bottom-0 left-0 right-0 h-[2px] bg-[var(--color-accent)] shadow-[0_-2px_8px_var(--color-accent)]" />
                )}
                {t.label}
              </button>
            ))}
          </div>
        </div>

        {/* Divider */}
        <div className="h-px bg-[var(--color-border)]" />

        {/* Content */}
        <div className="px-3.5 py-3 overflow-y-auto flex-1 space-y-0 max-h-[calc(100vh-260px)]">
          {tab === 'overview' && <OverviewContent data={activeCometData} />}
          {tab === 'orbit' && <OrbitContent data={activeCometData} />}
          {tab === 'physical' && <PhysicalContent data={activeCometData} />}
          {tab === 'timeline' && <TimelineContent data={activeCometData} />}
          {tab === 'approaches' && <ApproachesContent data={activeCometData} />}
        </div>
      </div>
    </div>
  )
}

/* ── Tab Contents ───────────────────────────── */

function OverviewContent({ data }: { data: CometData }) {
  return (
    <div className="space-y-4">
      <div className="flex gap-2 flex-wrap">
        <Tag text="INTERSTELLAR" />
        <Tag text="HYPERBOLIC" />
        <Tag text="3RD DETECTED" />
        <Tag text="ACTIVE" accent />
      </div>

      <p className="text-[10px] text-[var(--color-text-2)] leading-[1.6]">
        The third interstellar object ever observed, discovered{' '}
        <span className="text-[var(--color-text-1)]">July 1, 2025</span> by ATLAS Chile.
        Its eccentricity of <span className="mono text-[var(--color-accent)]">{data.orbitalElements.e.toFixed(3)}</span> confirms
        origin from another star system. It will never return.
      </p>

      <div className="grid grid-cols-2 gap-2">
        <Stat label="ECCENTRICITY" value={data.orbitalElements.e.toFixed(3)} sub="e >> 1 = interstellar" accent />
        <Stat label="PERIHELION" value={`${data.orbitalElements.q.toFixed(3)} AU`} sub="2025-10-29" />
        <Stat label="INCLINATION" value={`${data.orbitalElements.i.toFixed(2)} deg`} sub="Retrograde orbit" />
        <Stat label="EARTH MIN" value="1.798 AU" sub="2025-12-19" />
      </div>

      <SectionLabel text="IDENTIFICATION" />
      <div className="space-y-0">
        <Row label="Discoverer" value={data.discoverer || "ATLAS Survey (Chile, W68)"} />
        <Row label="Designation" value={data.designation} />
        <Row label="Type" value={data.type || "Hyperbolic Comet"} />
        <Row label="Discovery Mag" value="~19.8 (faint)" />
        <Row label="Discovery Method" value="Automated sky survey" />
      </div>
    </div>
  )
}

function OrbitContent({ data }: { data: CometData }) {
  const el = data.orbitalElements
  return (
    <div className="space-y-3">
      <SectionLabel text="KEPLERIAN ELEMENTS" />
      <div className="space-y-0">
        <Row label="Semi-major axis (a)" value={`${el.a} AU`} hint="Negative = hyperbolic" />
        <Row label="Eccentricity (e)" value={el.e.toString()} hint=">> 1 = interstellar" />
        <Row label="Perihelion dist. (q)" value={`${el.q} AU`} />
        <Row label="Inclination (i)" value={`${el.i} deg`} hint="~180 = retrograde" />
        <Row label="Ascending node" value={`${el.om} deg`} />
        <Row label="Arg. perihelion" value={`${el.w} deg`} />
        <Row label="Perihelion date (Tp)" value={el.tp ? `JD ${el.tp.toFixed(2)}` : "2025-10-29"} />
      </div>

      <Callout>
        Eccentricity of {el.e.toFixed(3)} is extraordinary. Bound objects have e &lt; 1;
        even extreme long-period comets barely exceed 1.0. This is unambiguously interstellar —
        the highest eccentricity of any cataloged small body.
      </Callout>

      <SectionLabel text="DERIVED PARAMETERS" />
      <div className="space-y-0">
        <Row label="Orbit class" value="Interstellar / Hyperbolic" />
        <Row label="MOID (Earth)" value="0.363 AU" hint="~54.3M km" />
        <Row label="V-infinity" value="~30 km/s (est.)" hint="Excess hyperbolic velocity" />
        <Row label="Tisserand (Jupiter)" value="Undefined" hint="Unbound orbit" />
      </div>
    </div>
  )
}

function PhysicalContent({ data }: { data: CometData }) {
  const phys = data.physicalData
  return (
    <div className="space-y-3">
      <SectionLabel text="NUCLEUS" />
      <div className="space-y-0">
        <Row label="Diameter (PSF)" value={phys.estimatedDiameter ?? 'Unknown'} />
        <Row label="Abs. magnitude (H)" value={phys.absoluteMagnitude?.toString() ?? '--'} />
        <Row label="Nucleus in flux" value={phys.nucleus ?? '--'} />
      </div>

      <SectionLabel text="ROTATION & JETS" />
      <div className="grid grid-cols-2 gap-2">
        <Stat label="ROT PERIOD (POST)" value={`${ATLAS_ROTATION.postPerihRotPeriodH}h`} sub="Photometric: 7.136h" accent />
        <Stat label="ROT PERIOD (PRE)" value={`${ATLAS_ROTATION.prePerihRotPeriodH}h`} sub="Single polar jet" />
        <Stat label="JET PRECESSION" value={`${ATLAS_ROTATION.jetPrecessionAngle} deg`} sub="Wobble around axis" />
        <Stat label="SPIN AXIS PA" value={`${ATLAS_ROTATION.spinAxisPA} deg`} sub="Sky-projected" />
      </div>
      <div className="space-y-0">
        <Row label="Jet structure" value="Dual jets post-perihelion" hint="Primary anti-sunward + secondary opposing" />
        <Row label="Jet PA period" value={`${ATLAS_ROTATION.postPerihJetPeriodH}h +/- 0.05h`} hint="Scarmato & Loeb 2026" />
        <Row label="Light curve" value={`${ATLAS_ROTATION.lightCurveAmplitude} mag p2p`} hint="Jet-driven, not shape-driven" />
        <Row label="First jet detection" value="Serra-Ricart et al. 2025" hint="TTT / Teide Observatory" />
      </div>

      <SectionLabel text="COMPOSITION & ACTIVITY" />
      <div className="space-y-0">
        <Row label="Primary driver" value="CO2 sublimation" />
        <Row label="Gas species" value={phys.spectralType ?? '--'} />
        <Row label="Coma extent" value={phys.coma ?? '--'} />
        <Row label="Dust particles" value={`~${ATLAS_ROTATION.dustRadiusMicrons}um eff. radius`} />
        <Row label="Dust speed (pre)" value={`~${ATLAS_ROTATION.prePerihEjectionSpeed} m/s`} />
        <Row label="Dust speed (post)" value="30-120 m/s" hint="6-24x pre-perihelion increase" />
        <Row label="Mass flux" value="~5 billion tons/month" hint="SPHEREx Dec 2025" />
      </div>

      <Callout accent="orange">
        Unlike 1I/'Oumuamua (no coma, rocky/metallic), 3I/ATLAS shows active
        cometary outgassing — volatile-rich composition from the outer disk of its home system.
        Post-perihelion H2O emission is 20x brighter than pre-perihelion.
      </Callout>

      <SectionLabel text="INTERSTELLAR OBJECTS CATALOG" />
      <div className="space-y-1">
        <CompRow name="1I/'Oumuamua" year="2017" type="Rocky?" ecc="1.20" />
        <CompRow name="2I/Borisov" year="2019" type="Comet" ecc="3.36" />
        <CompRow name="3I/ATLAS" year="2025" type="Comet" ecc="6.14" active />
      </div>
    </div>
  )
}

function TimelineContent({ data }: { data: CometData }) {
  return (
    <div className="space-y-2.5">
      <SectionLabel text="OBSERVATION LOG" />
      <div className="relative pl-3 border-l border-[var(--color-border)] space-y-3">
        {data.observations.map((obs, i) => (
          <div key={i} className="relative">
            <div className="absolute -left-[13.5px] top-[3px] w-[5px] h-[5px] bg-[var(--color-accent)] opacity-50" />
            <div className="mono text-[10px] text-[var(--color-accent-dim)] mb-px tracking-wider">{obs.date}</div>
            <div className="display text-[10px] text-[var(--color-text-1)] font-medium">{obs.telescope}</div>
            <div className="text-[10px] text-[var(--color-text-3)] leading-[1.5] mt-0.5">{obs.description}</div>
          </div>
        ))}
      </div>
      <Callout>
        IAU designated {data.designation} for a Global Outreach Campaign,
        coordinating worldwide observations of this rare interstellar visitor.
      </Callout>
    </div>
  )
}

function ApproachesContent({ data }: { data: CometData }) {
  return (
    <div className="space-y-3">
      <SectionLabel text="CLOSE APPROACHES" />
      <div className="space-y-2">
        {data.closeApproaches.map((ca, i) => (
          <div key={i} className="px-2.5 py-2 border border-[var(--color-border)]">
            <div className="flex items-center justify-between">
              <span className="display text-[10px] text-[var(--color-text-1)] font-medium">{ca.body}</span>
              <span className="mono text-[10px] text-[var(--color-text-3)] tracking-wider">{ca.date}</span>
            </div>
            <div className="mono text-[10px] text-[var(--color-accent-dim)] mt-1.5">{ca.distance}</div>
          </div>
        ))}
      </div>

      <Callout>
        After perihelion, 3I/ATLAS passes Jupiter in spring 2026 then accelerates
        back into interstellar space -- a one-time transit through our system.
      </Callout>

      <SectionLabel text="ADDITIONAL DATA" />
      <div className="space-y-0">
        <Row label="Earth MOID" value="0.363 AU (~54.3M km)" />
        <Row label="Trajectory" value="Inbound -> perihelion -> outbound" />
        <Row label="Exit direction" value="Toward outer solar system" />
      </div>
    </div>
  )
}

/* ── Object Info Views ────────────────────────── */

function LiveTelemetry({ name, elements }: { name: string, elements?: any }) {
  const distRef = useRef<HTMLSpanElement>(null)
  const velRef = useRef<HTMLSpanElement>(null)

  useEffect(() => {
    let rid: number
    const earthElements = PLANETS.find(p => p.name === 'Earth')?.orbitalElements
    if (!earthElements) return

    const start = () => {
      const liveJd = msToJD(useAppStore.getState().currentDate.getTime())

      let pos = new THREE.Vector3()
      if (name !== 'Sun') {
        const el = elements || PLANETS.find(p => p.name === name)?.orbitalElements
        if (el) pos = orbitalPosition(el, liveJd)
      }

      const earthPos = orbitalPosition(earthElements, liveJd)

      // Real-time distance to Earth
      const distAU = pos.distanceTo(earthPos)
      if (distRef.current) distRef.current.innerText = distAU.toFixed(6) + ' AU'

      // Orbital Velocity approximation (distance traveled in 1 hour)
      if (velRef.current && name !== 'Sun') {
        const el = elements || PLANETS.find(p => p.name === name)?.orbitalElements
        if (el) {
          const pos2 = orbitalPosition(el, liveJd + 1 / 24)
          const distKm = pos.distanceTo(pos2) * 149597870.7
          const velKmS = distKm / 3600
          velRef.current.innerText = velKmS.toFixed(2) + ' km/s'
        }
      }

      rid = requestAnimationFrame(start)
    }

    start()
    return () => cancelAnimationFrame(rid)
  }, [name, elements])

  // Optional: Fetch exact Horizons vector for this object right now
  const [horizonsVector, setHorizonsVector] = useState<any>(null)
  const [fetchingHorizons, setFetchingHorizons] = useState(false)

  const handleFetchHorizons = async () => {
    setFetchingHorizons(true)
    try {
      const HORIZONS_IDS: Record<string, string> = {
        'Mercury': '199', 'Venus': '299', 'Earth': '399', 'Mars': '499',
        'Jupiter': '599', 'Saturn': '699', 'Uranus': '799', 'Neptune': '899', 'Pluto': '999',
        '3I/ATLAS': 'DES=3I', 'C/2026 A1': 'DES=C/2026 A1', 'Sun': '10'
      }
      const cmd = HORIZONS_IDS[name] || name
      // Fetch 1 day of data from today to get a state vector
      const today = new Date().toISOString().split('T')[0]
      const tomorrow = new Date(Date.now() + 86400000).toISOString().split('T')[0]

      const { fetchHorizonsEphemeris } = await import('../../utils/api')
      const res = await fetchHorizonsEphemeris(cmd, today, tomorrow, '1d')
      if (res) {
        // Find the JDTDB row
        const lines = res.split('\\n')
        let vectorLine = ''
        let insideSoe = false
        for (const l of lines) {
          if (l.includes('$$SOE')) { insideSoe = true; continue }
          if (l.includes('$$EOE')) break
          if (insideSoe && l.trim().length > 10) {
            vectorLine = l
            break
          }
        }
        if (vectorLine) {
          // JDTDB, Calendar, X, Y, Z, VX, VY, VZ
          // The calendar part has spaces. e.g. "2460677.500000000 = A.D. 2025-Jan-01 00:00:00.0000 X Y Z VX VY VZ"
          // We just split by spaces and take the last 6 floats
          const parts = vectorLine.trim().split(/\\s+/)
          const floats = parts.map(p => parseFloat(p)).filter(f => !isNaN(f))
          if (floats.length >= 6) {
            const vz = floats.pop()!
            const vy = floats.pop()!
            const vx = floats.pop()!
            const z = floats.pop()!
            const y = floats.pop()!
            const x = floats.pop()!
            setHorizonsVector({ x, y, z, vx, vy, vz })
          }
        }
      }
    } catch (e) { }
    setFetchingHorizons(false)
  }

  return (
    <div className="mb-3 border border-[var(--color-accent-dim)] bg-[rgba(69,162,158,0.05)] p-2 relative overflow-hidden">
      <div className="absolute top-0 right-0 w-8 h-8 opacity-20 pointer-events-none">
        <svg viewBox="0 0 100 100" fill="none" stroke="var(--color-accent)" strokeWidth="2">
          <circle cx="50" cy="50" r="40" strokeDasharray="4 4" />
          <line x1="50" y1="0" x2="50" y2="100" opacity="0.5" />
          <line x1="0" y1="50" x2="100" y2="50" opacity="0.5" />
        </svg>
      </div>
      <div className="mono text-[9px] text-[var(--color-accent)] mb-1.5 tracking-wider font-bold">LIVE TELEMETRY</div>
      <div className="grid grid-cols-2 gap-2">
        <div>
          <div className="text-[8px] text-[var(--color-text-3)] mb-0.5 uppercase">DIST TO EARTH</div>
          <span ref={distRef} className="mono text-[11px] text-[var(--color-text-1)] drop-shadow-[0_0_2px_rgba(255,255,255,0.3)]">-- AU</span>
        </div>
        {name !== 'Sun' && (
          <div>
            <div className="text-[8px] text-[var(--color-text-3)] mb-0.5 uppercase">ORBITAL VELOCITY</div>
            <span ref={velRef} className="mono text-[11px] text-[var(--color-text-1)] drop-shadow-[0_0_2px_rgba(255,255,255,0.3)]">-- km/s</span>
          </div>
        )}
      </div>

      {!horizonsVector ? (
        <button onClick={handleFetchHorizons} disabled={fetchingHorizons} className="mt-2 text-[8px] mono border border-[var(--color-border)] px-2 py-1 flex w-full justify-center text-[var(--color-text-3)] hover:text-[var(--color-accent)] hover:border-[var(--color-accent)] transition-colors cursor-pointer disabled:opacity-50">
          {fetchingHorizons ? 'ESTABLISHING DSN UPLINK...' : 'FETCH TRUE HORIZONS VECTORS'}
        </button>
      ) : (
        <div className="mt-2 pt-2 border-t border-[var(--color-border)] grid grid-cols-2 gap-x-2 gap-y-1">
          <div className="col-span-2 text-[8px] text-[var(--color-accent)] mb-0.5">HORIZONS STATE VECTORS (J2000)</div>
          <div className="text-[8px] text-[var(--color-text-3)] flex justify-between"><span>X:</span> <span className="text-[var(--color-text-1)]">{horizonsVector.x.toExponential(3)}</span></div>
          <div className="text-[8px] text-[var(--color-text-3)] flex justify-between"><span>VX:</span> <span className="text-[var(--color-text-1)]">{horizonsVector.vx.toExponential(3)}</span></div>
          <div className="text-[8px] text-[var(--color-text-3)] flex justify-between"><span>Y:</span> <span className="text-[var(--color-text-1)]">{horizonsVector.y.toExponential(3)}</span></div>
          <div className="text-[8px] text-[var(--color-text-3)] flex justify-between"><span>VY:</span> <span className="text-[var(--color-text-1)]">{horizonsVector.vy.toExponential(3)}</span></div>
          <div className="text-[8px] text-[var(--color-text-3)] flex justify-between"><span>Z:</span> <span className="text-[var(--color-text-1)]">{horizonsVector.z.toExponential(3)}</span></div>
          <div className="text-[8px] text-[var(--color-text-3)] flex justify-between"><span>VZ:</span> <span className="text-[var(--color-text-1)]">{horizonsVector.vz.toExponential(3)}</span></div>
        </div>
      )}
    </div>
  )
}

function CometInfo({ data }: { data: CometData }) {
  const el = data.orbitalElements
  const phys = data.physicalData

  return (
    <div className="space-y-3 max-h-[calc(100vh-280px)] overflow-y-auto">
      <div className="flex gap-2.5 flex-wrap mb-2">
        <Tag text="SUN GRAZER" />
        <Tag text="NEW DISCOVERY" accent />
      </div>

      <LiveTelemetry name={data.name} elements={el} />

      <h3 className="display text-[10px] font-semibold text-[var(--color-text-1)]">{data.fullDesignation}</h3>
      <p className="text-[10px] text-[var(--color-text-2)] leading-[1.6]">
        {data.observations?.[0]?.description ?? 'No description.'}
      </p>

      <div className="grid grid-cols-2 gap-2.5">
        <Stat label="TYPE" value={data.type.replace('Kreutz Sungrazer', 'KREUTZ')} />
        <Stat label="DISCOVERED" value={data.discoveryDate} />
        <Stat label="OBSERVATORY" value={data.observatory} />
        <Stat label="MOID" value="--" />
      </div>

      <SectionLabel text="PHYSICAL DATA" />
      <div className="space-y-0">
        <Row label="Diameter" value={phys.estimatedDiameter ?? '--'} />
        <Row label="Abs. Mag" value={phys.absoluteMagnitude?.toString() ?? '--'} />
        <Row label="Coma" value={phys.coma ?? '--'} />
        <Row label="Spectral Type" value={phys.spectralType ?? '--'} />
      </div>

      <SectionLabel text="ORBITAL ELEMENTS" />
      <div className="space-y-0">
        <Row label="Semi-major axis" value={`${el.a.toFixed(4)} AU`} />
        <Row label="Eccentricity" value={el.e.toFixed(6)} />
        <Row label="Inclination" value={`${el.i.toFixed(2)} deg`} />
        <Row label="Perihelion (q)" value={`${el.q.toFixed(6)} AU`} />
        <Row label="Period" value={el.period ? (el.period / 365.25).toFixed(1) + ' yr' : '--'} />
      </div>

      <Callout accent="orange">
        This object is a "Sungrazer" diving dangerously close to the Sun in April 2026.
        It is expected to brighten significantly and possibly disrupt.
      </Callout>
    </div>
  )
}

function PlanetInfo({ name }: { name: string }) {
  const planet = PLANETS.find((p) => p.name === name)
  if (!planet) return null
  const el = planet.orbitalElements
  const phys = planet.physical

  return (
    <div className="space-y-3 max-h-[calc(100vh-280px)] overflow-y-auto">
      <h3 className="display text-[10px] font-semibold text-[var(--color-text-1)]">{name}</h3>
      <LiveTelemetry name={name} elements={el} />

      {phys && (
        <>
          <p className="text-[10px] text-[var(--color-text-2)] leading-[1.6]">{phys.description}</p>

          <div className="grid grid-cols-2 gap-2.5">
            <Stat label="CLASS" value={phys.classification} />
            <Stat label="DIAMETER" value={`${phys.diameterKm.toLocaleString()} km`} />
            <Stat label="MASS" value={phys.massKg} />
            <Stat label="MOONS" value={phys.moons.toString()} />
          </div>

          <SectionLabel text="PHYSICAL DATA" />
          <div className="space-y-0">
            <Row label="Surface gravity" value={phys.surfaceGravity} />
            <Row label="Escape velocity" value={phys.escapeVelocity} />
            <Row label="Rotation period" value={phys.rotationPeriod} />
            <Row label="Avg temperature" value={phys.avgTemp} />
            <Row label="Atmosphere" value={phys.atmosphere} />
            <Row label="Magnetic field" value={phys.magneticField} />
            <Row label="Rings" value={phys.rings ? 'Yes' : 'No'} />
          </div>

          <SectionLabel text="ORBITAL ELEMENTS" />
          <div className="space-y-0">
            <Row label="Semi-major axis" value={`${el.a.toFixed(4)} AU`} />
            <Row label="Eccentricity" value={el.e.toFixed(6)} />
            <Row label="Inclination" value={`${el.i.toFixed(2)} deg`} />
            <Row label="Period" value={`${(el.period ?? 0).toFixed(1)} days`} />
          </div>

          {phys.notableFeatures.length > 0 && (
            <>
              <SectionLabel text="NOTABLE FEATURES" />
              <div className="space-y-1">
                {phys.notableFeatures.map((f, i) => (
                  <div key={i} className="flex items-start gap-2 py-1 border-b border-[var(--color-border)]">
                    <span className="mono text-[9px] text-[var(--color-accent)] mt-px">{String(i + 1).padStart(2, '0')}</span>
                    <span className="text-[10px] text-[var(--color-text-2)] leading-[1.5]">{f}</span>
                  </div>
                ))}
              </div>
            </>
          )}
        </>
      )}

      {!phys && (
        <div className="space-y-0">
          <Row label="Semi-major axis" value={`${el.a.toFixed(4)} AU`} />
          <Row label="Eccentricity" value={el.e.toFixed(6)} />
          <Row label="Inclination" value={`${el.i.toFixed(2)} deg`} />
          <Row label="Period" value={`${(el.period ?? 0).toFixed(1)} days`} />
        </div>
      )}
    </div>
  )
}

function SunInfo() {
  return (
    <div className="space-y-3 max-h-[calc(100vh-280px)] overflow-y-auto">
      <h3 className="display text-[10px] font-semibold text-[var(--color-orange)]">Sun</h3>
      <LiveTelemetry name="Sun" />
      <p className="text-[10px] text-[var(--color-text-2)] leading-[1.6]">
        {SUN_DATA.description}
      </p>

      <div className="grid grid-cols-2 gap-2.5">
        <Stat label="SPECTRAL" value={SUN_DATA.spectralType} />
        <Stat label="SURFACE" value={SUN_DATA.surfaceTemp} />
        <Stat label="CORE" value={SUN_DATA.coreTemp} />
        <Stat label="AGE" value={SUN_DATA.age} />
      </div>

      <SectionLabel text="PHYSICAL DATA" />
      <div className="space-y-0">
        <Row label="Mass" value={SUN_DATA.massKg} />
        <Row label="Radius" value={`${SUN_DATA.radiusKm.toLocaleString()} km`} />
        <Row label="Diameter" value={`${SUN_DATA.diameterKm.toLocaleString()} km`} />
        <Row label="Luminosity" value={SUN_DATA.luminosity} />
        <Row label="Composition" value={SUN_DATA.composition} />
        <Row label="Rotation" value={SUN_DATA.rotationPeriod} />
        <Row label="Magnetic field" value={SUN_DATA.magneticField} />
      </div>

      {SUN_DATA.notableFeatures.length > 0 && (
        <>
          <SectionLabel text="NOTABLE FEATURES" />
          <div className="space-y-1">
            {SUN_DATA.notableFeatures.map((f, i) => (
              <div key={i} className="flex items-start gap-2 py-1 border-b border-[var(--color-border)]">
                <span className="mono text-[9px] text-[var(--color-accent)] mt-px">{String(i + 1).padStart(2, '0')}</span>
                <span className="text-[10px] text-[var(--color-text-2)] leading-[1.5]">{f}</span>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  )
}
