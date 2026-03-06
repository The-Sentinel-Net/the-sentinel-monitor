import * as THREE from 'three'

/**
 * Shared position registry — objects register their live positions here
 * every frame so the CameraController can look them up by name.
 * Avoids passing refs across the component tree.
 */
const positions = new Map<string, THREE.Vector3>()
let _cachedPositionsArray: THREE.Vector3[] = []
let _isCacheDirty = true

export function setObjectPosition(name: string, pos: THREE.Vector3) {
  let stored = positions.get(name)
  if (!stored) {
    stored = new THREE.Vector3()
    positions.set(name, stored)
    _isCacheDirty = true
  }
  stored.copy(pos)
}

export function getObjectPosition(name: string): THREE.Vector3 | undefined {
  return positions.get(name)
}

export function getAllPositions(): THREE.Vector3[] {
  if (_isCacheDirty) {
    _cachedPositionsArray = Array.from(positions.values())
    _isCacheDirty = false
  }
  return _cachedPositionsArray
}
