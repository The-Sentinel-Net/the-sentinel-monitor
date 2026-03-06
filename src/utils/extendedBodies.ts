import type { PlanetData, CometData, DynamicNeoData } from '../types'
import { J2000_JD } from './constants'

export const DWARF_PLANETS: PlanetData[] = [
    {
        name: 'Ceres',
        color: '#999999',
        emissive: '#222222',
        radius: 0.04,
        orbitalElements: {
            a: 2.767,
            e: 0.0789,
            i: 10.59,
            om: 80.39,
            w: 73.0,
            q: 2.767 * (1 - 0.0789),
            epoch: J2000_JD,
            tp: 2451545.0,
            period: 1682.0,
            ma: 71.9
        },
        physical: {
            massKg: '9.39 x 10^20',
            radiusKm: 476,
            diameterKm: 952,
            surfaceGravity: '0.27 m/s^2',
            escapeVelocity: '0.51 km/s',
            rotationPeriod: '9 hours',
            rotationPeriodDays: 0.375,
            avgTemp: '-105 C',
            moons: 0,
            rings: false,
            atmosphere: 'Trace water vapor',
            magneticField: 'None',
            classification: 'Dwarf Planet / Asteroid',
            description: 'The largest object in the main asteroid belt, making up roughly a third of its mass. It is the only dwarf planet located in the inner solar system.',
            notableFeatures: [
                'Ahuna Mons - a cryovolcano',
                'Occator Crater bright salt deposits',
                'Visited by NASA Dawn mission'
            ]
        }
    },
    {
        name: 'Haumea',
        color: '#dddddd',
        emissive: '#333333',
        radius: 0.035,
        orbitalElements: {
            a: 43.11,
            e: 0.198,
            i: 28.2,
            om: 122.0,
            w: 238.8,
            q: 34.58,
            epoch: J2000_JD,
            tp: 2448332.5,
            period: 103400.0,
            ma: 219.0
        },
        physical: {
            massKg: '4.0 x 10^21',
            radiusKm: 798,
            diameterKm: 1596,
            surfaceGravity: '0.4 m/s^2',
            escapeVelocity: '0.8 km/s',
            rotationPeriod: '3.9 hours',
            rotationPeriodDays: 0.16,
            avgTemp: '-223 C',
            moons: 2,
            rings: true,
            atmosphere: 'None',
            magneticField: 'Unknown',
            classification: 'Dwarf Planet',
            description: 'A rapidly rotating dwarf planet in the Kuiper belt, causing it to have a highly elongated, football-like shape.',
            notableFeatures: [
                'Extreme rotational elongation',
                'First known TNO with a ring system',
                'Moons: Hiʻiaka and Namaka'
            ]
        }
    },
    {
        name: 'Makemake',
        color: '#ccbb99',
        emissive: '#332211',
        radius: 0.035,
        orbitalElements: {
            a: 45.43,
            e: 0.161,
            i: 29.0,
            om: 79.6,
            w: 296.0,
            q: 38.09,
            epoch: J2000_JD,
            tp: 2427891.0,
            period: 112000.0,
            ma: 161.0
        }
    },
    {
        name: 'Eris',
        color: '#eeeeee',
        emissive: '#444444',
        radius: 0.038,
        orbitalElements: {
            a: 67.8,
            e: 0.436,
            i: 43.8,
            om: 35.9,
            w: 151.6,
            q: 38.2,
            epoch: J2000_JD,
            tp: 2441999.5,
            period: 203800.0,
            ma: 23.0
        }
    },
    {
        name: 'Sedna',
        color: '#aa5555',
        emissive: '#331111',
        radius: 0.03,
        orbitalElements: {
            a: 499.9,
            e: 0.849,
            i: 11.9,
            om: 144.5,
            w: 311.5,
            q: 76.1,
            epoch: J2000_JD,
            tp: 2479524.5,
            period: 4140000.0,
            ma: 358.0
        }
    }
]

