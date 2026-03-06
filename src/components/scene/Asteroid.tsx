import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { useAppStore, simClock } from '../../store'
import { orbitalPosition } from '../../utils/orbital'
import { setObjectPosition } from '../../utils/objectPositions'
import { msToJD } from '../../utils/constants'
import type { DynamicNeoData } from '../../types'
import { OrbitLine } from './OrbitLine'

const _tempMatrix = new THREE.Matrix4()
const _tempPos = new THREE.Vector3()
const _tempColor = new THREE.Color()

interface AsteroidFieldProps {
    data: DynamicNeoData[]
    category?: 'asteroids' | 'spacecraft'
}

export function AsteroidField({ data, category = 'asteroids' }: AsteroidFieldProps) {
    const meshRef = useRef<THREE.InstancedMesh>(null)
    const masterShowOrbits = useAppStore((s) => s.showOrbits)
    const categoryShowOrbits = useAppStore((s) => s.displaySettings[category].orbits)
    const showOrbits = masterShowOrbits && categoryShowOrbits

    const selectedObject = useAppStore((s) => s.selectedObject)
    const isColorBlind = useAppStore((s) => s.colorBlindMode)

    // Pre-allocate instance matrices and unique data per instance if needed
    // But InstancedMesh manages its own instanceMatrix buffer.

    useFrame(() => {
        if (!meshRef.current) return

        const jd = msToJD(simClock.ms)

        data.forEach((neo, i) => {
            orbitalPosition(neo.orbitalElements, jd, _tempPos)

            // Register position for camera tracking
            setObjectPosition(neo.name, _tempPos)

            // Update instance matrix
            _tempMatrix.setPosition(_tempPos)
            meshRef.current!.setMatrixAt(i, _tempMatrix)

            // Update instance color (highlight selected)
            const isSelected = selectedObject === neo.name
            if (isSelected) {
                _tempColor.set(isColorBlind ? '#FFC857' : '#FF5500')
            } else {
                _tempColor.set('#888888')
            }
            meshRef.current!.setColorAt(i, _tempColor)
        })

        meshRef.current.instanceMatrix.needsUpdate = true
        if (meshRef.current.instanceColor) {
            meshRef.current.instanceColor.needsUpdate = true
        }
    })

    return (
        <group>
            <instancedMesh ref={meshRef} args={[undefined, undefined, data.length]}>
                <sphereGeometry args={[0.02, 12, 12]} />
                <meshStandardMaterial
                    roughness={0.9}
                    metalness={0.1}
                    emissive="#111111"
                    emissiveIntensity={0.2}
                />
            </instancedMesh>

            {/* Individual Orbits (still need separate lines for now as they are geometrically unique) */}
            {showOrbits && data.map((neo) => {
                const isSelected = selectedObject === neo.name
                return (
                    <OrbitLine
                        key={`orbit-${neo.name}`}
                        elements={neo.orbitalElements}
                        color={isSelected ? (isColorBlind ? '#FFC857' : '#ff5500') : '#888888'}
                        opacity={isSelected ? 0.8 : 0.15}
                        lineWidth={isSelected ? 1.5 : 0.5}
                        segments={128}
                    />
                )
            })}
        </group>
    )
}

// Keep a simple single-mesh version for specific use cases if needed, but rarely used now
export function Asteroid({ data }: { data: DynamicNeoData }) {
    const meshRef = useRef<THREE.Mesh>(null)
    const isSelected = useAppStore((s) => s.selectedObject === data.name)
    const isColorBlind = useAppStore((s) => s.colorBlindMode)

    useFrame(() => {
        if (!meshRef.current) return
        const jd = msToJD(simClock.ms)
        orbitalPosition(data.orbitalElements, jd, _tempPos)
        meshRef.current.position.copy(_tempPos)
        setObjectPosition(data.name, _tempPos)
    })

    return (
        <mesh ref={meshRef}>
            <sphereGeometry args={[data.radius || 0.02, 12, 12]} />
            <meshStandardMaterial
                color={isSelected ? (isColorBlind ? "#FFC857" : "#FF5500") : "#888888"}
                emissive={isSelected ? (isColorBlind ? "#FFC857" : "#FF5500") : "#222222"}
                emissiveIntensity={isSelected ? 0.5 : 0.1}
            />
        </mesh>
    )
}
