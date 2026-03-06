import { useMemo } from 'react'
import * as THREE from 'three'
import { Html } from '@react-three/drei'
import { useAppStore } from '../../store'
import { OUMUAMUA_ORBIT, BORISOV_ORBIT } from '../../utils/constants'
import { generateOrbitPath, orbitalPosition } from '../../utils/orbital'
import type { OrbitalElements } from '../../types'

const OUMUAMUA_COLOR = '#ff6e40'  // warm orange
const BORISOV_COLOR = '#ab47bc'   // purple

/**
 * Renders the orbit paths of 1I/'Oumuamua and 2I/Borisov
 * when the interstellar comparison toggle is active.
 * Lets users see all three known interstellar trajectories overlaid.
 */
export function InterstellarOrbits() {
  const show = useAppStore((s) => s.showInterstellarOrbits)

  const oumuamuaLine = useMemo(() => {
    const points = generateOrbitPath(OUMUAMUA_ORBIT, 300, 800)
    const geo = new THREE.BufferGeometry().setFromPoints(points)
    const mat = new THREE.LineBasicMaterial({ color: OUMUAMUA_COLOR, transparent: true, opacity: 0.45, depthWrite: false })
    const line = new THREE.Line(geo, mat)
    line.computeLineDistances()
    return line
  }, [])

  const borisovLine = useMemo(() => {
    const points = generateOrbitPath(BORISOV_ORBIT, 300, 800)
    const geo = new THREE.BufferGeometry().setFromPoints(points)
    const mat = new THREE.LineBasicMaterial({ color: BORISOV_COLOR, transparent: true, opacity: 0.45, depthWrite: false })
    const line = new THREE.Line(geo, mat)
    line.computeLineDistances()
    return line
  }, [])

  if (!show) return null

  return (
    <group>
      <primitive object={oumuamuaLine} />
      <primitive object={borisovLine} />

      {/* Labels at perihelion positions */}
      <OrbitalLabel elements={OUMUAMUA_ORBIT} label="1I/'OUMUAMUA" color={OUMUAMUA_COLOR} />
      <OrbitalLabel elements={BORISOV_ORBIT} label="2I/BORISOV" color={BORISOV_COLOR} />
    </group>
  )
}

function OrbitalLabel({ elements, label, color }: { elements: OrbitalElements; label: string; color: string }) {
  const showLabels = useAppStore((s) => s.showLabels)
  const isColorBlind = useAppStore((s) => s.colorBlindMode)

  const borderColor = isColorBlind ? 'rgba(0,162,238,0.2)' : 'rgba(69,162,158,0.08)' // '#00A2EE' with opacity vs '#45A29E'
  const textColor = isColorBlind ? 'rgba(0,162,238,0.6)' : 'rgba(69,162,158,0.4)'

  // Place label at perihelion
  const pos = useMemo(() => {
    return orbitalPosition(elements, elements.tp)
  }, [elements])

  if (!showLabels) return null

  return (
    <group position={[pos.x, pos.y, pos.z]}>
      {/* Small marker sphere */}
      <mesh>
        <sphereGeometry args={[0.03, 8, 8]} />
        <meshBasicMaterial color={color} toneMapped={false} />
      </mesh>

      <Html center style={{ pointerEvents: 'none' }} zIndexRange={[10, 0]}>
        <div className="flex flex-col items-center gap-0.5">
          <div
            className="flex items-center gap-1.5 px-2.5 py-1 select-none bg-[rgba(6,7,10,0.7)] border"
            style={{ borderColor: borderColor }}
          >
            <div className="w-[4px] h-[4px] flex-shrink-0" style={{ backgroundColor: color }} />
            <span className="font-mono text-xs whitespace-nowrap leading-none tracking-wider" style={{ color: `${color}99` }}>
              {label}
            </span>
          </div>
          <div className="font-mono text-xs whitespace-nowrap tracking-wider" style={{ color: textColor }}>
            PERIHELION
          </div>
        </div>
      </Html>
    </group>
  )
}
