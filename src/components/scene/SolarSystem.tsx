import React, { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { PLANETS, SCENE_SCALE, COMET_3I_ATLAS, COMET_C2026_A1 } from '../../utils/constants'
import { DWARF_PLANETS, ASTEROIDS, SPACECRAFT, HISTORICAL_COMETS } from '../../utils/extendedBodies'
import { mergeSBDBToCometData } from '../../utils/dataMerge'
import type { NasaSBDBResponse } from '../../types'
import { useAppStore } from '../../store'
import { useSimulation } from '../../hooks/useSimulation'
import { Sun } from './Sun'
import { Planet } from './Planet'
import { Comet } from './Comet'
import { Starfield } from './Starfield'
import { AsteroidField } from './Asteroid'
import { InterstellarOrbits } from './InterstellarOrbits'
import { AmbientDust } from './AmbientDust'
import { getObjectPosition, getAllPositions } from '../../utils/objectPositions'


const GRID_VERT = /* glsl */ `
  varying vec3 vWorldPosition;
  void main() {
    vWorldPosition = (modelMatrix * vec4(position, 1.0)).xyz;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`

const GRID_FRAG = /* glsl */ `
  #define MAX_TARGETS 150
  
  varying vec3 vWorldPosition;
  uniform float uTime;
  uniform float uScale;
  uniform vec3 uTargets[MAX_TARGETS];
  uniform int uTargetCount;

  // Pseudo-random noise
  float hash(vec2 p) {
      p  = fract(p * vec2(5.3983, 5.4427));
      p += dot(p.yx, p.xy + vec2(21.5351, 14.3137));
      return fract(p.x * p.y * 95.4337);
  }

  void main() {
    float distSq = vWorldPosition.x * vWorldPosition.x + vWorldPosition.z * vWorldPosition.z;
    float distAU = sqrt(distSq) / uScale;

    // Fades for the entire grid
    float coreFade = smoothstep(0.1, 0.8, distAU);
    float macroFade = smoothstep(120.0, 50.0, distAU);
    float baseAlpha = coreFade * macroFade;

    float angle = atan(vWorldPosition.z, vWorldPosition.x);
    float angleNorm = (angle / (2.0 * 3.14159265)) + 0.5;

    // === NEXT-GEN GRID STRUCTURE ===
    // 1. Concentric Distance Rings (fine and thick)
    float ringFreq = 5.0; // Major rings every 5 AU
    float majorRaw = abs(fract(distAU / ringFreq + 0.5) - 0.5) / (fwidth(distAU) / ringFreq);
    float majorRings = (1.0 - clamp(majorRaw, 0.0, 1.0)) * 0.8;

    float minorRaw = abs(fract(distAU + 0.5) - 0.5) / fwidth(distAU);
    float minorRings = (1.0 - clamp(minorRaw, 0.0, 1.0)) * smoothstep(40.0, 10.0, distAU) * 0.25;

    // 2. Technical Radial Lines (more lines, varied opacity)
    float radLines = 0.0;
    float radFreq1 = 24.0; // Every 15 degrees
    float radRaw1 = abs(fract(angleNorm * radFreq1 + 0.5) - 0.5) / (fwidth(angleNorm) * radFreq1);
    radLines += (1.0 - clamp(radRaw1, 0.0, 1.0)) * 0.15;
    
    float radFreq2 = 72.0; // Every 5 degrees
    float radRaw2 = abs(fract(angleNorm * radFreq2 + 0.5) - 0.5) / (fwidth(angleNorm) * radFreq2);
    radLines += (1.0 - clamp(radRaw2, 0.0, 1.0)) * 0.05 * smoothstep(10.0, 30.0, distAU); // Only visible further out

    // 3. Rotating Data Tracks (adds movement to the grid)
    float track1 = sin(distAU * 3.0 - uTime * 0.5) * 0.5 + 0.5;
    float track2 = cos(distAU * 8.0 + uTime * 0.2) * 0.5 + 0.5;
    float dataRings = (smoothstep(0.95, 1.0, track1) + smoothstep(0.98, 1.0, track2)) * 0.15;

    float structure = max(max(majorRings, minorRings), radLines) + dataRings;

    // === RADAR SWEEP (Curved/Advanced) ===
    float sweepSpeed = 0.15;
    float sweepPos = fract(uTime * sweepSpeed);
    
    // Add a slight curve to the sweep line based on distance
    // Using sweepPos - angleNorm ensures the "tail" stretches into the positive direction (behind the sweep)
    // Subtracting distAU delays the sweep at larger distances, making it curve backwards into the tail
    float curvedSweepDist = fract(sweepPos - angleNorm - distAU * 0.005);

    // Hard lead edge, trailing gradient
    float leadEdge = smoothstep(0.002, 0.0, curvedSweepDist) * 2.5;
    float tail     = smoothstep(0.3, 0.0, curvedSweepDist) * 0.4;
    // Glitchy scanner artifacts on the sweep line
    float glitch = step(0.98, hash(vec2(distAU, uTime))) * tail * 2.0;
    float scanner  = leadEdge + tail + glitch;

    // === RADAR PINGS ===
    float pingCore  = 0.0;
    float pingRing  = 0.0;
    float pingGlow  = 0.0;
    float pingCross = 0.0;

    for (int i = 0; i < MAX_TARGETS; i++) {
      if (i >= uTargetCount) break;

      float tDistCenter = length(uTargets[i].xz) / uScale;
      if (tDistCenter < 0.2) continue; // skip Sun

      float d = distance(vWorldPosition.xz, uTargets[i].xz) / uScale;
      if (d > 0.8) continue; // slightly larger interaction radius

      float tAngle = atan(uTargets[i].z, uTargets[i].x);
      float tAngleNorm = (tAngle / (2.0 * 3.14159265)) + 0.5;
      // Use the same curve for the ping calculation so it aligns perfectly with the curved sweep
      // Also apply the negative distance modifier here
      float tSweepDist = fract(sweepPos - tAngleNorm - tDistCenter * 0.005);
      
      // Early ignore if not recently illuminated
      if (tSweepDist > 0.4) continue; 

      float strobe = smoothstep(0.005, 0.0, tSweepDist) * 6.0;
      float echo   = smoothstep(0.4, 0.0, tSweepDist) * 1.5;
      float illume = strobe + echo;

      // 1. Crosshair/Diamond Ping Style
      float dx = abs(vWorldPosition.x - uTargets[i].x) / uScale;
      float dz = abs(vWorldPosition.z - uTargets[i].z) / uScale;
      float crosshair = (smoothstep(0.02, 0.0, dx) * smoothstep(0.2, 0.0, dz)) + 
                        (smoothstep(0.02, 0.0, dz) * smoothstep(0.2, 0.0, dx));
      pingCross = max(pingCross, crosshair * illume * smoothstep(0.4, 0.0, d));

      // Crisp dot always present but only visible when illuminated
      float dot = smoothstep(0.04, 0.0, d);
      pingCore = max(pingCore, dot * max(illume, 0.2));

      // 2. Advanced Expanding Sonar Rings (Multiple ripples)
      if (tSweepDist < 0.35) {
        float ringBaseR = tSweepDist * 0.8; 
        float ringW = 0.008; // thinner, sharper rings
        
        // Two ripples
        float r1 = abs(d - ringBaseR);
        float ring1 = (1.0 - smoothstep(0.0, ringW, r1)) * smoothstep(0.35, 0.0, tSweepDist) * 2.5;
        
        float r2 = abs(d - (ringBaseR * 0.6)); // Inner trailing ripple
        float ring2 = (1.0 - smoothstep(0.0, ringW, r2)) * smoothstep(0.35, 0.0, tSweepDist) * 1.0;

        pingRing = max(pingRing, ring1 + ring2);
      }

      // Soft glow
      float glow = smoothstep(0.5, 0.0, d) * smoothstep(0.1, 0.0, tSweepDist) * 0.8;
      pingGlow = max(pingGlow, glow);
    }

    float totalPing = clamp(pingCore + pingRing + pingGlow + pingCross, 0.0, 1.0);

    // === NEXT GEN COLOR PALETTE ===
    vec3 colBase  = vec3(0.015, 0.02, 0.035);   // Darker void
    vec3 colGrid  = vec3(0.1, 0.35, 0.6);       // Deep tech blue
    vec3 colSweep = vec3(0.0, 1.0, 0.85);       // Bright neon cyan
    vec3 colPing  = vec3(1.0, 0.15, 0.4);       // Neon magenta/pink pings for high contrast
    vec3 colCross = vec3(1.0, 0.8, 0.2);        // Amber crosshairs

    // Grid coloring
    vec3 color = mix(colBase, colGrid, clamp(structure * 1.5, 0.0, 1.0));
    
    // Scanner sweep highlights
    color = mix(color, colSweep, clamp(scanner * structure * 1.5, 0.0, 1.0));
    color += colSweep * leadEdge * 0.5; // Lead edge glow
    
    // Mix in the pings
    color = mix(color, colPing, totalPing);
    color += colPing * pingCore; // Hot core
    color += colSweep * pingRing * 0.8; // Cyan ripples
    color += colCross * pingCross * 0.9; // Amber crosshairs
    
    // Vignette on the grid to darken edges
    float vignette = 1.0 - smoothstep(40.0, 100.0, distAU);
    color *= vignette;

    float alpha = max(structure * 0.6 + scanner * 0.7, totalPing) * baseAlpha;
    alpha = min(alpha, 0.98);

    if (alpha < 0.005) discard;

    gl_FragColor = vec4(color, alpha);
  }
`

const _tempDir = new THREE.Vector3()

function CinematicShadowLight() {
  const lightRef = useRef<THREE.DirectionalLight>(null)

  useFrame(() => {
    if (!lightRef.current) return
    const targetName = useAppStore.getState().flyToObject || 'Saturn'
    const pos = getObjectPosition(targetName)

    // We only need to project shadows if we have a valid target away from the Sun
    if (pos && pos.length() > 0.5) {
      _tempDir.copy(pos).normalize()
      // Lock the light to 15 units Sun-ward of the target, pointing strictly outward
      lightRef.current.position.copy(pos).sub(_tempDir.multiplyScalar(15))
      lightRef.current.target.position.copy(pos)
      lightRef.current.target.updateMatrixWorld()
    }
  })

  // Extremely tight shadow frustum bounds for ultra-high-resolution planetary shadowing
  return (
    <directionalLight
      ref={lightRef}
      castShadow
      intensity={2.8}
      color="#ffffff"
      shadow-mapSize={[2048, 2048]}
      shadow-bias={-0.0005}
    >
      <orthographicCamera attach="shadow-camera" args={[-4, 4, 4, -4, 0.1, 30]} />
    </directionalLight>
  )
}

function EclipticGrid() {
  const showGrid = useAppStore((s) => s.showGrid)

  const material = React.useMemo(
    () => {
      const maxTargets = 150
      const initTargets = new Array(maxTargets).fill(null).map(() => new THREE.Vector3())

      return new THREE.ShaderMaterial({
        vertexShader: GRID_VERT,
        fragmentShader: GRID_FRAG,
        uniforms: {
          uTime: { value: 0 },
          uScale: { value: SCENE_SCALE },
          uTargets: { value: initTargets },
          uTargetCount: { value: 0 }
        },
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      })
    },
    []
  )

  const quality = useAppStore((s) => s.qualitySettings)

  useFrame((_, delta) => {
    material.uniforms.uTime.value += delta

    // Inject live tracking data directly into the shader
    const posList = getAllPositions()
    const maxTargets = quality?.radarMaxTargets ?? 50
    const count = Math.min(posList.length, maxTargets)

    for (let i = 0; i < count; i++) {
      material.uniforms.uTargets.value[i].copy(posList[i])
    }
    material.uniforms.uTargetCount.value = count
  })

  return (
    <group visible={showGrid}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.05, 0]} material={material}>
        <planeGeometry args={[SCENE_SCALE * 240, SCENE_SCALE * 240]} />
      </mesh>
    </group>
  )
}

