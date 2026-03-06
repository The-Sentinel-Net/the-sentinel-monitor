import { useRef, useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { useAppStore } from '../../store'

export function EarthSwarm({ radius }: { radius: number }) {
  const ref = useRef<THREE.Points>(null)
  const quality = useAppStore((s) => s.qualitySettings)

  // Generate a procedural swarm of NEOs (Near Earth Objects)
  const { positions, sizes, speeds, orbits } = useMemo(() => {
    const baseCount = 2500 // Representing thousands of tracked objects
    const count = Math.floor(baseCount * (quality?.particleBudgetScale ?? 1.0))
    if (count === 0) return { positions: new Float32Array(), sizes: new Float32Array(), speeds: new Float32Array(), orbits: new Float32Array() }

    const pos = new Float32Array(count * 3)
    const sz = new Float32Array(count)
    const sp = new Float32Array(count)

    // Store orbital parameters for shader animation
    const orb = new Float32Array(count * 3) // [semi-major axis, inclination, ascending node]

    for (let i = 0; i < count; i++) {
      // Distance from earth (between 1.5x and 6x radius)
      const a = radius * (1.5 + Math.pow(Math.random(), 2) * 4.5)
      const inc = (Math.random() - 0.5) * Math.PI * 0.4 // mostly near ecliptic, some scattered
      const omega = Math.random() * Math.PI * 2

      orb[i * 3] = a
      orb[i * 3 + 1] = inc
      orb[i * 3 + 2] = omega

      // Base position (will be rotated by shader)
      pos[i * 3] = a
      pos[i * 3 + 1] = 0
      pos[i * 3 + 2] = 0

      // Size ranges from tiny dust to larger blips
      sz[i] = Math.random() > 0.95 ? Math.random() * 3.0 + 1.0 : Math.random() * 1.5 + 0.5

      // Speed inversely proportional to distance (Kepler's third law approx)
      sp[i] = (Math.random() * 0.5 + 0.5) / Math.sqrt(a)
    }

    return { positions: pos, sizes: sz, speeds: sp, orbits: orb }
  }, [radius])

  const material = useMemo(() => new THREE.ShaderMaterial({
    vertexShader: `
      attribute float aSize;
      attribute float aSpeed;
      attribute vec3 aOrbit;
      uniform float uTime;
      varying float vHazAlpha;
      
      // Rotation matrices
      mat3 rotY(float a) {
        float s=sin(a), c=cos(a);
        return mat3(c,0,s, 0,1,0, -s,0,c);
      }
      mat3 rotX(float a) {
        float s=sin(a), c=cos(a);
        return mat3(1,0,0, 0,c,-s, 0,s,c);
      }
      mat3 rotZ(float a) {
        float s=sin(a), c=cos(a);
        return mat3(c,-s,0, s,c,0, 0,0,1);
      }

      void main() {
        float a = aOrbit.x;
        float inc = aOrbit.y;
        float omega = aOrbit.z;
        
        // Current angle in orbit
        float theta = uTime * aSpeed * 2.0; // speed up a bit
        
        // Local position
        vec3 pos = vec3(cos(theta)*a, 0.0, sin(theta)*a);
        
        // Apply inclination and ascending node
        pos = rotY(omega) * rotZ(inc) * pos;
        
        vec4 mvPos = modelViewMatrix * vec4(pos, 1.0);
        gl_PointSize = aSize * (15.0 / -mvPos.z);
        gl_Position = projectionMatrix * mvPos;
        
        // Hazard indicator: things closer to Earth glow more red
        float normalizedDist = (a - ${radius * 1.5}) / (${radius * 4.5});
        vHazAlpha = 1.0 - clamp(normalizedDist, 0.0, 1.0);
      }
    `,
    fragmentShader: `
      varying float vHazAlpha;
      uniform vec3 uHazCol;
      void main() {
        vec2 uv = gl_PointCoord - 0.5;
        float dist = length(uv);
        if (dist > 0.5) discard;
        
        // Soft circle
        float alpha = smoothstep(0.5, 0.1, dist);
        
        // Color transition: faint white -> glowing orange/red or gold 
        vec3 safeCol = vec3(0.5, 0.6, 0.7);
        vec3 finalCol = mix(safeCol, uHazCol, pow(vHazAlpha, 2.0));
        
        // Boost HDR for bloom
        finalCol *= (1.0 + vHazAlpha * 1.5);
        
        // Fade out overall to keep it subtle
        alpha *= mix(0.1, 0.8, vHazAlpha);
        
        gl_FragColor = vec4(finalCol, alpha);
      }
    `,
    uniforms: {
      uTime: { value: 0 },
      uHazCol: { value: new THREE.Color('#ff4c00') } // base initialization
    },
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    toneMapped: false
  }), [radius])

  const isColorBlind = useAppStore((s) => s.colorBlindMode)
  const _hazColorStr = isColorBlind ? '#ffc857' : '#ff4c00'

  useFrame((_, delta) => {
    material.uniforms.uTime.value += delta
    material.uniforms.uHazCol.value.set(_hazColorStr)
  })

  return (
    <points ref={ref} material={material} frustumCulled={false}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
        <bufferAttribute attach="attributes-aSize" args={[sizes, 1]} />
        <bufferAttribute attach="attributes-aSpeed" args={[speeds, 1]} />
        <bufferAttribute attach="attributes-aOrbit" args={[orbits, 3]} />
      </bufferGeometry>
    </points>
  )
}
