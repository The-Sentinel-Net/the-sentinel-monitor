import { useEffect, useMemo, useRef } from 'react'
import { useFrame, useLoader, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { useAppStore } from '../../store'

const TWINKLE_VERT = /* glsl */ `
  attribute float aSize;
  attribute float aPhase;
  attribute float aSpeed;
  varying vec3 vColor;
  varying float vTwinkle;
  uniform float uTime;
  uniform float uPixelRatio;

  void main() {
    vColor = color;
    // Layered sine waves for organic shimmer
    float t1 = sin(uTime * aSpeed + aPhase);
    float t2 = sin(uTime * aSpeed * 0.7 + aPhase * 2.3);
    vTwinkle = 0.55 + 0.45 * (t1 * 0.6 + t2 * 0.4);

    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
    gl_PointSize = aSize * uPixelRatio * (200.0 / -mvPosition.z);
    gl_Position = projectionMatrix * mvPosition;
  }
`

const TWINKLE_FRAG = /* glsl */ `
  varying vec3 vColor;
  varying float vTwinkle;

  void main() {
    // Soft circular falloff for each star point
    vec2 uv = gl_PointCoord - 0.5;
    float d = length(uv);
    float alpha = smoothstep(0.5, 0.1, d);
    // Bright core spike
    alpha += 0.3 * smoothstep(0.15, 0.0, d);
    alpha *= vTwinkle;
    gl_FragColor = vec4(vColor * (1.0 + 0.3 * vTwinkle), alpha * 0.9);
  }
`

export function Starfield({ count = 4000 }: { count?: number }) {
  const starsRef = useRef<THREE.Points>(null)
  const { scene } = useThree()
  const quality = useAppStore((s) => s.qualitySettings)

  // Scale star count based on budget
  const actualCount = Math.floor(count * (quality?.particleBudgetScale ?? 1.0))

  // Determine texture resolution (8k/4k fallback)
  const res = quality?.starmapResolution ?? '8k'
  const texturePath = res === '8k' ? '/starmap_8k.jpg' : '/starmap_4k.jpg'

  // Load star map
  const texture = useLoader(THREE.TextureLoader, texturePath)

  useEffect(() => {
    texture.mapping = THREE.EquirectangularReflectionMapping
    texture.colorSpace = THREE.SRGBColorSpace
    scene.background = texture
    return () => {
      scene.background = new THREE.Color('#010108')
    }
  }, [texture, scene])

  // Procedural bright stars layer with per-star twinkle attributes
  const { positions, colors, sizes, phases, speeds } = useMemo(() => {
    const pos = new Float32Array(actualCount * 3)
    const col = new Float32Array(actualCount * 3)
    const sz = new Float32Array(actualCount)
    const ph = new Float32Array(actualCount)
    const sp = new Float32Array(actualCount)

    for (let i = 0; i < actualCount; i++) {
      const theta = Math.random() * Math.PI * 2
      const phi = Math.acos(2 * Math.random() - 1)
      const r = 280 + Math.random() * 120

      pos[i * 3] = r * Math.sin(phi) * Math.cos(theta)
      pos[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta)
      pos[i * 3 + 2] = r * Math.cos(phi)

      const temp = Math.random()
      if (temp < 0.15) {
        col[i * 3] = 0.75; col[i * 3 + 1] = 0.85; col[i * 3 + 2] = 1.0
      } else if (temp < 0.75) {
        col[i * 3] = 1.0; col[i * 3 + 1] = 1.0; col[i * 3 + 2] = 1.0
      } else if (temp < 0.92) {
        col[i * 3] = 1.0; col[i * 3 + 1] = 0.95; col[i * 3 + 2] = 0.8
      } else {
        col[i * 3] = 1.0; col[i * 3 + 1] = 0.8; col[i * 3 + 2] = 0.6
      }

      sz[i] = Math.random() < 0.03
        ? 1.0 + Math.random() * 1.5
        : 0.15 + Math.random() * 0.5

      // Per-star random phase and twinkle speed
      ph[i] = Math.random() * Math.PI * 2
      sp[i] = 0.3 + Math.random() * 1.8
    }

    return { positions: pos, colors: col, sizes: sz, phases: ph, speeds: sp }
  }, [actualCount])

  const shaderMaterial = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: TWINKLE_VERT,
        fragmentShader: TWINKLE_FRAG,
        uniforms: {
          uTime: { value: 0 },
          uPixelRatio: { value: Math.min(window.devicePixelRatio, 2) },
        },
        vertexColors: true,
        transparent: true,
        depthWrite: false,
        fog: false,
        blending: THREE.AdditiveBlending,
      }),
    []
  )

  useFrame((_, delta) => {
    if (starsRef.current) {
      starsRef.current.rotation.y += delta * 0.0003
    }
    shaderMaterial.uniforms.uTime.value += delta
  })

  // Prevent rendering if count is 0
  if (actualCount === 0) return null

  return (
    <points ref={starsRef} frustumCulled={false} renderOrder={-1000} material={shaderMaterial}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
        <bufferAttribute attach="attributes-color" args={[colors, 3]} />
        <bufferAttribute attach="attributes-aSize" args={[sizes, 1]} />
        <bufferAttribute attach="attributes-aPhase" args={[phases, 1]} />
        <bufferAttribute attach="attributes-aSpeed" args={[speeds, 1]} />
      </bufferGeometry>
    </points>
  )
}
