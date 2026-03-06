import { useRef, useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { COMET_3I_ATLAS, ATLAS_ROTATION, dateToJD, msToJD, SCENE_SCALE } from '../../utils/constants'
import { orbitalPosition } from '../../utils/orbital'
import { useAppStore, simClock } from '../../store'
import { OrbitLine } from './OrbitLine'
import { createGlowTexture } from '../../utils/textures'
import { setObjectPosition } from '../../utils/objectPositions'
import type { CometData } from '../../types'
import { TargetReticle, DataLabel } from './HolographicUI'

const DEG = Math.PI / 180

const _sunDir = new THREE.Vector3()
const _spinAxis = new THREE.Vector3()
const _perp = new THREE.Vector3()
const _jetDir = new THREE.Vector3()
const _up = new THREE.Vector3(0, 1, 0)
const _quat = new THREE.Quaternion()
const _tailDir = new THREE.Vector3()
const _tailPos = new THREE.Vector3()
const _tailLook = new THREE.Vector3()
const _tempPos = new THREE.Vector3()

// --- SIMPLIFIED SHADERS ---
// Replaced complex snoise3D with simple sine-wave interference patterns 
// to avoid GPU precision issues and artifacts on some drivers.

const tailVert = `
varying vec2 vUv;
void main() {
  vUv = uv;
  vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
  gl_Position = projectionMatrix * mvPosition;
}
`

const tailFrag = `
uniform vec3 uColor;
uniform float uOpacity;
uniform float uTime;
varying vec2 vUv;

void main() {
  // Simple sine wave interference for "plasma" look
  float wave = sin(vUv.y * 20.0 - uTime * 3.0) * 0.5 + 0.5;
  float wave2 = cos(vUv.y * 15.0 - uTime * 5.0 + vUv.x * 10.0) * 0.5 + 0.5;
  float noiseVal = mix(wave, wave2, 0.5);
  
  // Fade edges
  float edge = clamp(sin(vUv.x * 3.14159), 0.0, 1.0);
  float alpha = pow(edge, 1.5) * pow(clamp(vUv.y, 0.001, 1.0), 1.5) * (0.6 + 0.4 * noiseVal) * uOpacity;
  
  gl_FragColor = vec4(uColor, clamp(alpha, 0.0, 1.0));
}
`

const volumetricConeFrag = `
uniform vec3 uColor;
uniform float uOpacity;
uniform float uTime;
varying vec2 vUv;

void main() {
  // Simple flowing structure
  float flow = sin(vUv.y * 30.0 - uTime * 8.0 + vUv.x * 5.0) * 0.5 + 0.5;
  float edge = clamp(sin(vUv.x * 3.14159), 0.0, 1.0);
  
  float alpha = pow(edge, 1.2) * pow(clamp(vUv.y, 0.001, 1.0), 0.4) * (0.7 + 0.3 * flow) * uOpacity;
  gl_FragColor = vec4(uColor, clamp(alpha, 0.0, 1.0));
}
`

const nucleusVert = `
varying vec2 vUv;
varying vec3 vNormal;
varying vec3 vViewDir;
varying float vPulse;
uniform float uTime;

void main() {
  vUv = uv;
  vec3 pos = position;
  
  // Simple breathing pulse instead of noise displacement
  float pulse = sin(uTime * 2.0 + pos.x * 5.0) * 0.03;
  pos += normal * pulse;
  vPulse = pulse;
  
  vNormal = normalize(normalMatrix * normal);
  vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
  vViewDir = normalize(-mvPosition.xyz);
  gl_Position = projectionMatrix * mvPosition;
}
`

const nucleusFrag = `
varying vec2 vUv;
varying vec3 vNormal;
varying vec3 vViewDir;
varying float vPulse;
uniform vec3 uColor;
uniform vec3 uEmission;

void main() {
  float fresnel = clamp(1.0 - dot(vNormal, vViewDir), 0.0, 1.0);
  fresnel = pow(fresnel, 1.5);
  
  vec3 base = uColor * (0.8 + 0.2 * vPulse);
  vec3 finalColor = mix(base, uEmission, clamp(fresnel * 0.9, 0.0, 1.0));
  
  gl_FragColor = vec4(finalColor, 1.0);
}
`

/** Coma dust cloud — CO2-driven sublimation particles */
function ComaClouds({ radius = 0.12, activity = 1 }: { radius?: number; activity?: number }) {
  const isColorBlind = useAppStore(s => s.colorBlindMode)
  const texColor = isColorBlind ? '153,216,248' : '178,235,242'
  const hexColor = isColorBlind ? '#99d8f8' : '#b2ebf2'
  const pointsRef = useRef<THREE.Points>(null)
  const tex = useMemo(() => createGlowTexture(64, texColor), [texColor])

  const positions = useMemo(() => {
    const count = Math.floor(200 * activity)
    const pos = new Float32Array(count * 3)
    for (let i = 0; i < count; i++) {
      const theta = Math.random() * Math.PI * 2
      const phi = Math.acos(2 * Math.random() - 1)
      const r = Math.random() * radius
      pos[i * 3] = r * Math.sin(phi) * Math.cos(theta)
      pos[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta)
      pos[i * 3 + 2] = r * Math.cos(phi)
    }
    return pos
  }, [radius, activity])

  useFrame((_, delta) => {
    if (pointsRef.current) {
      pointsRef.current.rotation.y += delta * 0.4
      pointsRef.current.rotation.x += delta * 0.15
    }
  })

  return (
    <points ref={pointsRef} frustumCulled={false}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <pointsMaterial
        map={tex}
        color={hexColor}
        size={0.03}
        transparent
        opacity={0.45 * activity}
        depthWrite={false}
        sizeAttenuation
        blending={THREE.AdditiveBlending}
      />
    </points>
  )
}

/** Wobbling jet */
function WobblingJet({
  cometPosition,
  isPrimary = true,
  activity = 1,
}: {
  cometPosition: THREE.Vector3
  isPrimary?: boolean
  activity?: number
}) {
  const isColorBlind = useAppStore(s => s.colorBlindMode)
  const primaryTexColor = isColorBlind ? '54,197,248' : '77,208,225'
  const secondaryTexColor = isColorBlind ? '153,216,248' : '128,203,196'
  const primaryHex = isColorBlind ? '#36c5f8' : '#4dd0e1'
  const secondaryHex = isColorBlind ? '#99d8f8' : '#80cbc4'

  const jetGroupRef = useRef<THREE.Group>(null)
  const particlesRef = useRef<THREE.Points>(null)
  const matRef = useRef<THREE.ShaderMaterial>(null)
  const tex = useMemo(() => createGlowTexture(32, isPrimary ? primaryTexColor : secondaryTexColor), [isPrimary, primaryTexColor, secondaryTexColor])

  const particleData = useMemo(() => {
    const count = isPrimary ? 120 : 60
    const positions = new Float32Array(count * 3)
    const opacities = new Float32Array(count)
    for (let i = 0; i < count; i++) {
      const t = Math.random()
      const length = isPrimary ? 0.8 : 0.4
      const spread = 0.02 + t * 0.06
      const angle = Math.random() * Math.PI * 2
      positions[i * 3] = Math.cos(angle) * spread
      positions[i * 3 + 1] = t * length
      positions[i * 3 + 2] = Math.sin(angle) * spread
      opacities[i] = (1 - t) * 0.8
    }
    return { positions, opacities, count }
  }, [isPrimary])

  const jetColor = isPrimary ? primaryHex : secondaryHex
  const baseOpacity = (isPrimary ? 0.35 : 0.15) * activity

  const uniforms = useMemo(() => ({
    uColor: { value: new THREE.Color(jetColor) },
    uOpacity: { value: baseOpacity * 0.8 },
    uTime: { value: 0 }
  }), [jetColor, baseOpacity])

  useFrame((state) => {
    if (matRef.current) matRef.current.uniforms.uTime.value = state.clock.elapsedTime
    if (!jetGroupRef.current || cometPosition.length() < 0.1) return

    const perihelionMs = 1761696000000 // new Date('2025-10-29T00:00:00Z').getTime()
    const isPastPerihelion = simClock.ms > perihelionMs
    const periodHours = isPastPerihelion
      ? ATLAS_ROTATION.postPerihRotPeriodH
      : ATLAS_ROTATION.prePerihRotPeriodH
    const msElapsed = simClock.ms - perihelionMs
    const hoursElapsed = msElapsed / (1000 * 60 * 60)
    const phase = (hoursElapsed / periodHours) * Math.PI * 2

    _sunDir.copy(cometPosition).normalize().negate()
    _spinAxis.copy(_sunDir)
    const precAngle = ATLAS_ROTATION.jetPrecessionAngle * DEG
    _perp.set(0, 1, 0)
    if (Math.abs(_spinAxis.dot(_perp)) > 0.99) _perp.set(1, 0, 0)
    _perp.cross(_spinAxis).normalize()
    _jetDir.copy(_spinAxis)
      .applyAxisAngle(_perp, precAngle)
      .applyAxisAngle(_spinAxis, phase)
    if (!isPrimary) _jetDir.negate()
    _quat.setFromUnitVectors(_up, _jetDir)
    jetGroupRef.current.quaternion.copy(_quat)
  })

  return (
    <group ref={jetGroupRef}>
      <points ref={particlesRef} frustumCulled={false}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[particleData.positions, 3]} />
        </bufferGeometry>
        <pointsMaterial
          map={tex}
          color={jetColor}
          size={isPrimary ? 0.03 : 0.02}
          transparent
          opacity={baseOpacity}
          depthWrite={false}
          sizeAttenuation
          blending={THREE.AdditiveBlending}
        />
      </points>
      <mesh frustumCulled={false}>
        <cylinderGeometry args={[0.002, isPrimary ? 0.04 : 0.025, isPrimary ? 0.7 : 0.35, 16, 16, true]} />
        <shaderMaterial
          ref={matRef}
          vertexShader={tailVert}
          fragmentShader={volumetricConeFrag}
          uniforms={uniforms}
          transparent
          depthWrite={false}
          blending={THREE.AdditiveBlending}
          side={THREE.DoubleSide}
        />
      </mesh>
    </group>
  )
}

