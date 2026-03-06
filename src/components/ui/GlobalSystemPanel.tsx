import { useState, useEffect } from 'react'
import { useAppStore } from '../../store'
import { PanelHeader, HudCorners, SectionLabel } from './SharedUI'
import {
    fetchSentryHazards,
    fetchScoutObjects,
    fetchDonkiCME,
    fetchNeoWsFeed,
    fetchSBDB,
    fetchFireballs
} from '../../utils/api'
import type {
    NasaSentryResponse,
    NasaScoutResponse,
    NasaDonkiCME,
    NasaNeoWsResponse,
    NasaSBDBResponse,
    NasaFireballResponse,
    DynamicNeoData
} from '../../types'

function parseSbdbOrbit(res: NasaSBDBResponse, name: string, des: string): DynamicNeoData | null {
    if (!res.orbit?.elements) return null

    const el = res.orbit.elements
    const getVal = (n: string) => parseFloat(el.find(e => e.name === n)?.value || '0')
    const epoch = parseFloat(res.orbit.epoch_jd ?? res.orbit.epoch ?? '2451545.0')

    return {
        name,
        des,
        orbitalElements: {
            a: getVal('a'),
            e: getVal('e'),
            i: getVal('i'),
            om: getVal('om'),
            w: getVal('w'),
            q: getVal('q'),
            tp: getVal('tp'),
            ma: getVal('ma'),
            period: getVal('per'),
            epoch,
        },
        radius: 0.05
    }
}

type GlobalTab = 'hazards' | 'weather' | 'activity' | 'fireballs'