export function SolarSystem() {
  const groupRef = useRef<THREE.Group>(null)
  const showNewComet = useAppStore((s) => s.showNewComet)
  const dynamicNeos = useAppStore((s) => s.dynamicNeos)
  const nasaData = useAppStore((s) => s.nasaData)

  const activeCometData = React.useMemo(() => {
    return mergeSBDBToCometData(COMET_3I_ATLAS, nasaData as NasaSBDBResponse | null)
  }, [nasaData])

  const allAsteroids = React.useMemo(() => {
    return [...ASTEROIDS, ...dynamicNeos]
  }, [dynamicNeos])

  useSimulation()

  return (
    <group ref={groupRef}>
      <Starfield />
      <AmbientDust />
      <EclipticGrid />
      <Sun />
      <CinematicShadowLight />
      {PLANETS.map((planet) => (
        <Planet key={planet.name} data={planet} />
      ))}
      {DWARF_PLANETS.map((planet) => (
        <Planet key={planet.name} data={planet} />
      ))}

      <AsteroidField data={allAsteroids} category="asteroids" />
      <AsteroidField data={SPACECRAFT} category="spacecraft" />

      <Comet data={activeCometData} />
      {showNewComet && <Comet data={COMET_C2026_A1} />}
      {HISTORICAL_COMETS.map((comet) => (
        <Comet key={comet.name} data={comet} />
      ))}
      <InterstellarOrbits />
    </group>
  )
}
