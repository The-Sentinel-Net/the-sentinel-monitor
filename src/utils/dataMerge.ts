import type { NasaSBDBResponse, CometData } from '../types'

/**
 * Safely parses a string to a float, returning a fallback if invalid.
 */
function safeFloat(val: string | undefined | null, fallback: number): number {
    if (!val) return fallback
    const parsed = parseFloat(val)
    return isNaN(parsed) ? fallback : parsed
}

type SBDbOrbitElements = NonNullable<NasaSBDBResponse['orbit']>['elements']
type SBDbOrbitElement = NonNullable<SBDbOrbitElements>[number]

/**
 * Extracts a specific orbital element by name from the SBDB orbit object.
 */
function getOrbitalElement(elements: SBDbOrbitElements, name: string): string | undefined {
    return elements?.find((e: SBDbOrbitElement) => e.name === name)?.value
}

type SBDbPhysParElements = NasaSBDBResponse['phys_par']
type SBDbPhysParElement = NonNullable<SBDbPhysParElements>[number]

/**
 * Extracts a specific physical parameter by name from the SBDB phys_par array.
 */
function getPhysicalParam(params: SBDbPhysParElements, name: string): string | undefined {
    return params?.find((p: SBDbPhysParElement) => p.name === name)?.value
}

/**
 * Merges raw NASA SBDB telemetry into a base CometData configuration.
 * Overwrites static fallback constants with live data where available.
 */
export function mergeSBDBToCometData(base: CometData, sbdb: NasaSBDBResponse | null | undefined): CometData {
    if (!sbdb || !sbdb.orbit || !sbdb.orbit.elements) {
        return base
    }

    const els = sbdb.orbit.elements
    const phys = sbdb.phys_par

    // Clone base to avoid mutating constants
    const merged: CometData = JSON.parse(JSON.stringify(base))

    // Update Keplerian Elements (Orbit)
    merged.orbitalElements.e = safeFloat(getOrbitalElement(els, 'e'), base.orbitalElements.e)
    merged.orbitalElements.a = safeFloat(getOrbitalElement(els, 'a'), base.orbitalElements.a)
    merged.orbitalElements.q = safeFloat(getOrbitalElement(els, 'q'), base.orbitalElements.q)
    merged.orbitalElements.i = safeFloat(getOrbitalElement(els, 'i'), base.orbitalElements.i)
    merged.orbitalElements.om = safeFloat(getOrbitalElement(els, 'node'), base.orbitalElements.om)
    merged.orbitalElements.w = safeFloat(getOrbitalElement(els, 'peri'), base.orbitalElements.w)
    merged.orbitalElements.tp = safeFloat(getOrbitalElement(els, 'tp'), base.orbitalElements.tp)
    merged.orbitalElements.epoch = safeFloat(sbdb.orbit.epoch_jd, base.orbitalElements.epoch)

    // Update Physical Parameters if available
    if (phys) {
        const H = getPhysicalParam(phys, 'H')
        if (H) merged.physicalData.absoluteMagnitude = safeFloat(H, base.physicalData.absoluteMagnitude || 0)

        const diameter = getPhysicalParam(phys, 'diameter')
        if (diameter) merged.physicalData.estimatedDiameter = `${diameter} km`
    }

    // Optionally update close approaches if ca_data is present
    if (sbdb.ca_data && sbdb.ca_data.length > 0) {
        // For now, keep the static heavily curated close approaches,
        // but we could map sbdb.ca_data here if desired.
    }

    return merged
}

/**
 * Parses raw SBDB telemetry into a new DynamicNeoData object.
 */
export function parseSBDBtoNeo(sbdb: NasaSBDBResponse): import('../types').DynamicNeoData | null {
    if (!sbdb || !sbdb.orbit || !sbdb.orbit.elements || !sbdb.object) return null

    const els = sbdb.orbit.elements
    const phys = sbdb.phys_par

    const e = safeFloat(getOrbitalElement(els, 'e'), 0)
    const a = safeFloat(getOrbitalElement(els, 'a'), 1)
    const q = safeFloat(getOrbitalElement(els, 'q'), 1)
    const i = safeFloat(getOrbitalElement(els, 'i'), 0)
    const om = safeFloat(getOrbitalElement(els, 'node'), 0)
    const w = safeFloat(getOrbitalElement(els, 'peri'), 0)
    const tp = safeFloat(getOrbitalElement(els, 'tp'), 0)
    const ma = safeFloat(getOrbitalElement(els, 'M'), 0)

    // Period is in days.
    const perVal = getOrbitalElement(els, 'P')
    const period = perVal ? safeFloat(perVal, 0) : undefined
    const epoch = safeFloat(sbdb.orbit.epoch_jd || sbdb.orbit.epoch, 2451545.0)

    let estimatedDiameter = undefined
    let radius = 0.02 // Baseline visual hazard radius

    if (phys) {
        const diameter = getPhysicalParam(phys, 'diameter')
        if (diameter) {
            estimatedDiameter = `${diameter} km`
        }

        const H = getPhysicalParam(phys, 'H')
        if (H) {
            const mag = parseFloat(H)
            if (!isNaN(mag)) radius = Math.max(0.015, Math.min(0.06, 0.05 - (mag - 18) * 0.005))
        }
    }

    return {
        name: sbdb.object.fullname || sbdb.object.des || 'Unknown NEO',
        des: sbdb.object.des || '',
        orbitalElements: { a, e, i, om, w, epoch, tp, q, ma, period },
        radius,
        estimatedDiameter
    }
}
