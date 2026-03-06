import { useRef, useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { SUN_RADIUS, msToJD, J2000_JD, SUN_DATA } from '../../utils/constants'
import { useAppStore, simClock } from '../../store'
import { createGlowTexture } from '../../utils/textures'
import { setObjectPosition } from '../../utils/objectPositions'

const _sunOrigin = new THREE.Vector3(0, 0, 0)

/* ── GLSL noise helpers (embedded simplex3D) ─────────────────── */
const NOISE_GLSL = /* glsl */ `
  vec3 mod289(vec3 x) { return x - floor(x * (1.0/289.0)) * 289.0; }
  vec4 mod289(vec4 x) { return x - floor(x * (1.0/289.0)) * 289.0; }
  vec4 permute(vec4 x) { return mod289(((x*34.0)+1.0)*x); }
  vec4 taylorInvSqrt(vec4 r) { return 1.79284291400159 - 0.85373472095314 * r; }

  float snoise(vec3 v) {
    const vec2 C = vec2(1.0/6.0, 1.0/3.0);
    const vec4 D = vec4(0.0, 0.5, 1.0, 2.0);
    vec3 i = floor(v + dot(v, C.yyy));
    vec3 x0 = v - i + dot(i, C.xxx);
    vec3 g = step(x0.yzx, x0.xyz);
    vec3 l = 1.0 - g;
    vec3 i1 = min(g.xyz, l.zxy);
    vec3 i2 = max(g.xyz, l.zxy);
    vec3 x1 = x0 - i1 + C.xxx;
    vec3 x2 = x0 - i2 + C.yyy;
    vec3 x3 = x0 - D.yyy;
    i = mod289(i);
    vec4 p = permute(permute(permute(
      i.z + vec4(0.0, i1.z, i2.z, 1.0))
      + i.y + vec4(0.0, i1.y, i2.y, 1.0))
      + i.x + vec4(0.0, i1.x, i2.x, 1.0));
    float n_ = 0.142857142857;
    vec3 ns = n_ * D.wyz - D.xzx;
    vec4 j = p - 49.0 * floor(p * ns.z * ns.z);
    vec4 x_ = floor(j * ns.z);
    vec4 y_ = floor(j - 7.0 * x_);
    vec4 x  = x_ * ns.x + ns.yyyy;
    vec4 y  = y_ * ns.x + ns.yyyy;
    vec4 h  = 1.0 - abs(x) - abs(y);
    vec4 b0 = vec4(x.xy, y.xy);
    vec4 b1 = vec4(x.zw, y.zw);
    vec4 s0 = floor(b0)*2.0 + 1.0;
    vec4 s1 = floor(b1)*2.0 + 1.0;
    vec4 sh = -step(h, vec4(0.0));
    vec4 a0 = b0.xzyw + s0.xzyw*sh.xxyy;
    vec4 a1 = b1.xzyw + s1.xzyw*sh.zzww;
    vec3 p0 = vec3(a0.xy, h.x);
    vec3 p1 = vec3(a0.zw, h.y);
    vec3 p2 = vec3(a1.xy, h.z);
    vec3 p3 = vec3(a1.zw, h.w);
    vec4 norm = taylorInvSqrt(vec4(dot(p0,p0), dot(p1,p1), dot(p2,p2), dot(p3,p3)));
    p0 *= norm.x; p1 *= norm.y; p2 *= norm.z; p3 *= norm.w;
    vec4 m = max(0.6 - vec4(dot(x0,x0), dot(x1,x1), dot(x2,x2), dot(x3,x3)), 0.0);
    m = m * m;
    return 42.0 * dot(m*m, vec4(dot(p0,x0), dot(p1,x1), dot(p2,x2), dot(p3,x3)));
  }

  float fbm(vec3 p) {
    float f = 0.0;
    f += 0.5000 * snoise(p); p *= 2.01;
    f += 0.2500 * snoise(p); p *= 2.02;
    f += 0.1250 * snoise(p); p *= 2.03;
    f += 0.0625 * snoise(p);
    return f / 0.9375;
  }
`

/* ── Sun surface shader (animated convection cells) ──────────── */
const SURFACE_VERT = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vNormal;
  varying vec3 vPosition;
  void main() {
    vUv = uv;
    vNormal = normalize(normalMatrix * normal);
    vPosition = position;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`

const SURFACE_FRAG = /* glsl */ `
  ${NOISE_GLSL}
  uniform float uTime;
  varying vec2 vUv;
  varying vec3 vNormal;
  varying vec3 vPosition;

  // Optimized FBM (3 octaves instead of 4) for surface
  float fbm_surface(vec3 p) {
    float f = 0.0;
    f += 0.5000 * snoise(p); p *= 2.01;
    f += 0.2500 * snoise(p); p *= 2.02;
    f += 0.1250 * snoise(p);
    return f / 0.8750;
  }

  void main() {
    vec3 p = vPosition * 3.0 + vec3(uTime * 0.08);
    float n = fbm_surface(p);
    float n2 = fbm_surface(p * 2.0 + vec3(uTime * 0.05));

    // Hot/cool regions: orange core + yellow hot spots + dark convection lanes
    vec3 hotColor = vec3(1.0, 0.85, 0.5);
    vec3 warmColor = vec3(1.0, 0.6, 0.2);
    vec3 coolColor = vec3(0.85, 0.35, 0.08);

    float mix1 = smoothstep(-0.3, 0.6, n);
    float mix2 = smoothstep(0.0, 0.8, n2);
    vec3 col = mix(coolColor, warmColor, mix1);
    col = mix(col, hotColor, mix2 * 0.5);

    // Limb brightening (brighter at edges for bloom pickup)
    float rim = 1.0 - abs(dot(vNormal, vec3(0.0, 0.0, 1.0)));
    col += vec3(0.3, 0.15, 0.0) * pow(rim, 2.0);

    // HDR output for bloom
    col *= 1.5;
    gl_FragColor = vec4(col, 1.0);
  }
`

/* ── Corona shader (noise-based streamers) ───────────────────── */
const CORONA_VERT = /* glsl */ `
  varying vec3 vNormal;
  varying vec3 vPosition;
  void main() {
    vNormal = normalize(normalMatrix * normal);
    vPosition = position;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`

const CORONA_FRAG = /* glsl */ `
  ${NOISE_GLSL}
  uniform float uTime;
  uniform vec3 uColor1;
  uniform vec3 uColor2;
  varying vec3 vNormal;
  varying vec3 vPosition;

  // Optimized FBM (2 octaves instead of 4) for corona
  float fbm_corona(vec3 p) {
    float f = 0.0;
    f += 0.5000 * snoise(p); p *= 2.01;
    f += 0.2500 * snoise(p);
    return f / 0.7500;
  }

  void main() {
    float rim = 1.0 - abs(dot(vNormal, vec3(0.0, 0.0, 1.0)));
    float intensity = pow(rim, 3.0);

    // Noise-driven corona streamers
    vec3 noisePos = vPosition * 4.0 + vec3(0.0, uTime * 0.15, uTime * 0.08);
    float n = fbm_corona(noisePos);
    float streamer = smoothstep(0.0, 0.8, n) * intensity;

    // Slow pulsation
    float pulse = sin(uTime * 0.8) * 0.08 + 0.92;

    vec3 col = mix(uColor1, uColor2, intensity * 0.7 + n * 0.3) * pulse;
    col *= 2.0; // HDR for bloom

    float alpha = (intensity * 0.6 + streamer * 0.4) * pulse;
    gl_FragColor = vec4(col, alpha);
  }
`


const CME_VERT = /* glsl */ `
  attribute float aSize;
  attribute float aLife;
  attribute vec3 aDir;
  
  varying vec2 vUv;
  varying float vLife;
  uniform float uTime;
  uniform float uIntensity;

  void main() {
    vUv = uv;
    vLife = aLife;
    
    // Expand outward based on time and intensity
    float t = uTime * 0.5 + aLife;
    float spread = mod(t, 1.0);
    vLife = 1.0 - spread;
    
    vec3 pos = position + aDir * spread * uIntensity * 10.0;
    
    vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
    // Size attenuates over distance
    gl_PointSize = aSize * (500.0 / -mvPosition.z) * vLife * min(1.0, uIntensity * 0.1);
    gl_Position = projectionMatrix * mvPosition;
  }
`

const CME_FRAG = /* glsl */ `
  varying vec2 vUv;
  varying float vLife;
  
  void main() {
    // Soft circular particle
    vec2 circCoord = 2.0 * gl_PointCoord - 1.0;
    float dist = dot(circCoord, circCoord);
    if (dist > 1.0) discard;
    
    float alpha = (1.0 - dist) * vLife;
    
    vec3 color = vec3(1.0, 0.4, 0.1); // Fiery orange/red
    
    gl_FragColor = vec4(color, alpha * 0.8);
  }
`

function CMEParticles() {
  const ref = useRef<THREE.Points>(null)
  const cmeData = useAppStore(s => s.cmeData)
  const quality = useAppStore(s => s.qualitySettings)

  const { positions, sizes, lives, dirs } = useMemo(() => {
    const baseCount = 300
    const count = Math.floor(baseCount * (quality?.particleBudgetScale ?? 1.0))
    if (count === 0) return { positions: new Float32Array(), sizes: new Float32Array(), lives: new Float32Array(), dirs: new Float32Array() }

    const pos = new Float32Array(count * 3)
    const sz = new Float32Array(count)
    const lf = new Float32Array(count)
    const dir = new Float32Array(count * 3)

    for (let i = 0; i < count; i++) {
      // Base positions around equator roughly
      pos[i * 3] = 0; pos[i * 3 + 1] = 0; pos[i * 3 + 2] = 0;

      // Random direction outward, biased toward ecliptic
      const theta = Math.random() * Math.PI * 2
      const phi = (Math.random() - 0.5) * Math.PI * 0.5 // Mostly near equator

      dir[i * 3] = Math.cos(phi) * Math.cos(theta)
      dir[i * 3 + 1] = Math.sin(phi)
      dir[i * 3 + 2] = Math.cos(phi) * Math.sin(theta)

      sz[i] = Math.random() * 2.0 + 1.0
      lf[i] = Math.random()
    }
    return { positions: pos, sizes: sz, lives: lf, dirs: dir }
  }, [])

  const material = useMemo(() => new THREE.ShaderMaterial({
    vertexShader: NOISE_GLSL + CME_VERT,
    fragmentShader: CME_FRAG,
    uniforms: {
      uTime: { value: 0 },
      uIntensity: { value: 0 }
    },
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    toneMapped: false
  }), [])

  useFrame((_, delta) => {
    material.uniforms.uTime.value += delta

    // Check for CME eruptions based on sim time
    const currentMs = simClock.ms

    let totalIntensity = 0;

    // Evaluate intensity purely based on distance from event Date
    // Checking an array of ~30 items per frame is negligible for performance
    const cmeList = Array.isArray(cmeData) ? cmeData : [];
    for (const event of cmeList) {
      if (!event.startTime) continue
      const eventDate = new Date(event.startTime).getTime()

      const diffHours = (currentMs - eventDate) / (1000 * 60 * 60)

      // Fast rise (4 hours before), slow decay (36 hours after)
      // Widen the visual window so they are very visible even at 1W/s
      if (diffHours >= -4 && diffHours <= 36) {
        if (diffHours < 0) {
          // Build up
          totalIntensity += 15.0 * (1.0 - Math.abs(diffHours) / 4.0)
        } else {
          // Decay
          totalIntensity += 15.0 * Math.pow(1.0 - (diffHours / 36.0), 3.0)
        }
      }
    }

    // Smooth trailing intensity for visual fluidity (prevents popping on frame skips)
    material.uniforms.uIntensity.value += (totalIntensity - material.uniforms.uIntensity.value) * 0.15
  })

  return (
    <points ref={ref} material={material} frustumCulled={false}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
        <bufferAttribute attach="attributes-aSize" args={[sizes, 1]} />
        <bufferAttribute attach="attributes-aLife" args={[lives, 1]} />
        <bufferAttribute attach="attributes-aDir" args={[dirs, 3]} />
      </bufferGeometry>
    </points>
  )
}

export function Sun() {
  const meshRef = useRef<THREE.Mesh>(null)
  const coronaRef = useRef<THREE.Mesh>(null)
  const outerCoronaRef = useRef<THREE.Mesh>(null)
  const setSelectedObject = useAppStore((s) => s.setSelectedObject)
  const quality = useAppStore((s) => s.qualitySettings)

  const segments = quality?.sphereSegments ?? 32
  const glowTex = useMemo(() => createGlowTexture(256, '255,220,140'), [])

  // Animated sun surface material
  const surfaceMaterial = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: SURFACE_VERT,
        fragmentShader: SURFACE_FRAG,
        uniforms: { uTime: { value: 0 } },
        toneMapped: false,
      }),
    []
  )

  // Inner corona with noise-based streamers
  const coronaMaterial = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: CORONA_VERT,
        fragmentShader: CORONA_FRAG,
        uniforms: {
          uTime: { value: 0 },
          uColor1: { value: new THREE.Color('#ffcc80') },
          uColor2: { value: new THREE.Color('#e65100') },
        },
        transparent: true,
        side: THREE.FrontSide,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        toneMapped: false,
      }),
    []
  )

  // Outer corona — wider, softer, more orange
  const outerCoronaMaterial = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: CORONA_VERT,
        fragmentShader: CORONA_FRAG,
        uniforms: {
          uTime: { value: 0 },
          uColor1: { value: new THREE.Color('#ff8a65') },
          uColor2: { value: new THREE.Color('#bf360c') },
        },
        transparent: true,
        side: THREE.FrontSide,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        toneMapped: false,
      }),
    []
  )

  useFrame((_, delta) => {
    const liveJd = msToJD(simClock.ms)
    const rotationAngle = ((liveJd - J2000_JD) / SUN_DATA.rotationPeriodDays!) * 2 * Math.PI;

    if (meshRef.current) meshRef.current.rotation.y = rotationAngle
    surfaceMaterial.uniforms.uTime.value += delta
    coronaMaterial.uniforms.uTime.value += delta
    outerCoronaMaterial.uniforms.uTime.value += delta
    setObjectPosition('Sun', _sunOrigin)

    if (coronaRef.current) {
      const s = 1.0 + Math.sin(Date.now() * 0.0008) * 0.012
      coronaRef.current.scale.setScalar(s)
    }
    if (outerCoronaRef.current) {
      const s = 1.0 + Math.sin(Date.now() * 0.0005) * 0.008
      outerCoronaRef.current.scale.setScalar(s)
    }
  }, -1)

  return (
    <group>
      <pointLight position={[0, 0, 0]} intensity={2} distance={500} color="#ffe0b2" />
      <ambientLight intensity={0.05} color="#b0bec5" />

      {/* Core surface — animated convection cells */}
      <mesh ref={meshRef} material={surfaceMaterial}>
        <sphereGeometry args={[SUN_RADIUS, segments * 2, segments * 2]} />
      </mesh>

      {/* Hitbox */}
      <mesh
        onClick={(e) => { e.stopPropagation(); setSelectedObject('Sun') }}
        onPointerOver={(e) => { e.stopPropagation(); document.body.style.cursor = 'pointer' }}
        onPointerOut={() => { document.body.style.cursor = 'default' }}
      >
        <sphereGeometry args={[SUN_RADIUS * 4, 16, 16]} />
        <meshBasicMaterial visible={false} />
      </mesh>

      {/* Inner corona — noise-driven streamers */}
      <mesh ref={coronaRef} material={coronaMaterial}>
        <sphereGeometry args={[SUN_RADIUS * 1.35, segments, segments]} />
      </mesh>

      <mesh ref={outerCoronaRef} material={outerCoronaMaterial}>
        <sphereGeometry args={[SUN_RADIUS * 2.2, Math.floor(segments * 0.75), Math.floor(segments * 0.75)]} />
      </mesh>

      <CMEParticles />

      {/* Inner radial glow — bloom feeder */}
      <sprite scale={[SUN_RADIUS * 5, SUN_RADIUS * 5, 1]}>
        <spriteMaterial
          map={glowTex}
          color="#ffab40"
          transparent
          opacity={0.3}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
          toneMapped={false}
        />
      </sprite>

      {/* Outer soft glow — extends bloom halo */}
      <sprite scale={[SUN_RADIUS * 12, SUN_RADIUS * 12, 1]}>
        <spriteMaterial
          map={glowTex}
          color="#ff6d00"
          transparent
          opacity={0.06}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
          toneMapped={false}
        />
      </sprite>
    </group>
  )
}
