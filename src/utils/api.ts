import type {
  NasaSBDBResponse,
  NasaSentryResponse,
  NasaScoutResponse,
  NasaFireballResponse,
  NasaDonkiCME,
  NasaNeoWsResponse
} from '../types'

const SBDB_BASE = import.meta.env.VITE_SBDB_BASE || (import.meta.env.PROD ? 'https://ssd-api.jpl.nasa.gov' : '/api/jpl')
const HORIZONS_BASE = import.meta.env.VITE_HORIZONS_BASE || (import.meta.env.PROD ? 'https://ssd.jpl.nasa.gov/api' : '/api/horizons')
const NASA_BASE = import.meta.env.VITE_NASA_BASE || (import.meta.env.PROD ? 'https://api.nasa.gov' : '/api/nasa')

/**
 * Query NASA JPL Small Body Database for object info
 */
export async function fetchSBDB(designation: string): Promise<NasaSBDBResponse | null> {
  try {
    const params = new URLSearchParams({
      des: designation,
      'phys-par': 'true',
      'ca-data': 'true',
      'ca-body': 'ALL',
    })
    const res = await fetch(`${SBDB_BASE}/sbdb.api?${params}`)
    if (!res.ok) return null
    return await res.json()
  } catch {
    console.warn('SBDB API unavailable, using local data')
    return null
  }
}

/**
 * Query NASA JPL Horizons for ephemeris data
 */
export async function fetchHorizonsEphemeris(
  command: string,
  startDate: string,
  endDate: string,
  stepSize = '1d'
): Promise<string | null> {
  try {
    const params = new URLSearchParams({
      format: 'json',
      COMMAND: `'${command}'`,
      OBJ_DATA: 'YES',
      MAKE_EPHEM: 'YES',
      EPHEM_TYPE: 'VECTORS',
      CENTER: "'500@10'", // Sun-centered
      START_TIME: `'${startDate}'`,
      STOP_TIME: `'${endDate}'`,
      STEP_SIZE: `'${stepSize}'`,
      REF_PLANE: 'ECLIPTIC',
    })
    const res = await fetch(`${HORIZONS_BASE}/horizons.api?${params}`)
    if (!res.ok) return null
    const data = await res.json()
    return data.result ?? null
  } catch {
    console.warn('Horizons API unavailable, using computed positions')
    return null
  }
}

/**
 * Parse Horizons vector output into position arrays
 */
export function parseHorizonsVectors(result: string): Array<{ jd: number; x: number; y: number; z: number }> {
  const positions: Array<{ jd: number; x: number; y: number; z: number }> = []
  const lines = result.split('\n')
  let inData = false

  for (const line of lines) {
    if (line.trim() === '$$SOE') { inData = true; continue }
    if (line.trim() === '$$EOE') { inData = false; continue }
    if (!inData) continue

    // Horizons vector format: JDTDB, Calendar Date, X, Y, Z, VX, VY, VZ
    const parts = line.trim().split(/\s+/)
    if (parts.length >= 4) {
      const jd = parseFloat(parts[0])
      const x = parseFloat(parts[2])
      const y = parseFloat(parts[3])
      const z = parseFloat(parts[4])
      if (!isNaN(jd) && !isNaN(x) && !isNaN(y) && !isNaN(z)) {
        positions.push({ jd, x, y, z })
      }
    }
  }

  return positions
}

/**
 * Fetch close approach data for 3I
 */
export async function fetchCloseApproach(): Promise<unknown | null> {
  try {
    const params = new URLSearchParams({
      des: '3I',
      'date-min': '2025-06-01',
      'date-max': '2027-01-01',
    })
    const res = await fetch(`${SBDB_BASE}/cad.api?${params}`)
    if (!res.ok) return null
    return await res.json()
  } catch {
    return null
  }
}

/**
 * Query NASA JPL Sentry for Earth impact hazards
 */
export async function fetchSentryHazards(): Promise<NasaSentryResponse | null> {
  try {
    const res = await fetch(`${SBDB_BASE}/sentry.api`)
    if (!res.ok) return null
    return await res.json()
  } catch {
    console.warn('Sentry API unavailable')
    return null
  }
}

/**
 * Query NASA JPL Scout for unconfirmed Near-Earth Object threats
 */
export async function fetchScoutObjects(): Promise<NasaScoutResponse | null> {
  try {
    const res = await fetch(`${SBDB_BASE}/scout.api`)
    if (!res.ok) return null
    return await res.json()
  } catch {
    console.warn('Scout API unavailable')
    return null
  }
}

/**
 * Query NASA JPL Fireball for reported atmospheric impacts
 */
export async function fetchFireballs(): Promise<NasaFireballResponse | null> {
  try {
    const res = await fetch(`${SBDB_BASE}/fireball.api`)
    if (!res.ok) return null
    return await res.json()
  } catch {
    console.warn('Fireball API unavailable')
    return null
  }
}

/**
 * Query NASA DONKI for Coronal Mass Ejections
 */
export async function fetchDonkiCME(startDate: string): Promise<NasaDonkiCME[] | null> {
  try {
    const params = new URLSearchParams({
      startDate,
      api_key: 'DEMO_KEY'
    })
    const res = await fetch(`${NASA_BASE}/DONKI/CME?${params}`)
    if (!res.ok) return null
    return await res.json()
  } catch {
    console.warn('DONKI API unavailable')
    return null
  }
}

/**
 * Query NASA NeoWs for Near Earth Object feed
 */
export async function fetchNeoWsFeed(startDate: string): Promise<NasaNeoWsResponse | null> {
  try {
    const params = new URLSearchParams({
      start_date: startDate,
      end_date: startDate,
      api_key: 'DEMO_KEY'
    })
    const res = await fetch(`${NASA_BASE}/neo/rest/v1/feed?${params}`)
    if (!res.ok) return null
    return await res.json()
  } catch {
    console.warn('NeoWs API unavailable')
    return null
  }
}
