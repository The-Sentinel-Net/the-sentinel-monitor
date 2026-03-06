import * as THREE from 'three'

const cache = new Map<string, THREE.Texture>()

/**
 * Generate a radial gradient texture for additive glow effects.
 * Eliminates the "square sprite" problem.
 */
export function createGlowTexture(
  size = 128,
  innerColor = '255,255,255',
  falloff = 2.0,
): THREE.Texture {
  const key = `${size}-${innerColor}-${falloff}`
  if (cache.has(key)) return cache.get(key)!

  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext('2d')!
  const half = size / 2

  const gradient = ctx.createRadialGradient(half, half, 0, half, half, half)
  gradient.addColorStop(0, `rgba(${innerColor}, 1.0)`)
  gradient.addColorStop(0.15, `rgba(${innerColor}, 0.6)`)
  gradient.addColorStop(0.4, `rgba(${innerColor}, 0.15)`)
  gradient.addColorStop(0.7, `rgba(${innerColor}, 0.03)`)
  gradient.addColorStop(1, `rgba(${innerColor}, 0.0)`)

  ctx.fillStyle = gradient
  ctx.fillRect(0, 0, size, size)

  const tex = new THREE.CanvasTexture(canvas)
  tex.needsUpdate = true
  cache.set(key, tex)
  return tex
}