/** Broad dust tail */
function DustTail({ cometPosition, activity = 1 }: { cometPosition: THREE.Vector3; activity?: number }) {
  const isColorBlind = useAppStore(s => s.colorBlindMode)
  const hexColor = isColorBlind ? '#36c5f8' : '#4dd0e1'
  const meshRef = useRef<THREE.Mesh>(null)
  const matRef = useRef<THREE.ShaderMaterial>(null)

  const uniforms = useMemo(() => ({
    uColor: { value: new THREE.Color(hexColor) },
    uOpacity: { value: 0.14 * activity },
    uTime: { value: 0 }
  }), [activity, hexColor])

  useFrame((state) => {
    if (matRef.current) matRef.current.uniforms.uTime.value = state.clock.elapsedTime
    if (meshRef.current && cometPosition.length() > 0.1) {
      _tailDir.copy(cometPosition).normalize()
      const tailLength = Math.min(3.0, 12.0 / cometPosition.length()) * activity
      meshRef.current.position.copy(_tailPos.copy(_tailDir).multiplyScalar(tailLength * 0.5))
      meshRef.current.lookAt(_tailLook.copy(_tailDir).multiplyScalar(100))
      meshRef.current.scale.set(0.03, 0.03, tailLength)
    }
  })

  return (
    <mesh ref={meshRef} frustumCulled={false}>
      <cylinderGeometry args={[0.008, 0.6, 1, 16, 16, true]} />
      <shaderMaterial
        ref={matRef}
        vertexShader={tailVert}
        fragmentShader={tailFrag}
        uniforms={uniforms}
        transparent
        depthWrite={false}
        blending={THREE.AdditiveBlending}
        side={THREE.DoubleSide}
      />
    </mesh>
  )
}

