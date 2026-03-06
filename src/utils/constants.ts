import type { PlanetData, CometData } from '../types'

// Astronomical constants
export const AU_KM = 149_597_870.7
export const DEG_TO_RAD = Math.PI / 180
export const RAD_TO_DEG = 180 / Math.PI
export const MU_SUN = 1.32712440018e20  // m³/s² — gravitational parameter of Sun
export const MU_SUN_AU = 4 * Math.PI * Math.PI // AU³/yr² (Kepler's third law normalized)
export const DAYS_PER_YEAR = 365.25
export const J2000_JD = 2451545.0  // Julian Date of J2000.0 epoch (2000-01-01 12:00 TT)

// Scene scale
export const SCENE_SCALE = 8 // scene units per AU

// Visual planet sizes (exaggerated for visibility)
export const SUN_RADIUS = 0.35

// Convert milliseconds since Unix epoch to Julian Date (zero-allocation)
export function msToJD(ms: number): number {
  return ms / 86400000 + 2440587.5
}

// Convert a JS Date to Julian Date
export function dateToJD(date: Date): number {
  const y = date.getUTCFullYear()
  const m = date.getUTCMonth() + 1
  const d = date.getUTCDate() + date.getUTCHours() / 24 + date.getUTCMinutes() / 1440

  let Y = y, M = m
  if (M <= 2) { Y -= 1; M += 12 }

  const A = Math.floor(Y / 100)
  const B = 2 - A + Math.floor(A / 4)

  return Math.floor(365.25 * (Y + 4716)) + Math.floor(30.6001 * (M + 1)) + d + B - 1524.5
}

// Convert Julian Date to JS Date
export function jdToDate(jd: number): Date {
  const z = Math.floor(jd + 0.5)
  const f = jd + 0.5 - z
  let A = z
  if (z >= 2299161) {
    const alpha = Math.floor((z - 1867216.25) / 36524.25)
    A = z + 1 + alpha - Math.floor(alpha / 4)
  }
  const B = A + 1524
  const C = Math.floor((B - 122.1) / 365.25)
  const D = Math.floor(365.25 * C)
  const E = Math.floor((B - D) / 30.6001)

  const day = B - D - Math.floor(30.6001 * E) + f
  const month = E < 14 ? E - 1 : E - 13
  const year = month > 2 ? C - 4716 : C - 4715

  const d = Math.floor(day)
  const hours = (day - d) * 24
  const h = Math.floor(hours)
  const mins = Math.floor((hours - h) * 60)

  return new Date(Date.UTC(year, month - 1, d, h, mins))
}

