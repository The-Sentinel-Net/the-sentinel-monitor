import { useRef, useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { Html, Line } from '@react-three/drei'
import { useAppStore } from '../../store'

export function TargetReticle({ radius, color }: { radius: number, color?: string }) {
    const isColorBlind = useAppStore(s => s.colorBlindMode)
    const effectiveColor = color || (isColorBlind ? '#00A2EE' : '#45A29E')
    const groupRef = useRef<THREE.Group>(null)

    useFrame((_, delta) => {
        if (groupRef.current) {
            groupRef.current.rotation.y -= delta * 0.4
            groupRef.current.rotation.x += delta * 0.15
        }
    })

    return (
        <group ref={groupRef}>
            {/* Outer spinning wireframe box */}
            <mesh>
                <octahedronGeometry args={[radius * 2.4, 0]} />
                <meshBasicMaterial
                    color={effectiveColor}
                    wireframe
                    transparent
                    opacity={0.15}
                    depthWrite={false}
                    blending={THREE.AdditiveBlending}
                />
            </mesh>
            {/* Inner scanning ring */}
            <mesh rotation={[Math.PI / 2, 0, 0]}>
                <ringGeometry args={[radius * 1.6, radius * 1.7, 48]} />
                <meshBasicMaterial
                    color={effectiveColor}
                    transparent
                    opacity={0.4}
                    side={THREE.DoubleSide}
                    depthWrite={false}
                    blending={THREE.AdditiveBlending}
                />
            </mesh>
        </group>
    )
}

interface DataLabelProps {
    label: string
    subLabel?: string
    radius: number
    color?: string
    isSelected?: boolean
}

// Global registry for screen-space occlusion
const labelRegistry: Record<string, { x: number, y: number, priority: number, visible: boolean }> = {}

function getPriority(label: string, isSelected: boolean) {
    if (isSelected) return 100
    if (label === 'Sun') return 90
    if (label === 'Earth') return 80
    if (label === 'Jupiter' || label === 'Saturn') return 70
    if (label === '3I/ATLAS' || label === 'C/2026 A1') return 60
    return 10
}

export function DataLabel({ label, subLabel, radius, color, isSelected = false }: DataLabelProps) {
    const isColorBlind = useAppStore(s => s.colorBlindMode)
    const effectiveColor = color || (isColorBlind ? '#00A2EE' : '#45A29E')
    const lightColor = isColorBlind ? '#54c5f8' : '#4dd0e1'
    const lightColorHex = isColorBlind ? '54,197,248' : '77,208,225'
    const lineEnd = radius * 3.5
    const htmlRef = useRef<HTMLDivElement>(null)
    const anchorRef = useRef<THREE.Group>(null)
    const vec = useMemo(() => new THREE.Vector3(), [])
    const vec2 = useMemo(() => new THREE.Vector3(), [])
    const priority = getPriority(label, isSelected)

    useFrame(({ camera, size }) => {
        if (!anchorRef.current || !htmlRef.current) return

        // Project 3D position to 2D screen space
        anchorRef.current.getWorldPosition(vec)
        vec.project(camera)

        // Check if behind camera
        if (vec.z > 1.0) {
            htmlRef.current.style.opacity = '0'
            labelRegistry[label] = { x: 0, y: 0, priority, visible: false }
            return
        }

        const sx = (vec.x * 0.5 + 0.5) * size.width
        const sy = (vec.y * -0.5 + 0.5) * size.height

        labelRegistry[label] = { x: sx, y: sy, priority, visible: true }

        // Distance fade
        const dist = camera.position.distanceTo(anchorRef.current.getWorldPosition(vec2))
        const maxDist = isSelected ? 1000 : (priority >= 70 ? 400 : 150)

        let occluded = dist > maxDist

        // Screen-space occlusion check
        if (!isSelected && !occluded) {
            for (const [key, box] of Object.entries(labelRegistry)) {
                if (key !== label && box.visible) {
                    if (box.priority > priority || (box.priority === priority && key > label)) {
                        const dx = Math.abs(sx - box.x)
                        const dy = Math.abs(sy - box.y)
                        if (dx < 110 && dy < 40) {
                            occluded = true
                            break
                        }
                    }
                }
            }
        }

        const targetOpacity = occluded ? 0 : (isSelected ? 1 : 0.75)
        const current = parseFloat(htmlRef.current.style.opacity || '0')
        const next = THREE.MathUtils.lerp(current, targetOpacity, 0.12)

        if (Math.abs(next - current) > 0.005) {
            htmlRef.current.style.opacity = next.toString()
        }

        htmlRef.current.style.pointerEvents = next > 0.1 ? 'auto' : 'none'
    })

    return (
        <group>
            {/* Leader line: surface → label */}
            <Line
                points={[
                    [0, radius * 1.15, 0],
                    [0, lineEnd * 0.75, 0],
                    [radius * 1.4, lineEnd, 0]
                ]}
                color={isSelected ? effectiveColor : lightColor}
                lineWidth={isSelected ? 2 : 0.8}
                transparent
                depthWrite={false}
                opacity={isSelected ? 0.9 : 0.55}
            />

            {/* Anchor dot */}
            <mesh position={[0, radius * 1.15, 0]} ref={anchorRef}>
                <sphereGeometry args={[radius * 0.12, 8, 8]} />
                <meshBasicMaterial
                    color={isSelected ? effectiveColor : lightColor}
                    transparent
                    opacity={isSelected ? 1.0 : 0.5}
                    depthWrite={false}
                />
            </mesh>

            <Html position={[radius * 1.4, lineEnd, 0]} center zIndexRange={[20, 0]}>
                <div
                    ref={htmlRef}
                    className="flex flex-col items-start gap-[3px]"
                    style={{ opacity: isSelected ? 1 : 0.75, transition: 'opacity 0.3s ease' }}
                >
                    {/* Main label pill */}
                    <div
                        className="flex items-center gap-[5px] px-[8px] py-[4px] select-none"
                        style={{
                            background: isSelected
                                ? 'rgba(4, 9, 15, 0.92)'
                                : 'rgba(4, 9, 15, 0.78)',
                            border: isSelected
                                ? `1px solid ${effectiveColor}66`
                                : `1px solid rgba(${lightColorHex},0.22)`,
                            backdropFilter: 'blur(8px)',
                            boxShadow: isSelected
                                ? `0 0 18px ${effectiveColor}33, inset 0 0 12px rgba(0,0,0,0.4)`
                                : '0 2px 8px rgba(0,0,0,0.5)',
                        }}
                    >
                        {/* Status indicator */}
                        <div
                            style={{
                                width: 5,
                                height: 5,
                                flexShrink: 0,
                                background: isSelected ? effectiveColor : lightColor,
                                borderRadius: 0,
                                boxShadow: isSelected ? `0 0 6px ${effectiveColor}` : `0 0 4px ${lightColor}88`,
                                animation: isSelected ? 'pulse 2s ease-in-out infinite' : 'none',
                            }}
                        />
                        <span
                            style={{
                                fontFamily: '"JetBrains Mono", "Fira Code", "Courier New", monospace',
                                fontSize: isSelected ? 13 : 11,
                                fontWeight: isSelected ? 600 : 500,
                                letterSpacing: '0.12em',
                                textTransform: 'uppercase',
                                whiteSpace: 'nowrap',
                                lineHeight: 1,
                                color: isSelected
                                    ? 'rgba(220, 225, 230, 0.97)'
                                    : `rgba(${lightColorHex}, 0.88)`,
                                textShadow: isSelected
                                    ? `0 0 12px ${effectiveColor}88, 0 1px 3px rgba(0,0,0,0.8)`
                                    : `0 0 8px rgba(${lightColorHex},0.4), 0 1px 3px rgba(0,0,0,0.7)`,
                            }}
                        >
                            {label}
                        </span>
                    </div>

                    {/* Sub-label (selected only) */}
                    {subLabel && isSelected && (
                        <div
                            style={{
                                fontFamily: '"JetBrains Mono", "Fira Code", monospace',
                                fontSize: 9,
                                color: `${effectiveColor}99`,
                                whiteSpace: 'nowrap',
                                letterSpacing: '0.1em',
                                paddingLeft: 14,
                                textTransform: 'uppercase',
                            }}
                        >
                            {subLabel}
                        </div>
                    )}
                </div>
            </Html>
        </group>
    )
}
