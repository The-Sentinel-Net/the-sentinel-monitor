import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import type { OrbitalElements } from '../../types'
import { generateOrbitPath } from '../../utils/orbital'
import { Line } from '@react-three/drei'

interface OrbitLineProps {
  elements: OrbitalElements
  color?: string
  opacity?: number
  segments?: number
  dashed?: boolean
  timeSpanDays?: number
  referenceJD?: number
  lineWidth?: number
}

export function OrbitLine({
  elements,
  color = '#ffffff',
  opacity = 0.25,
  segments = 512,
  dashed = false,
  timeSpanDays,
  referenceJD,
  lineWidth,
}: OrbitLineProps) {
  const lineRef = useRef<any>(null)

  const points = useMemo(() => {
    return generateOrbitPath(elements, segments, timeSpanDays, referenceJD)
  }, [elements, segments, timeSpanDays, referenceJD])

  // Animate the dash offset for a flowing energy effect
  useFrame((_, delta) => {
    if (dashed && lineRef.current && lineRef.current.material) {
      lineRef.current.material.dashOffset -= delta * 0.5
    }
  })

  if (points.length < 2) return null

  return (
    <Line
      ref={lineRef}
      points={points}
      color={color}
      transparent
      opacity={opacity}
      lineWidth={lineWidth ?? (dashed ? 1.5 : 1.0)}
      dashed={dashed}
      dashSize={dashed ? 0.4 : undefined}
      dashScale={1}
      dashOffset={0}
      gapSize={dashed ? 0.2 : undefined}
      depthWrite={false}
    />
  )
}