// Planet data with Keplerian elements (J2000 epoch) + JPL secular rates
// Source: JPL "Keplerian Elements for Approximate Positions of the Major Planets"
// Table 1 (valid 1800-2050), https://ssd.jpl.nasa.gov/planets/approx_pos.html
// ma values computed precisely as L₀ - ω̃₀ from JPL Table 1
export const PLANETS: PlanetData[] = [
  {
    name: 'Mercury',
    color: '#d0d0d0', // Brightened base
    emissive: '#404040',
    radius: 0.06,
    orbitalElements: {
      a: 0.38709927,
      e: 0.20563593,
      i: 7.00497902,
      om: 48.33076593,
      w: 29.12703035,
      q: 0.38709927 * (1 - 0.20563593),
      epoch: J2000_JD,
      tp: 2451590.257,
      period: 87.969,
      ma: 174.79252722,  // L₀ - ω̃₀ = 252.25032350 - 77.45779628
      rates: { aDot: 0.00000037, eDot: 0.00001906, iDot: -0.00594749, omDot: -0.12534081, wbarDot: 0.16047689, L0: 252.25032350, Ldot: 149472.67411175 },
    },
    physical: {
      massKg: '3.301 x 10^23',
      radiusKm: 2439.7,
      diameterKm: 4879.4,
      surfaceGravity: '3.7 m/s^2',
      escapeVelocity: '4.25 km/s',
      rotationPeriod: '58.646 days',
      rotationPeriodDays: 58.646,
      avgTemp: '167 C (mean), -180 to 430 C range',
      moons: 0,
      rings: false,
      atmosphere: 'Negligible exosphere: O2, Na, H2, He, K',
      magneticField: 'Weak (~1% of Earth), dipolar',
      classification: 'Terrestrial',
      description: 'The smallest planet and closest to the Sun. Despite proximity to the Sun, not the hottest — Venus holds that record. Mercury has the most eccentric orbit of any planet and a 3:2 spin-orbit resonance.',
      notableFeatures: [
        'Caloris Basin — 1,550 km impact crater',
        '3:2 spin-orbit resonance',
        'Ice deposits in permanently shadowed polar craters',
        'Largest iron core relative to size of any planet',
        'MESSENGER mission (2011-2015) mapped entire surface',
      ],
    },
  },
  {
    name: 'Venus',
    color: '#f0dfbd', // Brightened base
    emissive: '#524939',
    radius: 0.09,
    orbitalElements: {
      a: 0.72333566,
      e: 0.00677672,
      i: 3.39467605,
      om: 76.67984255,
      w: 54.92262463,
      q: 0.72333566 * (1 - 0.00677672),
      epoch: J2000_JD,
      tp: 2451737.0,
      period: 224.701,
      ma: 50.37663232,  // L₀ - ω̃₀ = 181.97909950 - 131.60246718
      rates: { aDot: 0.00000390, eDot: -0.00004107, iDot: -0.00078890, omDot: -0.27769418, wbarDot: 0.00268329, L0: 181.97909950, Ldot: 58517.81538729 },
    },
    physical: {
      massKg: '4.867 x 10^24',
      radiusKm: 6051.8,
      diameterKm: 12103.6,
      surfaceGravity: '8.87 m/s^2',
      escapeVelocity: '10.36 km/s',
      rotationPeriod: '243.025 days (retrograde)',
      rotationPeriodDays: -243.025,
      avgTemp: '464 C (hottest planet)',
      moons: 0,
      rings: false,
      atmosphere: 'Dense: 96.5% CO2, 3.5% N2 — Surface pressure 92 atm',
      magneticField: 'None (induced magnetosphere from solar wind)',
      classification: 'Terrestrial',
      description: 'Earth\'s "sister planet" by size but radically different. Runaway greenhouse effect makes it the hottest planet. Rotates backward (retrograde) slower than its orbital period — a Venus day is longer than a Venus year.',
      notableFeatures: [
        'Runaway greenhouse effect — 464 C surface',
        'Retrograde rotation (clockwise when viewed from north)',
        'Day longer than year (243d rotation vs 225d orbit)',
        'Thick sulfuric acid clouds, rains H2SO4',
        'Venera landers (USSR) — first surface images of another planet',
        'Possible phosphine detection (2020) — debated biosignature',
      ],
    },
  },
  {
    name: 'Earth',
    color: '#5b9fe8', // Brightened base
    emissive: '#254a85', // Brighter emissive
    radius: 0.10,
    orbitalElements: {
      a: 1.00000261,
      e: 0.01671123,
      i: -0.00001531,
      om: 0.0,
      w: 102.93768193,
      q: 1.00000261 * (1 - 0.01671123),
      epoch: J2000_JD,
      tp: 2451547.507,
      period: 365.256,
      ma: -2.47310973,   // L₀ - ω̃₀ = 100.46457166 - 102.93768193 (normalizes to 357.527)
      rates: { aDot: 0.00000562, eDot: -0.00004392, iDot: -0.01294668, omDot: 0.0, wbarDot: 0.32327364, L0: 100.46457166, Ldot: 35999.37244981 },
    },
    physical: {
      massKg: '5.972 x 10^24',
      radiusKm: 6371.0,
      diameterKm: 12742.0,
      surfaceGravity: '9.81 m/s^2',
      escapeVelocity: '11.19 km/s',
      rotationPeriod: '23h 56m 4s',
      rotationPeriodDays: 0.99727,
      avgTemp: '15 C (mean surface)',
      moons: 1,
      rings: false,
      atmosphere: '78% N2, 21% O2, 0.9% Ar, 0.04% CO2',
      magneticField: 'Strong dipolar, generated by liquid iron outer core',
      classification: 'Terrestrial',
      description: 'The only known planet with life. Liquid water covers 71% of the surface. A strong magnetic field shields the atmosphere from solar wind stripping. The Moon stabilizes axial tilt, enabling relatively stable climate over geological time.',
      notableFeatures: [
        'Only known planet with liquid surface water',
        'Plate tectonics actively reshaping surface',
        'Strong magnetosphere shielding atmosphere',
        'Moon stabilizes axial tilt at ~23.4 degrees',
        'Densest planet in the solar system (5.51 g/cm3)',
      ],
    },
  },
  {
    name: 'Mars',
    color: '#e55b13', // More vibrant orange/red
    emissive: '#6e2605', // Visible dark red glow
    radius: 0.08,
    orbitalElements: {
      a: 1.52371034,
      e: 0.09339410,
      i: 1.84969142,
      om: 49.55953891,
      w: 286.50170868,   // ω̃₀ - Ω₀ = -23.94362959 - 49.55953891 → +286.497
      q: 1.52371034 * (1 - 0.09339410),
      epoch: J2000_JD,
      tp: 2452195.0,
      period: 686.980,
      ma: 19.39019754,   // L₀ - ω̃₀ = -4.55343205 - (-23.94362959)
      rates: { aDot: 0.00001847, eDot: 0.00007882, iDot: -0.00813131, omDot: -0.29257343, wbarDot: 0.44441088, L0: -4.55343205, Ldot: 19140.30268499 },
    },
    physical: {
      massKg: '6.417 x 10^23',
      radiusKm: 3389.5,
      diameterKm: 6779.0,
      surfaceGravity: '3.72 m/s^2',
      escapeVelocity: '5.03 km/s',
      rotationPeriod: '24h 37m 22s',
      rotationPeriodDays: 1.02595,
      avgTemp: '-65 C (mean surface)',
      moons: 2,
      rings: false,
      atmosphere: 'Thin: 95.3% CO2, 2.7% N2, 1.6% Ar — 0.6% Earth pressure',
      magneticField: 'No global field; remnant crustal magnetism',
      classification: 'Terrestrial',
      description: 'The Red Planet — iron oxide (rust) gives its distinctive color. Evidence of ancient river valleys, lake beds, and possible subsurface liquid water. Primary target for human exploration with multiple active rovers and orbiters.',
      notableFeatures: [
        'Olympus Mons — tallest volcano in solar system (21.9 km)',
        'Valles Marineris — canyon system 4,000 km long',
        'Polar ice caps of water and CO2 ice',
        'Evidence of ancient liquid water and habitable conditions',
        'Perseverance rover collecting samples for Earth return',
        'Two moons: Phobos (likely captured) and Deimos',
      ],
    },
  },
  {
    name: 'Jupiter',
    color: '#d49b4c', // Brightened base
    emissive: '#594017', // Brighter emissive
    radius: 0.20,
    orbitalElements: {
      a: 5.20288700,
      e: 0.04838624,
      i: 1.30439695,
      om: 100.47390909,
      w: -85.74542926,   // ω̃₀ - Ω₀ = 14.72847983 - 100.47390909 (normalizes to 274.255)
      q: 5.20288700 * (1 - 0.04838624),
      epoch: J2000_JD,
      tp: 2451155.0,
      period: 4332.59,
      ma: 19.66796068,   // L₀ - ω̃₀ = 34.39644051 - 14.72847983
      rates: { aDot: -0.00011607, eDot: -0.00013253, iDot: -0.00183714, omDot: 0.20469106, wbarDot: 0.21252668, L0: 34.39644051, Ldot: 3034.74612775 },
    },
    physical: {
      massKg: '1.898 x 10^27',
      radiusKm: 69911,
      diameterKm: 139822,
      surfaceGravity: '24.79 m/s^2',
      escapeVelocity: '59.5 km/s',
      rotationPeriod: '9h 55m 30s (fastest in solar system)',
      rotationPeriodDays: 0.41354,
      avgTemp: '-110 C (cloud top)',
      moons: 95,
      rings: true,
      atmosphere: '89.8% H2, 10.2% He — traces of CH4, NH3, H2O',
      magneticField: 'Strongest in solar system — 20,000x Earth',
      classification: 'Gas Giant',
      description: 'The largest planet — more massive than all other planets combined. Its immense gravity shapes the entire solar system, deflecting comets and asteroids. 3I/ATLAS will pass Jupiter in spring 2026 during its exit trajectory.',
      notableFeatures: [
        'Great Red Spot — anticyclonic storm >400 years old',
        'Fastest rotation of any planet (9h 55m)',
        '95 known moons including Galilean: Io, Europa, Ganymede, Callisto',
        'Europa — subsurface ocean, prime astrobiology target',
        'Io — most volcanically active body in solar system',
        'Faint ring system discovered by Voyager 1 (1979)',
        'Juno spacecraft in orbit since 2016',
      ],
    },
  },
  {
    name: 'Saturn',
    color: '#f2e2b6', // Brightened base
    emissive: '#544e3d',
    radius: 0.17,
    orbitalElements: {
      a: 9.53667594,
      e: 0.05386179,
      i: 2.48599187,
      om: 113.66242448,
      w: -21.06354617,   // ω̃₀ - Ω₀ = 92.59887831 - 113.66242448 (normalizes to 338.936)
      q: 9.53667594 * (1 - 0.05386179),
      epoch: J2000_JD,
      tp: 2452830.0,
      period: 10759.22,
      ma: -42.64463408,  // L₀ - ω̃₀ = 49.95424423 - 92.59887831 (normalizes to 317.356)
      rates: { aDot: -0.00125060, eDot: -0.00050991, iDot: 0.00193609, omDot: -0.28867794, wbarDot: -0.41897216, L0: 49.95424423, Ldot: 1222.49362201 },
    },
    physical: {
      massKg: '5.683 x 10^26',
      radiusKm: 58232,
      diameterKm: 116464,
      surfaceGravity: '10.44 m/s^2',
      escapeVelocity: '35.5 km/s',
      rotationPeriod: '10h 33m 38s',
      rotationPeriodDays: 0.44002,
      avgTemp: '-140 C (cloud top)',
      moons: 146,
      rings: true,
      atmosphere: '96.3% H2, 3.25% He — traces of CH4, NH3',
      magneticField: 'Strong dipolar — ~580x Earth',
      classification: 'Gas Giant',
      description: 'Famous for its spectacular ring system — the most extensive and visible in the solar system. Less dense than water (0.687 g/cm3). Titan, its largest moon, has a thick atmosphere and liquid hydrocarbon lakes.',
      notableFeatures: [
        'Extensive ring system — 282,000 km outer diameter, mostly water ice',
        'Less dense than water — would float (0.687 g/cm3)',
        '146 known moons — most of any planet',
        'Titan — only moon with a thick atmosphere and surface liquids',
        'Enceladus — subsurface ocean, water geysers from south pole',
        'Hexagonal storm pattern at north pole',
        'Cassini-Huygens mission (2004-2017) — 13 years of data',
      ],
    },
  },
  {
    name: 'Uranus',
    color: '#d1e7e7',
    emissive: '#447788',
    radius: 0.16,
    orbitalElements: {
      a: 19.18916464,
      e: 0.04725744,
      i: 0.77263783,
      om: 74.01692503,
      w: 96.93735127,
      q: 19.18916464 * (1 - 0.04725744),
      epoch: J2000_JD,
      tp: 2451545.0,
      period: 30688.5,
      ma: 142.28382821,
      rates: { aDot: -0.00196176, eDot: -0.00004397, iDot: -0.00242939, omDot: 0.04240589, wbarDot: 0.40805281, L0: 313.23810451, Ldot: 428.48202785 },
    },
    physical: {
      massKg: '8.681 x 10^25',
      radiusKm: 25362,
      diameterKm: 50724,
      surfaceGravity: '8.69 m/s^2',
      escapeVelocity: '21.3 km/s',
      rotationPeriod: '17h 14m 24s (retrograde)',
      rotationPeriodDays: -0.71833,
      avgTemp: '-195 C (cloud top)',
      moons: 28,
      rings: true,
      atmosphere: '82.5% H2, 15.2% He, 2.3% CH4',
      magneticField: 'High tilt (59 deg), off-center',
      classification: 'Ice Giant',
      description: 'The seventh planet from the Sun. It rotates on its side, with an axial tilt of 98 degrees, causing extreme seasons. It is an "ice giant" with a water/ammonia/methane mantle.',
      notableFeatures: [
        'Extreme axial tilt of ~98 degrees',
        'Coldest planetary atmosphere in the solar system',
        'Faint vertical ring system',
        'Voyager 2 is the only spacecraft to have visited (1986)',
      ],
    },
  },
  {
    name: 'Neptune',
    color: '#3454df',
    emissive: '#112266',
    radius: 0.155,
    orbitalElements: {
      a: 30.06992276,
      e: 0.00859048,
      i: 1.77004347,
      om: 131.78422574,
      w: -86.81946347,
      q: 30.06992276 * (1 - 0.00859048),
      epoch: J2000_JD,
      tp: 2451545.0,
      period: 60182.0,
      ma: -100.08479196,
      rates: { aDot: 0.00026291, eDot: 0.00005105, iDot: 0.00035372, omDot: -0.00508664, wbarDot: -0.32241464, L0: -55.12002969, Ldot: 218.45945325 },
    },
    physical: {
      massKg: '1.024 x 10^26',
      radiusKm: 24764,
      diameterKm: 49528,
      surfaceGravity: '11.15 m/s^2',
      escapeVelocity: '23.5 km/s',
      rotationPeriod: '16h 6m 36s',
      rotationPeriodDays: 0.67125,
      avgTemp: '-200 C (cloud top)',
      moons: 16,
      rings: true,
      atmosphere: '80% H2, 19% He, 1.5% CH4',
      magneticField: 'High tilt (47 deg), off-center',
      classification: 'Ice Giant',
      description: 'The eighth planet from the Sun. The most distant major planet, characterized by supersonic winds and a dynamic, deep blue atmosphere driven by internal heat.',
      notableFeatures: [
        'Fastest winds in the solar system (up to 2,100 km/h)',
        'Great Dark Spot (storm system observed by Voyager 2)',
        'Triton (largest moon) orbits retrograde and has geysers',
        'Voyager 2 is the only spacecraft to have visited (1989)',
      ],
    },
  },
  {
    name: 'Pluto',
    color: '#dbd7d2',
    emissive: '#444444',
    radius: 0.04,
    orbitalElements: {
      a: 39.482117,
      e: 0.24880766,
      i: 17.16,
      om: 110.303,
      w: 113.834,
      q: 39.482117 * (1 - 0.24880766),
      epoch: J2000_JD,
      tp: 2447775.5,
      period: 90560.0,
      ma: 14.53,
      rates: { aDot: 0, eDot: 0, iDot: 0, omDot: 0, wbarDot: 0, L0: 238.92, Ldot: 145.2 },
    },
    physical: {
      massKg: '1.303 x 10^22',
      radiusKm: 1188.3,
      diameterKm: 2376.6,
      surfaceGravity: '0.62 m/s^2',
      escapeVelocity: '1.2 km/s',
      rotationPeriod: '153h 17m',
      rotationPeriodDays: 6.3868,
      avgTemp: '-232 C',
      moons: 5,
      rings: false,
      atmosphere: 'Nitrogen, methane, carbon monoxide',
      magneticField: 'None',
      classification: 'Dwarf Planet',
      description: 'A large Kuiper belt object and the most famous dwarf planet. It has a highly eccentric and inclined orbit that periodically brings it closer to the Sun than Neptune.',
      notableFeatures: [
        'Tombaugh Regio (prominent heart-shaped feature)',
        'Forms a binary system with its largest moon, Charon',
        'Nitrogen ice glaciers flowing like water on Earth',
        'New Horizons spacecraft performed a historic flyby in 2015',
      ],
    },
  },
]