/** Ion tail */
function IonTail({ cometPosition, activity = 1 }: { cometPosition: THREE.Vector3; activity?: number }) {
  const meshRef = useRef<THREE.Mesh>(null)
  const matRef = useRef<THREE.ShaderMaterial>(null)

  const uniforms = useMemo(() => ({
    uColor: { value: new THREE.Color('#4488ff') },
    uOpacity: { value: 0.12 * activity },
    uTime: { value: 0 }
  }), [activity])

  useFrame((state) => {
    if (matRef.current) matRef.current.uniforms.uTime.value = state.clock.elapsedTime
    if (meshRef.current && cometPosition.length() > 0.1) {
      _tailDir.copy(cometPosition).normalize()
      const tailLength = Math.min(4.0, 16.0 / cometPosition.length()) * activity
      meshRef.current.position.copy(_tailPos.copy(_tailDir).multiplyScalar(tailLength * 0.5))
      meshRef.current.lookAt(_tailLook.copy(_tailDir).multiplyScalar(100))
      meshRef.current.scale.set(0.01, 0.01, tailLength)
    }
  })

  return (
    <mesh ref={meshRef} frustumCulled={false}>
      <cylinderGeometry args={[0.003, 0.12, 1, 16, 16, true]} />
      <shaderMaterial
        ref={matRef}
        vertexShader={tailVert}
        fragmentShader={tailFrag}
        uniforms={uniforms}
        transparent
        depthWrite={false}
        blending={THREE.AdditiveBlending}
        side={THREE.DoubleSide}
      />
    </mesh>
  )
}

