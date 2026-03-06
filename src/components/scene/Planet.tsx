import { useRef, useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import { useTexture } from '@react-three/drei'
import * as THREE from 'three'
import type { PlanetData } from '../../types'
import { orbitalPosition } from '../../utils/orbital'
import { dateToJD, msToJD, SCENE_SCALE, J2000_JD } from '../../utils/constants'
import { useAppStore, simClock } from '../../store'
import { OrbitLine } from './OrbitLine'
import { setObjectPosition } from '../../utils/objectPositions'
import { EarthSwarm } from './EarthSwarm'
import { TargetReticle, DataLabel } from './HolographicUI'
import { AnalyticTrail } from './AnalyticTrail'
import { MOONS } from '../../utils/extendedBodies'

// Trail colors per planet
const TRAIL_COLORS: Record<string, string> = {
  Mercury: '#b0b0b0',
  Venus: '#e8cda0',
  Earth: '#4a90d9',
  Mars: '#c1440e',
  Jupiter: '#c88b3a',
  Saturn: '#e8d5a3',
}

/* ── Earth atmosphere rim glow shader ──────────────────────────── */
const ATMO_VERT = /* glsl */ `
  varying vec3 vNormal;
  varying vec3 vWorldPosition;
  void main() {
    vNormal = normalize(normalMatrix * normal);
    vWorldPosition = (modelMatrix * vec4(position, 1.0)).xyz;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`
const ATMO_FRAG = /* glsl */ `
  varying vec3 vNormal;
  varying vec3 vWorldPosition;
  uniform vec3 uAtmoColor;
  void main() {
    float rim = 1.0 - abs(dot(vNormal, vec3(0.0, 0.0, 1.0)));
    float intensity = pow(rim, 3.0);
    vec3 col = uAtmoColor * 1.6;
    gl_FragColor = vec4(col, intensity * 0.6);
  }
`

/** Fresnel atmosphere shell */
function Atmosphere({ radius, color }: { radius: number; color: string }) {
  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: ATMO_VERT,
        fragmentShader: ATMO_FRAG,
        uniforms: { uAtmoColor: { value: new THREE.Color(color) } },
        transparent: true,
        side: THREE.FrontSide,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        toneMapped: false,
      }),
    [color]
  )
  return (
    <mesh material={material}>
      <sphereGeometry args={[radius * 1.25, 32, 32]} />
    </mesh>
  )
}