// Sun physical data (used by InfoPanel)
export const SUN_DATA = {
  spectralType: 'G2V main-sequence',
  massKg: '1.989 x 10^30',
  radiusKm: 695700,
  diameterKm: 1391400,
  surfaceTemp: '5,778 K',
  coreTemp: '~15.7 million K',
  luminosity: '3.828 x 10^26 W',
  age: '~4.6 billion years',
  composition: '73.46% H, 24.85% He, 1.69% heavier elements',
  rotationPeriod: '25.05 days (equator), ~35 days (poles)',
  rotationPeriodDays: 25.05,
  magneticField: 'Complex, reverses every ~11 years (solar cycle)',
  description: 'A G2V main-sequence star containing 99.86% of the total mass of the solar system. Nuclear fusion in the core converts hydrogen to helium, producing the energy that drives all planetary weather, supports life on Earth, and shapes the heliosphere extending beyond the orbit of Pluto.',
  notableFeatures: [
    'Contains 99.86% of solar system mass',
    'Solar wind extends to heliopause (~120 AU)',
    '11-year sunspot / magnetic activity cycle',
    'Coronal mass ejections can disrupt Earth technology',
    'Parker Solar Probe — closest approach to a star',
    'Currently in main-sequence phase, ~5 billion years remaining',
  ],
}

