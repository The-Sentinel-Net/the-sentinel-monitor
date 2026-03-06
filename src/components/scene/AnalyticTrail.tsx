import { useRef, useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import { Line } from '@react-three/drei'
import * as THREE from 'three'
import { orbitalPosition } from '../../utils/orbital'
import { msToJD } from '../../utils/constants'
import { simClock } from '../../store'

const _tempPos = new THREE.Vector3()

export function AnalyticTrail({ elements, color, radius, speedMultiplier }: { elements: any, color: string, radius: number, speedMultiplier: number }) {
    const lineRef = useRef<any>(null)

    const initialPoints = useMemo(() => Array.from({ length: 64 }, () => [0, 0, 0] as [number, number, number]), [])

    const initialColors = useMemo(() => {
        const c = new THREE.Color(color)
        return Array.from({ length: 64 }, (_, i) => {
            const fade = Math.pow(1 - (i / 63), 2.0)
            return [c.r * fade, c.g * fade, c.b * fade] as [number, number, number]
        })
    }, [color])

    const positions = useMemo(() => new Float32Array(64 * 3), [])

    useFrame(() => {
        if (!lineRef.current) return
        const liveJd = msToJD(simClock.ms)

        const periodDays = elements.period ?? 365
        const speedExtension = Math.min(2.0, speedMultiplier / 86400)
        const spanDays = Math.min(periodDays * 0.15 * speedExtension, 120)

        for (let i = 0; i < 64; i++) {
            const t = liveJd - (spanDays * (i / 63))
            orbitalPosition(elements, t, _tempPos)
            positions[i * 3] = _tempPos.x
            positions[i * 3 + 1] = _tempPos.y
            positions[i * 3 + 2] = _tempPos.z
        }

        if (lineRef.current.geometry) {
            lineRef.current.geometry.setPositions(positions)
        }
    })

    const dynamicLineWidth = radius * 4 * Math.max(1, Math.min(3.0, speedMultiplier / 86400))

    return (
        <Line
            ref={lineRef}
            points={initialPoints}
            vertexColors={initialColors}
            lineWidth={dynamicLineWidth}
            transparent
            depthWrite={false}
            blending={THREE.AdditiveBlending}
            frustumCulled={false}
        />
    )
}