export const ASTEROIDS: DynamicNeoData[] = [
    {
        name: 'Vesta', des: '4', radius: 0.02,
        orbitalElements: { a: 2.362, e: 0.089, i: 7.14, om: 103.8, w: 151.2, q: 2.152, epoch: J2000_JD, tp: 2451310.5, period: 1325.7, ma: 68.0 }
    },
    {
        name: 'Pallas', des: '2', radius: 0.02,
        orbitalElements: { a: 2.772, e: 0.231, i: 34.8, om: 173.0, w: 310.2, q: 2.13, epoch: J2000_JD, tp: 2451450.5, period: 1686.0, ma: 45.0 }
    },
    {
        name: 'Hygiea', des: '10', radius: 0.02,
        orbitalElements: { a: 3.139, e: 0.112, i: 3.84, om: 283.2, w: 312.3, q: 2.78, epoch: J2000_JD, tp: 2451610.5, period: 2031.0, ma: 345.0 }
    },
    {
        name: '16 Psyche', des: '16', radius: 0.02,
        orbitalElements: { a: 2.924, e: 0.133, i: 3.10, om: 150.3, w: 227.1, q: 2.53, epoch: J2000_JD, tp: 2451390.5, period: 1826.0, ma: 18.0 }
    },
    {
        name: 'Apophis', des: '99942', radius: 0.015,
        orbitalElements: { a: 0.922, e: 0.191, i: 3.33, om: 203.9, w: 126.4, q: 0.746, epoch: J2000_JD, tp: 2451550.5, period: 323.5, ma: 212.0 }
    },
    {
        name: 'Bennu', des: '101955', radius: 0.012,
        orbitalElements: { a: 1.126, e: 0.203, i: 6.03, om: 2.06, w: 66.2, q: 0.897, epoch: J2000_JD, tp: 2451500.5, period: 436.6, ma: 101.0 }
    },
    {
        name: 'Ryugu', des: '162173', radius: 0.012,
        orbitalElements: { a: 1.189, e: 0.190, i: 5.88, om: 251.5, w: 211.4, q: 0.963, epoch: J2000_JD, tp: 2451580.5, period: 474.0, ma: 312.0 }
    }
]

export const SPACECRAFT: DynamicNeoData[] = [
    {
        name: 'Voyager 1', des: 'VGR1', radius: 0.01,
        orbitalElements: { a: -3.2, e: 3.7, i: 35.8, om: 10.0, w: 100.0, q: 8.9, epoch: J2000_JD, tp: 2445000.0, period: 999999 }
    },
    {
        name: 'Voyager 2', des: 'VGR2', radius: 0.01,
        orbitalElements: { a: -3.5, e: 3.4, i: -40.0, om: 50.0, w: 50.0, q: 9.1, epoch: J2000_JD, tp: 2446000.0, period: 999999 }
    },
    {
        name: 'New Horizons', des: 'NH', radius: 0.01,
        orbitalElements: { a: -4.1, e: 3.0, i: 2.9, om: 100.0, w: 200.0, q: 9.5, epoch: J2000_JD, tp: 2449000.0, period: 999999 }
    },
    {
        name: 'Parker Solar Probe', des: 'PSP', radius: 0.01,
        // Note: uses Venus gravity assists, but we represent an approximation of its inner highly eccentric orbit
        orbitalElements: { a: 0.35, e: 0.88, i: 3.4, om: 300.0, w: 150.0, q: 0.04, epoch: J2000_JD, tp: 2458000.0, period: 88.0, ma: 0.0 }
    }
]