// 3I/ATLAS — The Third Interstellar Object
// JPL orbit solution #50 (2026-01-26, 795 obs, producer: D. Farnocchia)
// Perihelion date: 2025-10-29 ~23:35 TDB → JD 2460977.9824
const ATLAS_TP_JD = 2460977.982400855

export const COMET_3I_ATLAS: CometData = {
  name: '3I/ATLAS',
  designation: '3I',
  fullDesignation: 'C/2025 N1 (ATLAS)',
  type: 'Interstellar Comet (Hyperbolic)',
  discoveryDate: '2025-07-01',
  discoverer: 'ATLAS Survey (Asteroid Terrestrial-impact Last Alert System)',
  observatory: 'ATLAS Chile (W68)',
  orbitalElements: {
    a: -0.2639263740548778,  // AU (negative = hyperbolic)
    e: 6.13940821398633,     // eccentricity (>> 1 = interstellar)
    i: 175.1131132741762,    // degrees — retrograde orbit
    om: 322.1569406699851,   // longitude of ascending node (degrees)
    w: 128.0098678875119,    // argument of perihelion (degrees)
    q: 1.356425374705268,    // perihelion distance (AU)
    epoch: ATLAS_TP_JD,
    tp: ATLAS_TP_JD,         // 2025-10-29 ~23:35 TDB
  },
  physicalData: {
    estimatedDiameter: '0.52-5.6 km (PSF), 0.26-0.37 km (dynamical)',
    absoluteMagnitude: 12.6,
    coma: 'Diffuse coma extending ~30,000-80,000 km post-perihelion',
    nucleus: 'Compact, sub-percent of total scattered light (HST)',
    spectralType: 'CO2-dominated outgassing; CN, H2O, CO, C2, C3, Fe, Ni detected',
  },
  closeApproaches: [
    {
      body: 'Earth',
      date: '2025-12-19',
      distance: '1.798 AU (~269 million km)',
      distanceAU: 1.798,
    },
    {
      body: 'Sun (Perihelion)',
      date: '2025-10-29',
      distance: '1.356 AU (~202.8 million km)',
      distanceAU: 1.356425,
    },
    {
      body: 'Jupiter (flyby)',
      date: '2026-04 (approx)',
      distance: '~3.5 AU (estimated)',
      distanceAU: 3.5,
    },
  ],
  observations: [
    {
      date: '2025-07-01',
      telescope: 'ATLAS Chile (W68)',
      description: 'Discovery observation at 3.8 AU pre-perihelion. Identified as fast-moving object with unusual orbital parameters.',
    },
    {
      date: '2025-07-11',
      telescope: 'Minor Planet Center',
      description: 'Officially designated 3I/ATLAS (C/2025 N1) based on extreme hyperbolic eccentricity e=6.138.',
    },
    {
      date: '2025-07-02 to 2025-09-05',
      telescope: 'TTT (Teide Observatory)',
      description: '37-night campaign detects first wobbling high-latitude jet. Jet at PA ~280 deg with 7.74h periodicity. Rotation axis PA = 280.7 deg.',
    },
    {
      date: '2025-11-20 to 2025-12-27',
      telescope: 'Hubble Space Telescope',
      description: 'Post-perihelion imaging reveals double-jet structure. Larson-Sekanina filtering shows anti-sunward primary jet + opposing secondary jet. Jet PA wobble confirms 7.2h post-perihelion rotation.',
    },
    {
      date: '2025-12-09 to 2025-12-22',
      telescope: 'MPC L92 (Scarmato Observatory)',
      description: 'Photometric light curve analysis: 0.62 mag peak-to-peak variability confirms Prot = 7.136h. Brightness modulation is jet-driven, not shape-driven.',
    },
    {
      date: '2025-12-15',
      telescope: 'Ground-based imaging',
      description: 'Dust anti-tail traced to 50,000 km (red) and 80,000 km (green). Post-perihelion dust speeds 30-120 m/s vs ~5 m/s pre-perihelion.',
    },
    {
      date: '2025-12 (SPHEREx)',
      telescope: 'NASA SPHEREx',
      description: 'CO2 gas emission extending 3 arcmin. H2O 20x brighter post-perihelion. New species: CN, organic C-H, CO, Fe, Ni, C2, C3. Mass flux ~5 billion tons/month.',
    },
    {
      date: '2026-01-22',
      telescope: 'Hubble Space Telescope',
      description: 'Near-perfect opposition alignment (0.69 deg from Sun-Earth axis). Unprecedented view of jet structures and extended anti-tail brightness surge.',
    },
  ],
}

