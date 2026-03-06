import * as THREE from 'three'
import type { OrbitalElements } from '../types'
import { DEG_TO_RAD, SCENE_SCALE, DAYS_PER_YEAR, J2000_JD } from './constants'

/**
 * Solve Kepler's equation for elliptical orbits: M = E - e*sin(E)
 * Uses stable Newton-Raphson with safe initial guess for high eccentricity.
 */
function solveKeplerElliptic(M: number, e: number, tol = 1e-12, maxIter = 100): number {
  // Normalize M to [-π, π] for better symmetry handling near 0
  M = M % (2 * Math.PI)
  if (M > Math.PI) M -= 2 * Math.PI
  if (M < -Math.PI) M += 2 * Math.PI

  let E: number

  // Initial guess strategy
  if (e > 0.8) {
    // For high eccentricity, M = E - e sin E approx E - e(E - E^3/6) = E(1-e) + e E^3/6
    // Near perihelion (small M), E approx (6M/e)^(1/3) if 1-e is negligible,
    // or M/(1-e) if not. 
    // A simple robust guess for e near 1 is Math.PI if M is large, or polynomial term if small.
    // Standard robust starter:
    E = M >= 0 ? Math.PI : -Math.PI
    if (Math.abs(M) < 1.0) {
      // Cubic approximation for small M, high e
      E = Math.cbrt(6 * M)
    }
  } else {
    // Standard guess
    E = M
  }

  for (let i = 0; i < maxIter; i++) {
    const sinE = Math.sin(E)
    const cosE = Math.cos(E)
    const f = E - e * sinE - M
    const fp = 1 - e * cosE

    // Safety against vanishing derivative at perihelion for e ~ 1
    // 1 - e cos E can be very small.
    const denom = Math.abs(fp) < 1e-14 ? 1e-14 : fp

    const dE = f / denom
    E -= dE

    if (Math.abs(dE) < tol) break
  }
  return E
}

/**
 * Solve Kepler's equation for hyperbolic orbits: M = e*sinh(H) - H
 * Newton-Raphson iteration.
 */
function solveKeplerHyperbolic(M: number, e: number, tol = 1e-12, maxIter = 100): number {
  let H = M > 0 ? Math.log(2 * M / e + 1.8) : -Math.log(-2 * M / e + 1.8)
  if (!isFinite(H)) H = M

  for (let i = 0; i < maxIter; i++) {
    const f = e * Math.sinh(H) - H - M
    const fp = e * Math.cosh(H) - 1
    const dH = f / fp
    H -= dH
    if (Math.abs(dH) < tol) break
  }
  return H
}

/**
 * Transform orbital-plane coords (xOrb, yOrb) to heliocentric ecliptic → scene coords.
 */
function orbPlaneToScene(
  xOrb: number, yOrb: number,
  wRad: number, omRad: number, iRad: number,
  target?: THREE.Vector3
): THREE.Vector3 {
  const cosW = Math.cos(wRad), sinW = Math.sin(wRad)
  const cosOm = Math.cos(omRad), sinOm = Math.sin(omRad)
  const cosI = Math.cos(iRad), sinI = Math.sin(iRad)

  const x = (cosOm * cosW - sinOm * sinW * cosI) * xOrb +
    (-cosOm * sinW - sinOm * cosW * cosI) * yOrb
  const y = (sinOm * cosW + cosOm * sinW * cosI) * xOrb +
    (-sinOm * sinW + cosOm * cosW * cosI) * yOrb
  const z = (sinW * sinI) * xOrb + (cosW * sinI) * yOrb

  // Y/Z swap for Three.js coordinate system
  if (target) {
    return target.set(x * SCENE_SCALE, z * SCENE_SCALE, -y * SCENE_SCALE)
  }
  return new THREE.Vector3(x * SCENE_SCALE, z * SCENE_SCALE, -y * SCENE_SCALE)
}

/**
 * Compute 3D position from Keplerian orbital elements at a given Julian Date.
 *
 * For elliptical orbits: uses mean anomaly at epoch (ma) if available,
 * otherwise falls back to perihelion time (tp).
 * If JPL secular rates are provided, orbital elements are corrected
 * for the time elapsed since J2000.
 * For hyperbolic orbits: uses tp directly.
 */
