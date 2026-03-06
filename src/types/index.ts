import type * as THREE from 'three'

export interface OrbitalElements {
  a: number       // semi-major axis (AU) — negative for hyperbolic
  e: number       // eccentricity
  i: number       // inclination (degrees)
  om: number      // longitude of ascending node Ω (degrees)
  w: number       // argument of perihelion ω (degrees)
  epoch: number   // epoch as Julian Date
  tp: number      // time of perihelion passage (Julian Date)
  q: number       // perihelion distance (AU)
  period?: number // orbital period in days (undefined for hyperbolic)
  ma?: number     // mean anomaly at epoch (degrees)
  // Optional JPL secular rates (per Julian century, from JPL approx positions Table 1)
  // When present, elements are corrected for the date and M is computed from L directly.
  rates?: {
    aDot: number      // AU/century
    eDot: number      // 1/century
    iDot: number      // degrees/century
    omDot: number     // degrees/century (Ω̇)
    wbarDot: number   // degrees/century (ω̃̇ = longitude of perihelion rate)
    L0: number        // mean longitude at J2000 (degrees)
    Ldot: number      // mean longitude rate (degrees/century)
  }
}

export interface PlanetPhysicalInfo {
  massKg: string
  radiusKm: number
  diameterKm: number
  surfaceGravity: string
  escapeVelocity: string
  rotationPeriod: string
  rotationPeriodDays?: number
  avgTemp: string
  moons: number
  rings: boolean
  atmosphere: string
  magneticField: string
  classification: string
  description: string
  notableFeatures: string[]
  discoveredBy?: string
  discoveryYear?: string
}

export interface PlanetData {
  name: string
  orbitalElements: OrbitalElements
  radius: number      // visual radius in scene units
  color: string
  emissive?: string
  textureKey?: string
  physical?: PlanetPhysicalInfo
}

export interface CometData {
  name: string
  designation: string
  fullDesignation: string
  type: string
  discoveryDate: string
  discoverer: string
  observatory: string
  orbitalElements: OrbitalElements
  physicalData: CometPhysicalData
  closeApproaches: CloseApproach[]
  observations: ObservationRecord[]
}

export interface DynamicNeoData {
  name: string
  des: string // designation/SPK id
  orbitalElements: OrbitalElements
  radius: number // generic visual radius
  estimatedDiameter?: string
}

export interface CometPhysicalData {
  estimatedDiameter?: string
  absoluteMagnitude?: number
  albedo?: string
  coma?: string
  nucleus?: string
  spectralType?: string
}

export interface CloseApproach {
  body: string
  date: string
  distance: string
  distanceAU: number
  velocity?: string
}

export interface ObservationRecord {
  date: string
  telescope: string
  description: string
  url?: string
}

export interface SimulationState {
  currentDate: Date
  speedMultiplier: number
  isPaused: boolean
  selectedObject: string | null
  cameraTarget: THREE.Vector3 | null
  showOrbits: boolean
  showLabels: boolean
  showTrail: boolean
  trailLength: number
}

export interface NasaSBDBResponse {
  object?: {
    fullname?: string
    des?: string
    prefix?: string
    kind?: string
    spkid?: number
    orbit_class?: {
      name?: string
      code?: string
    }
  }
  orbit?: {
    epoch?: string
    epoch_jd?: string
    elements?: Array<{
      name: string
      title: string
      value: string
      units?: string
    }>
    source?: string
  }
  phys_par?: Array<{
    name: string
    title: string
    value: string
    units?: string
  }>
  ca_data?: Array<{
    jd: string
    cd: string
    body: string
    dist: string
    dist_min: string
    dist_max: string
    v_rel: string
  }>
}

export interface NasaHorizonsResponse {
  result: string
  signature: {
    source: string
    version: string
  }
}

export interface NasaSentryResponse {
  count: string
  signature: {
    source: string
    version: string
  }
  data: Array<{
    ip: string        // Impact probability
    range: string     // Years of potential impacts
    ps_cum: string    // Cumulative Palermo Scale
    diameter: string  // Object diameter (km)
    ps_max: string    // Maximum Palermo Scale
    des: string       // Designation
    ts_max: string    // Maximum Torino Scale
    ndobs: string     // Number of days with observations
    n_imp: string     // Number of potential impacts
    last_obs: string  // Last observation date
    v_inf: string     // V infinity (km/s)
  }>
}

export interface NasaScoutResponse {
  count: string
  signature: {
    source: string
    version: string
  }
  data: Array<{
    objectName: string
    neoScore: string
    tisserandScore: string
    rating: string
    hBase: string
    vMag: string
    uncP1: string
    dec: string
    ieoScore: string
    caDist: string
    vInf: string
    tEphem: string
    tisserand: string
    rmsN: string
    nObs: string
    phaScore: string
    arc: string
    ra: string
    unc: string
  }>
}

export interface NasaFireballResponse {
  count: string
  signature: {
    source: string
    version: string
  }
  fields: string[]
  data: Array<Array<string | null>> // Array of arrays containing fireball data matching fields
}

export interface NasaNeoWsResponse {
  links: {
    next: string
    prev?: string
    self: string
  }
  element_count: number
  near_earth_objects: Record<string, Array<{
    links: { self: string }
    id: string
    neo_reference_id: string
    name: string
    nasa_jpl_url: string
    absolute_magnitude_h: number
    estimated_diameter: {
      kilometers: { estimated_diameter_min: number; estimated_diameter_max: number }
      meters: { estimated_diameter_min: number; estimated_diameter_max: number }
      miles: { estimated_diameter_min: number; estimated_diameter_max: number }
      feet: { estimated_diameter_min: number; estimated_diameter_max: number }
    }
    is_potentially_hazardous_asteroid: boolean
    close_approach_data: Array<{
      close_approach_date: string
      close_approach_date_full: string
      epoch_date_close_approach: number
      relative_velocity: {
        kilometers_per_second: string
        kilometers_per_hour: string
        miles_per_hour: string
      }
      miss_distance: {
        astronomical: string
        lunar: string
        kilometers: string
        miles: string
      }
      orbiting_body: string
    }>
    is_sentry_object: boolean
  }>>
}

export interface NasaDonkiCME {
  activityID: string
  catalog: string
  startTime: string
  sourceLocation: string
  activeRegionNum: number | null
  link: string
  note: string | null
  cmeAnalyses: Array<{
    isHalfAngle: boolean
    isRadial: boolean
    speed: number
    type: string
  }>
}

export interface NasaApodResponse {
  date: string
  explanation: string
  hdurl?: string
  media_type: string
  service_version: string
  title: string
  url: string
  copyright?: string
}