// Comet C/2026 A1 (MAPS) — Brand new sungrazer
export const COMET_C2026_A1: CometData = {
  name: 'C/2026 A1',
  designation: 'C/2026 A1',
  fullDesignation: 'Comet C/2026 A1 (MAPS)',
  type: 'Kreutz Sungrazer',
  discoveryDate: '2026-01-13',
  discoverer: 'MAPS Survey',
  observatory: 'MAPS Chile',
  orbitalElements: {
    a: 110.29,
    e: 0.99995039,
    i: 144.50978822,
    om: 7.86939343,
    w: 86.46312832,
    q: 0.00547133,
    epoch: 2461056.5,     // 2026-01-16
    tp: 2461135.0693,     // 2026-04-04 13:40 UTC
    period: 423042.7,     // days (approx 1158 years)
  },
  physicalData: {
    estimatedDiameter: 'Unknown (likely small)',
    absoluteMagnitude: 14, // Faint discovery
    coma: 'Rapidly brightening on approach to perihelion',
    nucleus: 'Likely to disrupt near perihelion',
    spectralType: 'Unknown',
  },
  closeApproaches: [
    {
      body: 'Sun (Perihelion)',
      date: '2026-04-04',
      distance: '0.0055 AU (~820,000 km)',
      distanceAU: 0.00547133,
    },
  ],
  observations: [
    {
      date: '2026-01-13',
      telescope: 'MAPS Chile',
      description: 'Discovered Jan 2026. It is a "Sungrazer" diving dangerously close to the Sun in April 2026.',
    },
  ],
}