export function GlobalSystemPanel() {
    const [tab, setTab] = useState<GlobalTab>('hazards')
    const open = useAppStore((s) => s.globalPanelOpen)
    const setOpen = useAppStore((s) => s.setGlobalPanelOpen)

    const [sentry, setSentry] = useState<NasaSentryResponse | null>(null)
    const [scout, setScout] = useState<NasaScoutResponse | null>(null)
    const [cme, setCme] = useState<NasaDonkiCME[] | null>(null)
    const [neows, setNeows] = useState<NasaNeoWsResponse | null>(null)
    const [fireballs, setFireballs] = useState<NasaFireballResponse | null>(null)
    const [loading, setLoading] = useState(false)
    const [loadingIds, setLoadingIds] = useState<Set<string>>(new Set())

    const handleNeoClick = async (name: string, id: string) => {
        setLoadingIds(prev => new Set(prev).add(id))
        try {
            const res = await fetchSBDB(id)
            if (res) {
                const neoData = parseSbdbOrbit(res, name, id)
                if (neoData) {
                    useAppStore.getState().addDynamicNeo(neoData)
                    useAppStore.getState().setSelectedObject(name)
                    useAppStore.getState().setFlyToObject(name)
                }
            }
        } finally {
            setLoadingIds(prev => {
                const next = new Set(prev)
                next.delete(id)
                return next
            })
        }
    }

    useEffect(() => {
        if (!open) return
        let mounted = true

        const loadData = async () => {
            setLoading(true)
            try {
                if (tab === 'hazards' && !sentry && !scout) {
                    const [sRes, scRes] = await Promise.all([fetchSentryHazards(), fetchScoutObjects()])
                    if (mounted) {
                        if (sRes) setSentry(sRes)
                        if (scRes) setScout(scRes)
                    }
                } else if (tab === 'weather' && !cme) {
                    // Fetch for last 30 days
                    const date = new Date()
                    date.setDate(date.getDate() - 30)
                    const dateString = date.toISOString().split('T')[0]
                    const cRes = await fetchDonkiCME(dateString)
                    if (mounted && cRes) setCme(cRes)
                } else if (tab === 'activity' && !neows) {
                    const date = new Date()
                    const dateString = date.toISOString().split('T')[0]
                    const nRes = await fetchNeoWsFeed(dateString)
                    if (mounted && nRes) setNeows(nRes)
                } else if (tab === 'fireballs' && !fireballs) {
                    const fRes = await fetchFireballs()
                    if (mounted && fRes) setFireballs(fRes)
                }
            } finally {
                if (mounted) setLoading(false)
            }
        }

        loadData()
        return () => { mounted = false }
    }, [tab, open, sentry, scout, cme, neows, fireballs])

    if (!open) return null

    return (
        <div className="fixed top-[44px] right-3 sm:right-[240px] z-50 w-[300px] panel anim-left max-h-[calc(100vh-240px)] flex flex-col overflow-hidden">
            <div className="relative flex flex-col min-h-0 h-full">
                <HudCorners />

                {/* Header */}
                <div className="px-3.5 pt-3 pb-2.5">
                    <PanelHeader title="NETWORK EVENTS" onClose={() => setOpen(false)} />
                    <h2 className="display text-[14px] font-semibold text-[var(--color-text-1)] tracking-tight flex items-center justify-between">
                        <span>GLOBAL SYSTEM STATUS</span>
                        {loading && <span className="text-[10px] text-[var(--color-accent)] animate-pulse">SYNCING...</span>}
                    </h2>

                    <div className="flex mt-2.5 border border-[var(--color-border)]">
                        {(['hazards', 'weather', 'activity', 'fireballs'] as GlobalTab[]).map((t) => (
                            <button
                                key={t}
                                onClick={() => setTab(t)}
                                className={`flex-1 py-1.5 mono text-[9px] transition-all cursor-pointer tracking-wider border-r border-[var(--color-border)] last:border-r-0 relative ${tab === t
                                    ? 'text-[var(--color-accent)] bg-[rgba(69,162,158,0.05)]'
                                    : 'text-[var(--color-text-3)] hover:text-[var(--color-text-1)] hover:bg-[rgba(255,255,255,0.02)]'
                                    }`}
                            >
                                {tab === t && (
                                    <div className="absolute bottom-0 left-0 right-0 h-[2px] bg-[var(--color-accent)] shadow-[0_-2px_8px_var(--color-accent)]" />
                                )}
                                {t.toUpperCase()}
                            </button>
                        ))}
                    </div>
                </div>

                <div className="h-px bg-[var(--color-border)]" />

                {/* Content */}
                <div className="px-3.5 py-3 overflow-y-auto flex-1 space-y-4 max-h-[calc(100vh-260px)]">
                    {tab === 'hazards' && (
                        <div className="space-y-4">
                            <div>
                                <SectionLabel text="IMPACT HAZARDS (SENTRY)" />
                                {(!sentry && !loading) ? (
                                    <div className="text-[10px] text-[var(--color-text-3)] text-center py-2">No active threats detected.</div>
                                ) : sentry?.data?.slice(0, 5).map((item, i) => (
                                    <div key={i} className="flex justify-between items-center py-1.5 border-b border-[var(--color-border)] last:border-0 border-dashed">
                                        <span className="mono text-[10px] text-[var(--color-text-1)]">{item.des}</span>
                                        <div className="text-right">
                                            <div className="mono text-[9px] text-[var(--color-orange)]">IP: {item.ip}</div>
                                            <div className="mono text-[9px] text-[var(--color-text-3)]">{item.range}</div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                            <div>
                                <SectionLabel text="EARLY WARNING (SCOUT)" />
                                {(!scout && !loading) ? (
                                    <div className="text-[10px] text-[var(--color-text-3)] text-center py-2">Awaiting telemetry...</div>
                                ) : scout?.data?.slice(0, 5).map((item, i) => (
                                    <div key={i} className="py-1.5 border-b border-[var(--color-border)] last:border-0 border-dashed">
                                        <div className="flex justify-between items-center">
                                            <span className="mono text-[10px] text-[var(--color-text-1)]">{item.objectName}</span>
                                            <span className="mono text-[9px] text-[var(--color-text-2)]">Rating: {item.rating}</span>
                                        </div>
                                        <div className="mono text-[9px] text-[var(--color-text-3)] mt-0.5">Score: {item.neoScore} | PHA: {item.phaScore}</div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}
                    {tab === 'weather' && (
                        <div className="space-y-3">
                            <SectionLabel text="SOLAR FLARES / CME" />
                            {(!cme && !loading) ? (
                                <div className="text-[10px] text-[var(--color-text-3)] text-center py-4">Solar weather is nominal.</div>
                            ) : cme?.slice(0, 8).map((item, i) => (
                                <div key={i} className="py-1.5 border-b border-[var(--color-border)] last:border-0 border-dashed">
                                    <div className="flex justify-between items-center">
                                        <span className="mono text-[10px] text-[var(--color-accent)]">{item.startTime.split('T')[0]}</span>
                                        <span className="mono text-[9px] text-[var(--color-text-2)]">{(item.cmeAnalyses?.length > 0) ? `${Math.round(item.cmeAnalyses[0].speed)} km/s` : 'Unknown Speed'}</span>
                                    </div>
                                    <div className="mono text-[9px] text-[var(--color-text-3)] mt-0.5 line-clamp-2" title={item.note || ''}>
                                        {item.note || 'No detailed analysis available.'}
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                    {tab === 'activity' && (
                        <div className="space-y-3">
                            <SectionLabel text="NEAR-EARTH OBJECTS" />
                            {(!neows && !loading) ? (
                                <div className="text-[10px] text-[var(--color-text-3)] text-center py-4">Syncing NeoWs catalog...</div>
                            ) : Object.entries(neows?.near_earth_objects || {}).map(([date, objects]) => (
                                <div key={date} className="mb-2">
                                    <div className="mono text-[9px] text-[var(--color-text-2)] border-b border-[var(--color-border)] pb-1 mb-1">{date}</div>
                                    {objects.slice(0, 3).map((obj, i) => {
                                        const isLoadingThis = loadingIds.has(obj.id)
                                        return (
                                            <div
                                                key={i}
                                                className={`py-1.5 px-1 rounded transition-colors cursor-pointer border-b border-[var(--color-border)] border-dashed last:border-0 ${isLoadingThis ? 'bg-[rgba(255,255,255,0.05)]' : 'hover:bg-[rgba(255,255,255,0.02)]'}`}
                                                onClick={() => handleNeoClick(obj.name, obj.id)}
                                            >
                                                <div className="flex justify-between items-center">
                                                    <div className="flex items-center gap-2">
                                                        <span className="mono text-[10px] text-[var(--color-text-1)] group-hover:text-[var(--color-accent)] transition-colors">
                                                            {obj.name}
                                                        </span>
                                                        {isLoadingThis && <span className="mono text-[9px] text-[var(--color-accent)] animate-pulse">SYNC...</span>}
                                                    </div>
                                                    {obj.is_potentially_hazardous_asteroid && (
                                                        <span className="mono text-[9px] text-[var(--color-red)] bg-[rgba(255,0,0,0.1)] px-1 rounded">HAZARD</span>
                                                    )}
                                                </div>
                                                <div className="mono text-[9px] text-[var(--color-text-3)] mt-0.5 flex justify-between">
                                                    <span>Diam: {Math.round(obj.estimated_diameter.meters.estimated_diameter_max)}m</span>
                                                    <span>Miss: {parseFloat(obj.close_approach_data[0].miss_distance.lunar).toFixed(1)} LD</span>
                                                </div>
                                            </div>
                                        )
                                    })}
                                </div>
                            ))}
                        </div>
                    )}
                    {tab === 'fireballs' && (
                        <div className="space-y-3">
                            <SectionLabel text="ATMOSPHERIC IMPACTS (FIREBALLS)" />
                            {(!fireballs && !loading) ? (
                                <div className="text-[10px] text-[var(--color-text-3)] text-center py-4">Scanning for atmospheric entries...</div>
                            ) : fireballs?.data?.slice(0, 10).map((item: Array<string | null>, i: number) => {
                                // fields: ["date", "energy", "impact-e", "lat", "lat-dir", "lon", "lon-dir", "alt", "vel"]
                                const date = item[0]
                                const energy = item[1]
                                const lat = item[3] ? `${item[3]}° ${item[4]}` : 'Unknown'
                                const lon = item[5] ? `${item[5]}° ${item[6]}` : 'Unknown'
                                const vel = item[8] ? `${item[8]} km/s` : '--'
                                return (
                                    <div key={i} className="py-2 border-b border-[var(--color-border)] last:border-0 border-dashed">
                                        <div className="flex justify-between items-center">
                                            <span className="mono text-[10px] text-[var(--color-orange)]">{date}</span>
                                            <span className="mono text-[9px] text-[var(--color-text-1)]">{energy} kt</span>
                                        </div>
                                        <div className="mono text-[9px] text-[var(--color-text-3)] mt-1 flex justify-between">
                                            <span>Loc: {lat}, {lon}</span>
                                            <span>Vel: {vel}</span>
                                        </div>
                                    </div>
                                )
                            })}
                        </div>
                    )}
                </div>
            </div>
        </div>
    )
}