export function orbitalPosition(elements: OrbitalElements, jd: number, target?: THREE.Vector3): THREE.Vector3 {
  let { a, e, i, om, w, q } = elements
  let useJPLMeanLongitude = false
  let M_jpl = 0

  // Apply JPL secular rate corrections if available (per Julian century)
  if (elements.rates) {
    const T = (jd - J2000_JD) / 36525  // Julian centuries since J2000
    a = a + elements.rates.aDot * T
    e = e + elements.rates.eDot * T
    i = i + elements.rates.iDot * T
    om = om + elements.rates.omDot * T
    // Longitude of perihelion at date
    const wbar0 = w + elements.om  // ω̃₀ = ω₀ + Ω₀ (J2000 value)
    const wbar_T = wbar0 + elements.rates.wbarDot * T
    w = wbar_T - om  // ω_T = ω̃_T - Ω_T
    q = a * (1 - e)

    // If L₀ and L̇ are available, compute M directly from mean longitude
    if (elements.rates.L0 !== undefined && elements.rates.Ldot !== undefined) {
      const L_T = elements.rates.L0 + elements.rates.Ldot * T
      M_jpl = (L_T - wbar_T) * DEG_TO_RAD
      useJPLMeanLongitude = true
    }
  }

  const iRad = i * DEG_TO_RAD
  const omRad = om * DEG_TO_RAD
  const wRad = w * DEG_TO_RAD

  let r: number
  let nu: number

  if (e < 1) {
    // ── Elliptical orbit ──
    let M: number
    if (useJPLMeanLongitude) {
      // Use JPL mean longitude method — most accurate
      M = M_jpl
    } else if (elements.ma !== undefined && elements.epoch !== undefined) {
      // Propagate mean anomaly from epoch using period
      const period = elements.period ?? (Math.pow(Math.abs(a), 1.5) * DAYS_PER_YEAR)
      const n = (2 * Math.PI) / period
      const ma0 = elements.ma * DEG_TO_RAD
      const dt = jd - elements.epoch
      M = ma0 + n * dt
    } else {
      // Fallback: compute from perihelion time
      const period = elements.period ?? (Math.pow(Math.abs(a), 1.5) * DAYS_PER_YEAR)
      const n = (2 * Math.PI) / period
      const dt = jd - elements.tp
      M = n * dt
    }

    // Normalize M to [0, 2π]
    M = ((M % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI)

    const E = solveKeplerElliptic(M, e)
    nu = 2 * Math.atan2(
      Math.sqrt(1 + e) * Math.sin(E / 2),
      Math.sqrt(1 - e) * Math.cos(E / 2)
    )
    r = a * (1 - e * Math.cos(E))
  } else {
    // ── Hyperbolic orbit ──
    const absA = Math.abs(a)
    const muAUday2 = (4 * Math.PI * Math.PI) / (DAYS_PER_YEAR * DAYS_PER_YEAR)
    const n = Math.sqrt(muAUday2 / (absA * absA * absA))

    const dt = jd - elements.tp
    const M = n * dt

    const H = solveKeplerHyperbolic(M, e)
    nu = 2 * Math.atan2(
      Math.sqrt(e + 1) * Math.sinh(H / 2),
      Math.sqrt(e - 1) * Math.cosh(H / 2)
    )
    r = q * (1 + e) / (1 + e * Math.cos(nu))
  }

  const xOrb = r * Math.cos(nu)
  const yOrb = r * Math.sin(nu)

  return orbPlaneToScene(xOrb, yOrb, wRad, omRad, iRad, target)
}

/**
 * Generate orbit path points for visualization.
 * For elliptical orbits, applies JPL secular corrections at referenceJD if rates are present.
 */
export function generateOrbitPath(
  elements: OrbitalElements,
  segments = 256,
  timeSpanDays?: number,
  referenceJD?: number
): THREE.Vector3[] {
  let { e, tp, i, om, w, a } = elements

  // Apply secular rate corrections for orbit path rendering
  if (elements.rates && referenceJD) {
    const T = (referenceJD - J2000_JD) / 36525
    a = a + elements.rates.aDot * T
    e = e + elements.rates.eDot * T
    i = i + elements.rates.iDot * T
    om = om + elements.rates.omDot * T
    w = w + (elements.rates.wbarDot - elements.rates.omDot) * T
  }

  const iRad = i * DEG_TO_RAD
  const omRad = om * DEG_TO_RAD
  const wRad = w * DEG_TO_RAD
  const points: THREE.Vector3[] = []

  if (e < 1) {
    // Elliptical — sweep eccentric anomaly E 0 → 2π for a complete closed orbit
    // This distributes points much more evenly in physical space for highly eccentric orbits.
    for (let j = 0; j <= segments; j++) {
      const E = (j / segments) * 2 * Math.PI
      const xOrb = a * (Math.cos(E) - e)
      const yOrb = a * Math.sqrt(1 - e * e) * Math.sin(E)
      points.push(orbPlaneToScene(xOrb, yOrb, wRad, omRad, iRad))
    }
  } else {
    // Hyperbolic — sample around perihelion time window
    const span = timeSpanDays ?? 600
    for (let j = 0; j <= segments; j++) {
      const t = tp - span + (2 * span * j) / segments
      const pos = orbitalPosition(elements, t)
      if (pos.length() < 1000) points.push(pos)
    }
  }

  return points
}