// Rotation and jet parameters derived from peer-reviewed papers
// Sources: Serra-Ricart et al. 2025 (A&A), Scarmato & Loeb 2026 (arXiv:2601.10860)
export const ATLAS_ROTATION = {
  // Pre-perihelion (Jul-Sep 2025)
  prePerihRotPeriodH: 15.48,     // hours (from single polar jet)
  prePerihJetPeriodicityH: 7.74, // hours (jet PA modulation)
  // Post-perihelion (Nov-Dec 2025)
  postPerihRotPeriodH: 7.136,    // hours (photometric, formal)
  postPerihJetPeriodH: 7.20,     // hours (jet PA, conservative)
  // Axis orientation
  spinAxisPA: 280.7,             // degrees (sky-projected, N through E)
  jetPrecessionAngle: 20,        // degrees (jet wobble around spin axis)
  antiSunwardPA: 290,            // degrees (anti-sunward direction)
  axisAlignmentToSun: 20,        // degrees (spin axis within 20deg of sunward)
  // Dust properties
  dustRadiusMicrons: 100,        // effective radius of dominant particles
  prePerihEjectionSpeed: 5,      // m/s
  postPerihEjectionSpeed: 75,    // m/s (30-120 range)
  dustProductionKgPerS: 180,     // at 2 AU
  // Photometric
  lightCurveAmplitude: 0.622,    // peak-to-peak magnitude
}