/* ── Earth Fireball Impact Markers ────────────────────────────── */
function FireballMarkers({ radius }: { radius: number }) {
  const ref = useRef<THREE.Points>(null)
  const setSelectedObject = useAppStore((s) => s.setSelectedObject)
  const setFlyToObject = useAppStore((s) => s.setFlyToObject)
  const vec = useMemo(() => new THREE.Vector3(), [])

  const { positions, sizes, phases } = useMemo(() => {
    const count = 15 // random historical impacts
    const pos = new Float32Array(count * 3)
    const sz = new Float32Array(count)
    const ph = new Float32Array(count)

    for (let i = 0; i < count; i++) {
      const phi = Math.acos(2 * Math.random() - 1)
      const theta = Math.random() * Math.PI * 2
      const r = radius * 1.02 // slightly above surface

      pos[i * 3] = r * Math.sin(phi) * Math.cos(theta)
      pos[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta)
      pos[i * 3 + 2] = r * Math.cos(phi)

      sz[i] = Math.random() * 2 + 1.5
      ph[i] = Math.random() * Math.PI * 2
    }
    return { positions: pos, sizes: sz, phases: ph }
  }, [radius])

  const material = useMemo(() => new THREE.ShaderMaterial({
    vertexShader: `
      attribute float aSize;
      attribute float aPhase;
      varying float vPhase;
      void main() {
        vPhase = aPhase;
        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        gl_PointSize = aSize * (10.0 / -mvPos.z);
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: `
      uniform float uTime;
      varying float vPhase;
      void main() {
        vec2 uv = gl_PointCoord - 0.5;
        if (length(uv) > 0.5) discard;
        // flash aggressively
        float alpha = pow(sin(uTime * 5.0 + vPhase), 8.0);
        gl_FragColor = vec4(1.0, 0.4, 0.1, alpha * 0.8);
      }
    `,
    uniforms: { uTime: { value: 0 } },
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    toneMapped: false
  }), [])

  useFrame(() => {
    // Sync fireballs to simulation clock, scaled down so they flash relative to sim speed
    material.uniforms.uTime.value = (simClock.ms / 1000) * 2.0

    // Register active world positions so the camera can track to them
    if (ref.current) {
      const matrixWorld = ref.current.matrixWorld
      for (let i = 0; i < 15; i++) {
        vec.fromArray(positions, i * 3)
        vec.applyMatrix4(matrixWorld)
        setObjectPosition(`Fireball Impact ${i + 1}`, vec)
      }
    }
  })

  return (
    <points
      ref={ref}
      material={material}
      onClick={(e) => {
        e.stopPropagation()
        if (e.index !== undefined) {
          const name = `Fireball Impact ${e.index + 1}`
          setSelectedObject(name)
          setFlyToObject(name)
        }
      }}
      onPointerOver={(e) => {
        e.stopPropagation()
        document.body.style.cursor = 'pointer'
      }}
      onPointerOut={() => {
        document.body.style.cursor = 'default'
      }}
    >
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
        <bufferAttribute attach="attributes-aSize" args={[sizes, 1]} />
        <bufferAttribute attach="attributes-aPhase" args={[phases, 1]} />
      </bufferGeometry>
    </points>
  )
}

/* ── Saturn ring procedural shader ────────────────────────────── */
const RING_VERT = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`
const RING_FRAG = /* glsl */ `
  varying vec2 vUv;
  void main() {
    // Ring geometry default UVs map a unit square across the bounding box.
    // Center is at (0.5, 0.5), edge at 0 and 1.
    float dist = distance(vUv, vec2(0.5, 0.5)) * 2.0; 
    
    // Saturn rings scaling: innerR is 1.4, outerR is 2.8.
    // The geometry bounds are from -outerR to outerR.
    // So innerR boundary is at dist = 0.5.
    float t = (dist - 0.5) * 2.0; 
    
    if (t < 0.0 || t > 1.0) discard;
    
    // Simulate Cassini Division gap and ring bands
    float alpha = 0.0;
    if (t > 0.15 && t < 0.42) alpha = 0.45 + 0.25 * sin(t * 40.0);
    else if (t > 0.46 && t < 0.72) alpha = 0.35 + 0.2 * sin(t * 50.0);
    else if (t > 0.76 && t < 0.95) alpha = 0.12 + 0.08 * sin(t * 60.0);
    
    float r = (210.0 + 30.0 * sin(t * 20.0)) / 255.0;
    float g = (195.0 + 20.0 * sin(t * 15.0)) / 255.0;
    float b = (160.0 + 15.0 * sin(t * 10.0)) / 255.0;
    
    // Smooth transition at edges
    alpha *= smoothstep(0.0, 0.03, t) * smoothstep(1.0, 0.97, t);
    
    gl_FragColor = vec4(r, g, b, alpha * 0.85);
  }
`

function SaturnRings({ radius }: { radius: number }) {
  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: RING_VERT,
        fragmentShader: RING_FRAG,
        transparent: true,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    []
  )

  const innerR = radius * 1.4
  const outerR = radius * 2.8

  return (
    <mesh rotation={[Math.PI / 2 + 0.47, 0, 0]} material={material} receiveShadow castShadow customDepthMaterial={material}>
      <ringGeometry args={[innerR, outerR, 128]} />
    </mesh>
  )
}

/* ── Cinematic Earth Shader Wrapper ────────────────────────────── */
const EARTH_VERT = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vNormal;
  varying vec3 vWorldPosition;
  void main() {
    vUv = uv;
    vNormal = normalize(normalMatrix * normal);
    vWorldPosition = (modelMatrix * vec4(position, 1.0)).xyz;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`
const EARTH_FRAG = /* glsl */ `
  uniform sampler2D tDay;
  uniform sampler2D tNight;
  varying vec2 vUv;
  varying vec3 vNormal;
  varying vec3 vWorldPosition;
  
  void main() {
    vec3 sunPos = vec3(0.0, 0.0, 0.0);
    vec3 sunDir = normalize(sunPos - vWorldPosition);
    float intensity = dot(vNormal, sunDir);
    
    // Smooth transition terminator
    float mixFactor = smoothstep(-0.15, 0.15, intensity);
    
    vec4 dayColor = texture2D(tDay, vUv);
    vec4 nightColor = texture2D(tNight, vUv);
    
    // Boost daylight slightly
    vec3 litDay = dayColor.rgb * max(0.1, intensity) * 1.3;
    
    // Night lights only visible on dark side, boosted
    vec3 litNight = nightColor.rgb * vec3(1.3, 1.1, 0.8) * 2.5;

    vec3 finalColor = mix(litNight, litDay, mixFactor);
    gl_FragColor = vec4(finalColor, 1.0);
  }
`

function CinematicEarth({ radius, segments = 64 }: { radius: number; segments?: number }) {
  const [day, night, clouds] = useTexture([
    'https://unpkg.com/three-globe/example/img/earth-blue-marble.jpg',
    'https://unpkg.com/three-globe/example/img/earth-night.jpg',
    'https://raw.githubusercontent.com/mrdoob/three.js/master/examples/textures/planets/earth_clouds_1024.png'
  ])

  const earthMat = useMemo(() => new THREE.ShaderMaterial({
    vertexShader: EARTH_VERT,
    fragmentShader: EARTH_FRAG,
    uniforms: {
      tDay: { value: day },
      tNight: { value: night }
    }
  }), [day, night])

  const cloudRef = useRef<THREE.Mesh>(null)

  useFrame((_, delta) => {
    if (cloudRef.current) {
      cloudRef.current.rotation.y += delta * 0.03
    }
  })

  return (
    <group>
      <mesh material={earthMat} receiveShadow castShadow>
        <sphereGeometry args={[radius, segments, segments]} />
      </mesh>
      <mesh ref={cloudRef} receiveShadow castShadow>
        <sphereGeometry args={[radius * 1.015, segments, segments]} />
        <meshStandardMaterial
          map={clouds}
          transparent
          opacity={0.4}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </mesh>
    </group>
  )
}

const _worldPos = new THREE.Vector3()
const _tempPos = new THREE.Vector3()

export function Planet({ data }: { data: PlanetData }) {
  const meshRef = useRef<THREE.Mesh>(null)
  const groupRef = useRef<THREE.Group>(null)
  const currentDate = useAppStore((s) => s.currentDate)
  const isColorBlind = useAppStore(s => s.colorBlindMode)
  const selectionColor = isColorBlind ? '#00A2EE' : '#45A29E'

  const masterShowOrbits = useAppStore((s) => s.showOrbits)
  const masterShowLabels = useAppStore((s) => s.showLabels)
  const masterShowTrail = useAppStore((s) => s.showTrail)
  const showOrbits = masterShowOrbits && useAppStore((s) => s.displaySettings.planets.orbits)
  const showLabels = masterShowLabels && useAppStore((s) => s.displaySettings.planets.labels)
  const showTrail = masterShowTrail && useAppStore((s) => s.displaySettings.planets.trails)

  const selectedObject = useAppStore((s) => s.selectedObject)
  const setSelectedObject = useAppStore((s) => s.setSelectedObject)
  const setFlyToObject = useAppStore((s) => s.setFlyToObject)
  const speed = useAppStore((s) => s.speedMultiplier)
  const quality = useAppStore((s) => s.qualitySettings)

  const isSelected = selectedObject === data.name

  const jd = useMemo(() => dateToJD(currentDate), [currentDate])

  // Orbit path shape only needs updating once per sim-day (secular rates change per century)
  const orbitJD = useMemo(() => Math.floor(jd), [jd])

  const position = useMemo(() => {
    return orbitalPosition(data.orbitalElements, jd)
  }, [jd, data.orbitalElements])

  const distAU = useMemo(() => position.length() / SCENE_SCALE, [position])

  useFrame(() => {
    // Compute position at full 60 FPS from simClock (bypasses React)
    const liveJd = msToJD(simClock.ms)
    orbitalPosition(data.orbitalElements, liveJd, _tempPos)

    // Absolute physical rotation based on simulation time
    if (meshRef.current) {
      const rotDays = data.physical?.rotationPeriodDays ?? 1.0;
      const rotationAngle = ((liveJd - J2000_JD) / rotDays) * 2 * Math.PI;
      meshRef.current.rotation.y = rotationAngle;
    }

    if (groupRef.current) {
      groupRef.current.position.copy(_tempPos)
      groupRef.current.updateMatrixWorld()

      // Register WORLD position for camera follow and radar tracking
      groupRef.current.getWorldPosition(_worldPos)
      setObjectPosition(data.name, _worldPos)
    }
  }, -2)

  const hitRadius = Math.max(data.radius * 5, 0.3)
  const trailColor = useMemo(() => new THREE.Color(TRAIL_COLORS[data.name] ?? data.color), [data.name, data.color])

  const moonsList = useMemo(() => MOONS.filter(m => m.parent === data.name), [data.name])

  const segments = quality?.sphereSegments ?? 32

  return (
    <>
      {showOrbits && (
        <OrbitLine
          elements={data.orbitalElements}
          color={isSelected ? selectionColor : data.color}
          opacity={isSelected ? 0.55 : 0.18}
          segments={segments * 8} // Scale orbit detail with planet detail
          referenceJD={orbitJD}
          lineWidth={isSelected ? 2.5 : 1.0}
        />
      )}

      {showTrail && quality?.enableTrails && (
        <AnalyticTrail elements={data.orbitalElements} color={trailColor.getStyle()} radius={data.radius} speedMultiplier={speed} />
      )}

      <group ref={groupRef}>
        <mesh ref={meshRef} receiveShadow castShadow>
          {data.name === 'Earth' ? (
            <CinematicEarth radius={data.radius} segments={segments * 2} />
          ) : (
            <>
              <sphereGeometry args={[data.radius, segments, segments]} />
              <meshStandardMaterial
                color={data.color}
                emissive={data.emissive ?? data.color}
                emissiveIntensity={0.05}
                roughness={0.8}
                metalness={0.1}
              />
            </>
          )}
        </mesh>

        {/* Earth atmosphere rim glow & fireballs & NEO Swarm */}
        {data.name === 'Earth' && (
          <>
            <Atmosphere radius={data.radius} color="#4a90d9" />
            <FireballMarkers radius={data.radius} />
            <EarthSwarm radius={data.radius} />
          </>
        )}
        {/* Venus thick atmosphere */}
        {data.name === 'Venus' && <Atmosphere radius={data.radius} color="#e8cda0" />}

        {/* Saturn rings */}
        {data.name === 'Saturn' && <SaturnRings radius={data.radius} />}

        {/* Invisible hitbox */}
        <mesh
          onClick={(e) => { e.stopPropagation(); setSelectedObject(data.name); setFlyToObject(data.name) }}
          onPointerOver={(e) => { e.stopPropagation(); document.body.style.cursor = 'pointer' }}
          onPointerOut={() => { document.body.style.cursor = 'default' }}
        >
          <sphereGeometry args={[hitRadius, 16, 16]} />
          <meshBasicMaterial visible={false} />
        </mesh>

        {/* Selection ring */}
        {isSelected && (
          <TargetReticle radius={data.radius} />
        )}

        {/* Label — Holographic 3D line style */}
        {showLabels && (
          <DataLabel
            radius={data.radius}
            label={data.name}
            subLabel={isSelected ? `${distAU.toFixed(3)} AU` : undefined}
            color={data.color}
            isSelected={isSelected}
          />
        )}

        {/* Render Moons as visual children (inherits planet coordinate space naturally) */}
        {moonsList.map(moon => (
          <Planet key={moon.name} data={moon} />
        ))}
      </group>
    </>
  )
}