export const HISTORICAL_COMETS: CometData[] = [
    {
        name: '1P/Halley',
        designation: '1P',
        fullDesignation: '1P/Halley',
        type: 'Short-Period Comet',
        discoveryDate: '1758 (Predicted)',
        discoverer: 'Edmond Halley',
        observatory: 'Various',
        orbitalElements: {
            a: 17.834,
            e: 0.967,
            i: 162.26,
            om: 58.42,
            w: 111.33,
            q: 0.586,
            epoch: 2449400.5,
            tp: 2446470.9,
            period: 27500.0 // approx 75 years
        },
        physicalData: {
            estimatedDiameter: '11 km',
            absoluteMagnitude: 5.5,
            coma: 'Active during inner solar system passage',
            nucleus: 'Peanut-shaped (Giotto probe observation)',
            spectralType: 'Water, CO, CH4, NH3'
        },
        closeApproaches: [],
        observations: []
    },
    {
        name: '67P',
        designation: '67P',
        fullDesignation: '67P/Churyumov-Gerasimenko',
        type: 'Jupiter-Family Comet',
        discoveryDate: '1969',
        discoverer: 'Churyumov & Gerasimenko',
        observatory: 'Alma-Ata',
        orbitalElements: {
            a: 3.463,
            e: 0.641,
            i: 7.04,
            om: 50.1,
            w: 12.7,
            q: 1.243,
            epoch: J2000_JD,
            tp: 2457249.5,
            period: 2355.0 // 6.45 years
        },
        physicalData: {
            estimatedDiameter: '4.3 km',
            absoluteMagnitude: 11.4,
            coma: 'Actively mapped by Rosetta',
            nucleus: 'Distinctive bi-lobed "rubber duck" shape',
            spectralType: 'High organics and diverse volatiles'
        },
        closeApproaches: [],
        observations: []
    }
]

// Note: Moons use elements relative to their parent planet's center.
// For orbitalPosition to evaluate correctly, 'a' is in AU (but very small) 
// and 'period' MUST be specified in days so it doesn't assume solar mass gravity.
export type MoonData = PlanetData & { parent: string }

export const MOONS: MoonData[] = [
    {
        name: 'Luna', parent: 'Earth', color: '#cccccc', emissive: '#333333', radius: 0.02,
        orbitalElements: { a: 0.00257, e: 0.0549, i: 5.14, om: 125.0, w: 318.0, q: 0.0024, epoch: J2000_JD, tp: 2451545.0, period: 27.32, ma: 135.0 }
    },
    {
        name: 'Io', parent: 'Jupiter', color: '#ffff55', emissive: '#aa8800', radius: 0.02,
        orbitalElements: { a: 0.00281, e: 0.0041, i: 0.05, om: 43.9, w: 84.1, q: 0.0028, epoch: J2000_JD, tp: 2451545.0, period: 1.769, ma: 342.0 }
    },
    {
        name: 'Europa', parent: 'Jupiter', color: '#aaaaff', emissive: '#222255', radius: 0.018,
        orbitalElements: { a: 0.00448, e: 0.009, i: 0.47, om: 219.1, w: 88.0, q: 0.0044, epoch: J2000_JD, tp: 2451545.0, period: 3.551, ma: 171.0 }
    },
    {
        name: 'Ganymede', parent: 'Jupiter', color: '#aaaaaa', emissive: '#333333', radius: 0.028,
        orbitalElements: { a: 0.00715, e: 0.0013, i: 0.20, om: 63.5, w: 192.4, q: 0.0071, epoch: J2000_JD, tp: 2451545.0, period: 7.154, ma: 317.0 }
    },
    {
        name: 'Callisto', parent: 'Jupiter', color: '#888888', emissive: '#222222', radius: 0.026,
        orbitalElements: { a: 0.01258, e: 0.0074, i: 0.19, om: 298.8, w: 52.6, q: 0.0124, epoch: J2000_JD, tp: 2451545.0, period: 16.689, ma: 181.0 }
    },
    {
        name: 'Titan', parent: 'Saturn', color: '#ffaa00', emissive: '#553300', radius: 0.027,
        orbitalElements: { a: 0.00816, e: 0.0288, i: 0.34, om: 168.0, w: 186.0, q: 0.0079, epoch: J2000_JD, tp: 2451545.0, period: 15.945, ma: 88.0 }
    },
    {
        name: 'Enceladus', parent: 'Saturn', color: '#ffffff', emissive: '#555555', radius: 0.012,
        orbitalElements: { a: 0.00159, e: 0.0047, i: 0.0, om: 0.0, w: 0.0, q: 0.0015, epoch: J2000_JD, tp: 2451545.0, period: 1.37, ma: 12.0 }
    }
]