// ── Interstellar object orbits for comparison view ──
// 1I/'Oumuamua — JPL orbit solution (ecl J2000)
// Source: JPL Small-Body Database, epoch JD 2458080.5 (2017-Nov-22)
export const OUMUAMUA_ORBIT: import('../types').OrbitalElements = {
  a: -1.2722,           // AU (hyperbolic)
  e: 1.20113,           // eccentricity
  i: 122.7417,          // deg
  om: 24.5969,          // deg (Ω)
  w: 241.8105,          // deg (ω)
  q: 0.25559,           // AU (perihelion distance)
  epoch: 2458080.5,
  tp: 2458006.0104,     // 2017-Sep-09 perihelion
}

// 2I/Borisov — JPL orbit solution (ecl J2000)
// Source: JPL Small-Body Database, epoch JD 2458853.5 (2020-Jan-04)
export const BORISOV_ORBIT: import('../types').OrbitalElements = {
  a: -0.8514,           // AU (hyperbolic)
  e: 3.3571,            // eccentricity
  i: 44.0523,           // deg
  om: 308.1481,         // deg (Ω)
  w: 209.1244,          // deg (ω)
  q: 2.0068,            // AU (perihelion distance)
  epoch: 2458853.5,
  tp: 2458826.5491,     // 2019-Dec-08 perihelion
}

// Key dates for the simulation timeline
export const SIM_START = new Date('2025-06-01')
export const SIM_END = new Date('2032-01-01')
export const SIM_DEFAULT = new Date('2025-10-29') // Perihelion

// Color palette
export const COLORS = {
  cometTrail: '#4dd0e1',
  cometGlow: '#00e5ff',
  cometHead: '#80deea',
  sunCore: '#fff9c4',
  sunGlow: '#ffd54f',
  orbitLine: 'rgba(255,255,255,0.12)',
  grid: 'rgba(255,255,255,0.03)',
}

// ── The Sentinel Network Intelligence Briefings ──
// Substack articles tracking 3I/ATLAS — integrated into the mission timeline
export interface SentinelArticle {
  date: Date
  dateStr: string
  title: string
  subtitle: string
  url: string
  classification: 'SITREP' | 'ANALYSIS' | 'CASE FILE' | 'BRIEFING'
}

