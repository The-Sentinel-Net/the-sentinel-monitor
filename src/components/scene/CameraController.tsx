import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { useAppStore } from '../../store'
import { getObjectPosition } from '../../utils/objectPositions'

// Pre-allocated vectors
const _target = new THREE.Vector3()
const _camPos = new THREE.Vector3()
const _offset = new THREE.Vector3()

/**
 * Cinematic camera fly-to / follow controller.
 * When a flyToObject is set in the store, smoothly animates the
 * OrbitControls target (and camera) to that object, then keeps
 * following it as it moves along its orbit.
 */
export function CameraController() {
  const flyProgress = useRef(0)
  const flyStartPos = useRef(new THREE.Vector3())
  const flyStartTarget = useRef(new THREE.Vector3())
  const isFlying = useRef(false)
  const prevFlyRequestId = useRef<number>(0)
  const prevFollowName = useRef<string | null>(null)

  // Track the last target position to calculate deltas for chase mode
  const lastTargetPos = useRef(new THREE.Vector3())

  // Track previous frame's applied shake to undo it before calculating logic
  const prevShake = useRef(new THREE.Vector3())

  // Auto-director state
  const lastDirectorCut = useRef<number>(0)

  useFrame((state, delta) => {
    const { flyToObject, flyRequestId, cameraMode } = useAppStore.getState()
    const { camera, controls } = state
    const ctrl = controls as any
    if (!ctrl?.target) return

    // Auto-Director AI Logic
    if (cameraMode === 'auto_director') {
      const now = Date.now()
      // Cut every 12 seconds
      if (now - lastDirectorCut.current > 12000) {
        lastDirectorCut.current = now
        const { cmeData, dynamicNeos, setFlyToObject } = useAppStore.getState()

        let nextTarget = 'Earth'
        let foundEvent = false

        // 1. Check for Active Coronal Mass Ejections
        const activeCME = (cmeData as any[]).find((e: any) => {
          if (!e.startTime) return false
          const t = new Date(e.startTime).getTime()
          const diff = (useAppStore.getState().currentDate.getTime() - t) / 3600000
          return diff >= -4 && diff <= 12
        })

        if (activeCME) {
          nextTarget = 'Sun'
          foundEvent = true
        } else if (dynamicNeos.length > 0 && Math.random() > 0.5) {
          // 2. 50% chance to track an active Near Earth Object
          const neo = dynamicNeos[Math.floor(Math.random() * dynamicNeos.length)]
          nextTarget = neo.name
          foundEvent = true
        }

        // 3. Fallback to rich cinematic B-Roll
        if (!foundEvent) {
          const cinematicTargets = ['Sun', 'Saturn', 'Jupiter', 'Earth', 'Mars', '3I/ATLAS', 'C/2026 A1']
          const available = cinematicTargets.filter(t => t !== flyToObject)
          nextTarget = available[Math.floor(Math.random() * available.length)]
        }

        if (nextTarget !== flyToObject) {
          // Ensure the object exists before cutting
          const pos = getObjectPosition(nextTarget)
          if (pos || nextTarget === 'Sun') {
            setFlyToObject(nextTarget)
          }
        }
      }
    }

    // Undo previous screen shake from the raw camera/target before computing logic
    camera.position.sub(prevShake.current)
    ctrl.target.sub(prevShake.current)

    if (flyToObject) {
      const targetPos = getObjectPosition(flyToObject)
      // Sun is at origin
      const objPos = flyToObject === 'Sun' ? _target.set(0, 0, 0) : targetPos

      if (!objPos) return

      // Start fly-to animation ONLY if request ID has changed
      if (prevFlyRequestId.current !== flyRequestId) {
        isFlying.current = true
        flyProgress.current = 0
        flyStartPos.current.copy(camera.position)
        flyStartTarget.current.copy(ctrl.target)
        prevFollowName.current = flyToObject
        prevFlyRequestId.current = flyRequestId
      }

      if (isFlying.current) {
        // Advance animation (smooth easing ~1.5s)
        flyProgress.current = Math.min(1, flyProgress.current + delta * 0.8)
        const t = easeInOutCubic(flyProgress.current)

        // Compute desired camera offset from target
        const dist = flyToObject === 'Sun' ? 14 : flyToObject === '3I/ATLAS' ? 6 : 5
        _offset.copy(camera.position).sub(ctrl.target).normalize().multiplyScalar(dist)

        // Interpolate controls target toward object position
        ctrl.target.lerpVectors(flyStartTarget.current, objPos, t)

        // Interpolate camera position toward object + offset
        _camPos.copy(objPos).add(_offset)
        camera.position.lerpVectors(flyStartPos.current, _camPos, t)

        ctrl.update()

        // Keep lastTargetPos in sync so there's no jump when switching to follow mode
        lastTargetPos.current.copy(objPos)

        if (flyProgress.current >= 1) {
          isFlying.current = false
        }
      } else {
        // Arrived! Lock tight to the object
        _offset.copy(objPos).sub(lastTargetPos.current)
        camera.position.add(_offset)
        ctrl.target.copy(objPos)
        ctrl.update()
        lastTargetPos.current.copy(objPos)
      }
    } else if (cameraMode === 'follow' && prevFollowName.current) {
      // Still following after fly-to completes — lock tight
      const targetPos = getObjectPosition(prevFollowName.current)
      const objPos = prevFollowName.current === 'Sun' ? _target.set(0, 0, 0) : targetPos

      if (objPos) {
        // Calculate how much the object moved since last frame
        _offset.copy(objPos).sub(lastTargetPos.current)

        // Move the camera by the same amount (physically moving the rig)
        camera.position.add(_offset)

        // Snap the controls target to the object (no lerp = no lag)
        ctrl.target.copy(objPos)
        ctrl.update()

        // Update tracker
        lastTargetPos.current.copy(objPos)
      }
    }

    // --- Cinematic Screen Shake ---
    // Apply a subtle low-frequency rumble when close to the Sun or travelling at high speed
    const distToSun = camera.position.length()
    let shakeAmt = 0

    // Proximity to sun (Sun radius is very small in scene scale, so < 0.8 is very close)
    if (distToSun < 0.8) {
      shakeAmt += Math.max(0, (0.8 - distToSun) * 0.05)
    }

    // Time-warp stress removed: at normal orbital viewing distances, a 0.02 unit
    // shake translates to vibrating by 20-50% of a planet's total radius, causing
    // violent visual jitter rather than a subtle cinematic effect.

    if (shakeAmt > 0) {
      const t = state.clock.elapsedTime
      const sx = Math.sin(t * 50) * shakeAmt
      const sy = Math.cos(t * 45) * shakeAmt
      const sz = Math.sin(t * 60) * shakeAmt

      // Save shake values for next frame's undo
      prevShake.current.set(sx, sy, sz)

      // Shift both camera and target to shake the view without rotating OrbitControls wildly
      ctrl.target.add(prevShake.current)
      camera.position.add(prevShake.current)
      ctrl.update()
    } else {
      prevShake.current.set(0, 0, 0)
    }

  }, -1)

  return null
}

function easeInOutCubic(t: number): number {
  return t < 0.5
    ? 4 * t * t * t
    : 1 - Math.pow(-2 * t + 2, 3) / 2
}