/** Dust anti-tail */
function DustAntiTail({ cometPosition, activity = 1 }: { cometPosition: THREE.Vector3; activity?: number }) {
  const isColorBlind = useAppStore(s => s.colorBlindMode)
  const hexColor = isColorBlind ? '#99d8f8' : '#80cbc4'
  const meshRef = useRef<THREE.Mesh>(null)
  const matRef = useRef<THREE.ShaderMaterial>(null)

  const uniforms = useMemo(() => ({
    uColor: { value: new THREE.Color(hexColor) },
    uOpacity: { value: 0.06 * activity },
    uTime: { value: 0 }
  }), [activity, hexColor])

  useFrame((state) => {
    if (matRef.current) matRef.current.uniforms.uTime.value = state.clock.elapsedTime
    if (meshRef.current && cometPosition.length() > 0.1) {
      _tailDir.copy(cometPosition).normalize().negate()
      const tailLength = Math.min(0.6, 2.5 / cometPosition.length()) * activity
      meshRef.current.position.copy(_tailPos.copy(_tailDir).multiplyScalar(tailLength * 0.4))
      meshRef.current.lookAt(_tailLook.copy(_tailDir).multiplyScalar(100))
      meshRef.current.scale.set(0.01, 0.01, tailLength)
    }
  })

  return (
    <mesh ref={meshRef} frustumCulled={false}>
      <coneGeometry args={[0.8, 1, 16, 16, true]} />
      <shaderMaterial
        ref={matRef}
        vertexShader={tailVert}
        fragmentShader={volumetricConeFrag}
        uniforms={uniforms}
        transparent
        depthWrite={false}
        blending={THREE.AdditiveBlending}
        side={THREE.DoubleSide}
      />
    </mesh>
  )
}

/** Dynamic Particle Outgassing Tail */
function ParticleTail({ cometPosition, activity = 1 }: { cometPosition: THREE.Vector3; activity?: number }) {
  const isColorBlind = useAppStore(s => s.colorBlindMode)
  const texColor = isColorBlind ? '153,216,248' : '128,203,196'
  const hexColor = isColorBlind ? '#36c5f8' : '#4dd0e1'
  const ref = useRef<THREE.Points>(null)

  const { positions, sizes, lives } = useMemo(() => {
    const count = 1500
    const pos = new Float32Array(count * 3)
    const sz = new Float32Array(count)
    const lf = new Float32Array(count)
    for (let i = 0; i < count; i++) {
      lf[i] = Math.random() // Initialize pseudo-random life offsets
      sz[i] = Math.random() * 2.5 + 0.5
    }
    return { positions: pos, sizes: sz, lives: lf }
  }, [])

  const tex = useMemo(() => createGlowTexture(32, texColor), [texColor])

  const mat = useMemo(() => new THREE.ShaderMaterial({
    vertexShader: `
      attribute float aSize;
      attribute float aLife;
      uniform float uTime;
      uniform vec3 uSunDir;
      uniform float uActivity;
      varying float vLife;
      void main() {
         float life = fract(aLife + uTime * 0.3); // animate 0 to 1 repeatedly
         
         vec3 pos = position;
         float dist = life * 20.0 * uActivity; // Scale length by solar proximity
         
         // Volumetric conical expansion
         float spread = life * 1.5 * uActivity;
         pos.x += sin(aLife * 123.0) * spread;
         pos.y += cos(aLife * 321.0) * spread;
         pos.z += sin(aLife * 213.0) * spread;
         
         // Push anti-sunward
         pos += uSunDir * dist;
         
         vec4 mvPos = modelViewMatrix * vec4(pos, 1.0);
         // Fade scale
         gl_PointSize = aSize * (15.0 / -mvPos.z) * (1.0 - life);
         gl_Position = projectionMatrix * mvPos;
         vLife = life;
      }
    `,
    fragmentShader: `
      varying float vLife;
      uniform sampler2D tDiffuse;
      uniform vec3 uColor;
      void main() {
         vec2 uv = gl_PointCoord - 0.5;
         if (length(uv) > 0.5) discard;
         vec4 tex = texture2D(tDiffuse, gl_PointCoord);
         
         // Disperse alpha as it flies away
         float alpha = (1.0 - vLife) * 0.6;
         vec3 finalColor = mix(uColor, vec3(0.2, 0.4, 0.8), vLife);
         gl_FragColor = vec4(finalColor, alpha * tex.a * 1.5);
      }
    `,
    uniforms: {
      uTime: { value: 0 },
      uSunDir: { value: new THREE.Vector3() },
      uActivity: { value: 0 },
      tDiffuse: { value: tex },
      uColor: { value: new THREE.Color(hexColor) }
    },
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  }), [tex, hexColor])

  useFrame((state) => {
    mat.uniforms.uTime.value = state.clock.elapsedTime
    mat.uniforms.uActivity.value = Math.max(0.1, activity)

    if (cometPosition.lengthSq() > 0.1) {
      mat.uniforms.uSunDir.value.copy(cometPosition).normalize()
    }
  })

  return (
    <points ref={ref} material={mat} frustumCulled={false}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
        <bufferAttribute attach="attributes-aSize" args={[sizes, 1]} />
        <bufferAttribute attach="attributes-aLife" args={[lives, 1]} />
      </bufferGeometry>
    </points>
  )
}