export const SENTINEL_ARTICLES: SentinelArticle[] = [
  {
    date: new Date('2025-12-19'),
    dateStr: 'DEC 19, 2025',
    title: 'THE DECEMBER INTERSECTION',
    subtitle: 'Advanced spectroscopic, photometric, and electrodynamic anomalies of 3I/ATLAS at perigee.',
    url: 'https://thesentinelnetwork.substack.com/p/the-december-intersection',
    classification: 'ANALYSIS',
  },
  {
    date: new Date('2025-12-20'),
    dateStr: 'DEC 20, 2025',
    title: 'THE SPHEREX INTERCEPT: A FORENSIC AUDIT',
    subtitle: 'New data points confirming stealth, stabilization, and propulsion anomalies.',
    url: 'https://thesentinelnetwork.substack.com/p/the-spherex-intercept-a-forensic',
    classification: 'ANALYSIS',
  },
  {
    date: new Date('2025-12-22'),
    dateStr: 'DEC 22, 2025',
    title: 'THE FISCAL GUNSMOKE',
    subtitle: 'What the December 19 budget spike is actually buying. Narratives are soft; budgets are hard.',
    url: 'https://thesentinelnetwork.substack.com/p/the-fiscal-gunsmoke-what-the-december',
    classification: 'BRIEFING',
  },
  {
    date: new Date('2025-12-24'),
    dateStr: 'DEC 24, 2025',
    title: 'TARGET IS COLD',
    subtitle: 'The strategic meaning of the SETI "null result." Breakthrough Listen searched for a cell phone. They missed the stealth fighter.',
    url: 'https://thesentinelnetwork.substack.com/p/target-is-cold-the-strategic-meaning',
    classification: 'ANALYSIS',
  },
  {
    date: new Date('2025-12-30'),
    dateStr: 'DEC 30, 2025',
    title: 'CASE FILE 1967-EO: THE MALMSTROM OVERRIDE',
    subtitle: 'Engineering forensics on the "impossible" square wave that disabled 20 Minuteman I ICBMs.',
    url: 'https://thesentinelnetwork.substack.com/p/case-file-1967-eo-the-malmstrom-override',
    classification: 'CASE FILE',
  },
  {
    date: new Date('2026-01-06'),
    dateStr: 'JAN 06, 2026',
    title: 'THE GLOMAR CONFIRMATION',
    subtitle: 'Why the CIA just classified a "comet." NASA says rock; CIA says national security. Both cannot be true.',
    url: 'https://thesentinelnetwork.substack.com/p/the-glomar-confirmation-why-the-cia',
    classification: 'BRIEFING',
  },
  {
    date: new Date('2026-01-16'),
    dateStr: 'JAN 16, 2026',
    title: 'SITREP: THE PACIFIC DIVERSION',
    subtitle: 'Deconstructing the Crew-11 evacuation. Operational anomalies in the Jan 15 splashdown suggest containment protocols.',
    url: 'https://thesentinelnetwork.substack.com/p/sitrep-the-pacific-diversion-deconstructing',
    classification: 'SITREP',
  },
  {
    date: new Date('2026-01-17'),
    dateStr: 'JAN 17, 2026',
    title: 'OPERATION LIMESTONE',
    subtitle: 'The KGB "Blue Folder" disinformation campaign and the strategic obfuscation of the 3I/ATLAS intercept.',
    url: 'https://thesentinelnetwork.substack.com/p/operation-limestonethe-kgb-blue-folder',
    classification: 'CASE FILE',
  },
  {
    date: new Date('2026-01-26'),
    dateStr: 'JAN 26, 2026',
    title: 'THE SPECTRUM DATA CHANGES EVERYTHING',
    subtitle: 'We analyzed the new 3I/ATLAS spectrum data. The smoking gun scientists are calling a "lag."',
    url: 'https://thesentinelnetwork.substack.com/p/we-analyzed-the-new-3iatlas-spectrum',
    classification: 'ANALYSIS',
  },
  {
    date: new Date('2026-01-30'),
    dateStr: 'JAN 30, 2026',
    title: 'THE THREE DAYS OF DARKNESS',
    subtitle: 'Why did NASA blind TESS during history\'s most critical intercept? The "safe mode" excuse that doesn\'t add up.',
    url: 'https://thesentinelnetwork.substack.com/p/the-three-days-of-darkness-why-did',
    classification: 'ANALYSIS',
  },
  {
    date: new Date('2026-02-02'),
    dateStr: 'FEB 02, 2026',
    title: 'THE 2028 IMPERATIVE',
    subtitle: 'Why Blue Origin just went dark. The convergence of Chang\'e 8, the West Texas Depot, and 3I/ATLAS anomalies.',
    url: 'https://thesentinelnetwork.substack.com/p/the-2028-imperative-why-blue-origin',
    classification: 'BRIEFING',
  },
  {
    date: new Date('2026-02-03'),
    dateStr: 'FEB 03, 2026',
    title: 'THE SURGE',
    subtitle: 'Science just confirmed the event NASA tried to hide. The "Three Days of Darkness" was a containment protocol for the Opposition Flash.',
    url: 'https://thesentinelnetwork.substack.com/p/the-surge-science-just-confirmed',
    classification: 'BRIEFING',
  },
]
