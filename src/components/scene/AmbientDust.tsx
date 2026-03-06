import { useRef, useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { useAppStore } from '../../store'

export function AmbientDust() {
    const pointsRef = useRef<THREE.Points>(null)

    const quality = useAppStore((s) => s.qualitySettings)
    const { positions, sizes } = useMemo(() => {
        const baseCount = 3000
        const count = Math.floor(baseCount * (quality?.particleBudgetScale ?? 1.0))
        if (count === 0) return { positions: new Float32Array(), sizes: new Float32Array() }

        const pos = new Float32Array(count * 3)
        const sz = new Float32Array(count)

        // Spread dust in a wide expanding disk
        for (let i = 0; i < count; i++) {
            const r = 2 + Math.pow(Math.random(), 2) * 118 // 2 to 120 AU
            const theta = Math.random() * Math.PI * 2
            const phi = (Math.random() - 0.5) * 0.4 // mostly flat

            pos[i * 3] = r * Math.cos(theta)
            pos[i * 3 + 1] = r * Math.sin(phi)
            pos[i * 3 + 2] = r * Math.sin(theta)

            sz[i] = Math.random() > 0.95 ? Math.random() * 2.5 + 0.5 : Math.random() * 0.5 + 0.2
        }

        return { positions: pos, sizes: sz }
    }, [])

    const material = useMemo(() => new THREE.ShaderMaterial({
        vertexShader: `
      attribute float aSize;
      varying float vAlpha;
      void main() {
        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        gl_PointSize = aSize * (15.0 / -mvPos.z);
        gl_Position = projectionMatrix * mvPos;
        
        // distance fade
        float dist = length(position);
        vAlpha = smoothstep(120.0, 60.0, dist) * smoothstep(2.0, 5.0, dist);
      }
    `,
        fragmentShader: `
      varying float vAlpha;
      void main() {
        vec2 uv = gl_PointCoord - 0.5;
        if (length(uv) > 0.5) discard;
        // Soft white/blue dust
        gl_FragColor = vec4(0.4, 0.6, 0.8, vAlpha * 0.15);
      }
    `,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
    }), [])

    useFrame((_, delta) => {
        if (pointsRef.current) {
            const speed = useAppStore.getState().speedMultiplier
            // Handle massive new speeds safely with log10 curve
            const visualSpeed = Math.min(10, 1 + Math.max(0, Math.log10(speed)))

            // Slowly rotate the entire dust cloud
            pointsRef.current.rotation.y += delta * 0.005 * visualSpeed
        }
    })

    return (
        <points ref={pointsRef} material={material} frustumCulled={false}>
            <bufferGeometry>
                <bufferAttribute attach="attributes-position" args={[positions, 3]} />
                <bufferAttribute attach="attributes-aSize" args={[sizes, 1]} />
            </bufferGeometry>
        </points>
    )
}