export interface CometProps {
  data?: CometData
}

export function Comet({ data = COMET_3I_ATLAS }: CometProps) {
  const groupRef = useRef<THREE.Group>(null)
  const coreRef = useRef<THREE.Mesh>(null)

  const nucleusMatRef = useRef<THREE.ShaderMaterial>(null)

  const currentDate = useAppStore((s) => s.currentDate)
  const masterShowOrbits = useAppStore((s) => s.showOrbits)
  const masterShowLabels = useAppStore((s) => s.showLabels)

  const showOrbits = masterShowOrbits && useAppStore((s) => s.displaySettings.comets.orbits)
  const showLabels = masterShowLabels && useAppStore((s) => s.displaySettings.comets.labels)

  const selectedObject = useAppStore((s) => s.selectedObject)
  const setSelectedObject = useAppStore((s) => s.setSelectedObject)
  const setFlyToObject = useAppStore((s) => s.setFlyToObject)

  const isSelected = selectedObject === data.name
  const elements = data.orbitalElements
  const isAtlas = data.name === '3I/ATLAS'

  const isColorBlind = useAppStore(s => s.colorBlindMode)
  const glowTexColor = isColorBlind ? '54,197,248' : '77,208,225'
  const outerGlowTexColor = isColorBlind ? '0,162,238' : '0,229,255'
  const nucleusColor = isColorBlind ? '#36c5f8' : '#4dd0e1'
  const nucleusEmission = isColorBlind ? '#66d9f8' : '#7ffff0'
  const orbitColor = isColorBlind ? '#36c5f8' : '#4dd0e1'
  const outerGlowColor = isColorBlind ? '#00bcff' : '#00bcd4'
  const targetReticleColor = isColorBlind ? '#00A2EE' : '#45A29E'

  const glowTex = useMemo(() => createGlowTexture(128, glowTexColor), [glowTexColor])
  const outerGlowTex = useMemo(() => createGlowTexture(128, outerGlowTexColor), [outerGlowTexColor])

  const position = useMemo(() => {
    const jd = dateToJD(currentDate)
    return orbitalPosition(elements, jd)
  }, [currentDate, elements])

  const distAU = position.length() / SCENE_SCALE

  const activity = useMemo(() => {
    const maxActivity = 1.5
    const minActivity = 0.3
    if (!isAtlas) {
      if (distAU < 0.1) return 8.0
      if (distAU < 0.3) return 4.0
      return Math.max(minActivity, Math.min(2.5, 0.5 / (distAU + 0.05)))
    }
    return Math.max(minActivity, Math.min(maxActivity, 2.0 / (distAU + 0.5)))
  }, [distAU, isAtlas])

  const hasDualJets = useMemo(() => {
    if (!isAtlas) return false
    const perihelionDate = new Date('2025-10-29T00:00:00Z')
    return currentDate > perihelionDate
  }, [currentDate, isAtlas])

  const nucleusUniforms = useMemo(() => ({
    uColor: { value: new THREE.Color(nucleusColor) },
    uEmission: { value: new THREE.Color(nucleusEmission) },
    uTime: { value: 0 }
  }), [nucleusColor, nucleusEmission])

  useFrame((state) => {
    const liveJd = msToJD(simClock.ms)
    orbitalPosition(elements, liveJd, _tempPos)
    if (groupRef.current) groupRef.current.position.copy(_tempPos)
    setObjectPosition(data.name, _tempPos)

    if (nucleusMatRef.current) nucleusMatRef.current.uniforms.uTime.value = state.clock.elapsedTime
  }, -2)

  const handleClick = (e: { stopPropagation: () => void }) => {
    e.stopPropagation()
    setSelectedObject(data.name)
    setFlyToObject(data.name)
  }

  return (
    <>
      {showOrbits && (
        <OrbitLine
          elements={elements}
          color={orbitColor}
          opacity={isSelected ? 0.6 : 0.25}
          lineWidth={isSelected ? 2.0 : 1.0}
          segments={isAtlas ? 1200 : 512}
          dashed
          timeSpanDays={isAtlas ? 4000 : 20000}
        />
      )}

      <group ref={groupRef}>
        <mesh ref={coreRef} frustumCulled={false}>
          <icosahedronGeometry args={[0.04, 12]} />
          <shaderMaterial
            ref={nucleusMatRef}
            vertexShader={nucleusVert}
            fragmentShader={nucleusFrag}
            uniforms={nucleusUniforms}
          />
        </mesh>

        <mesh
          onClick={handleClick}
          onPointerOver={(e) => { e.stopPropagation(); document.body.style.cursor = 'pointer' }}
          onPointerOut={() => { document.body.style.cursor = 'default' }}
        >
          <sphereGeometry args={[0.4, 16, 16]} />
          <meshBasicMaterial transparent opacity={0} depthWrite={false} color="#000000" />
        </mesh>

        {isAtlas ? (
          <>
            <ComaClouds
              radius={0.06 + Math.max(0, 0.14 - distAU * 0.015)}
              activity={activity}
            />
            <WobblingJet
              cometPosition={position}
              isPrimary={true}
              activity={activity}
            />
            {hasDualJets && (
              <WobblingJet
                cometPosition={position}
                isPrimary={false}
                activity={activity * 0.5}
              />
            )}
            {hasDualJets && (
              <DustAntiTail cometPosition={position} activity={activity} />
            )}
          </>
        ) : (
          <>
            <ComaClouds
              radius={0.08 * activity}
              activity={activity}
            />
          </>
        )}

        <sprite scale={[0.5, 0.5, 1]}>
          <spriteMaterial
            map={glowTex}
            color={orbitColor}
            transparent
            opacity={Math.min(0.55, 0.9 / (distAU + 0.3)) * activity}
            depthWrite={false}
            blending={THREE.AdditiveBlending}
            toneMapped={false}
          />
        </sprite>

        <sprite scale={[1.2, 1.2, 1]}>
          <spriteMaterial
            map={outerGlowTex}
            color={outerGlowColor}
            transparent
            opacity={Math.min(0.15, 0.25 / (distAU + 0.3)) * activity}
            depthWrite={false}
            blending={THREE.AdditiveBlending}
            toneMapped={false}
          />
        </sprite>

        {/* Existing base shapes + New Dynamic Particle System */}
        <DustTail cometPosition={position} activity={activity} />
        <IonTail cometPosition={position} activity={activity} />
        <ParticleTail cometPosition={position} activity={activity} />

        {isSelected && (
          <TargetReticle radius={0.8} color={targetReticleColor} />
        )}

        {showLabels && (
          <DataLabel
            radius={0.8}
            label={data.designation}
            subLabel={isSelected ? (distAU.toFixed(3) + ' AU ' + (isAtlas ? ('// P=' + (currentDate > new Date('2025-10-29') ? '7.14' : '15.5') + 'h') : '')) : undefined}
            color={orbitColor}
            isSelected={isSelected}
          />
        )}
      </group>
    </>
  )
}
