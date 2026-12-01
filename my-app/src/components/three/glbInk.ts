/**
 * Studio PBR Finish Processor for glTF / GLB IoT Hardware Models
 * Preserves authentic PCB silkscreen maps while upgrading finishes to warm studio PBR
 * (satin brushed RF shields, warm gold headers, deep charcoal matte PCB, warm cream breadboard)
 * with shadow casting enabled. Clean silhouette & crease ink lines are rendered by
 * InkOutlinePostProcess (no jagged EdgesGeometry wireframes).
 */

import * as THREE from 'three'

function tuneMaterial(source: THREE.MeshStandardMaterial): THREE.MeshStandardMaterial {
  const mat = source.clone()

  if (!source.map) {
    if (/gold|brass|copper/i.test(source.name)) {
      mat.color = new THREE.Color('#cfa352')
      mat.metalness = 0.72
      mat.roughness = 0.3
    } else if (/alum|steel|solder|chrome|tin|shield|metal/i.test(source.name)) {
      mat.color = new THREE.Color('#d2d4d8')
      mat.metalness = 0.62
      mat.roughness = 0.36
    } else if (/pcb|board/i.test(source.name)) {
      mat.color = new THREE.Color('#232936')
      mat.metalness = 0.08
      mat.roughness = 0.62
    } else if (/plastic|epoxy|header|body/i.test(source.name)) {
      mat.color = new THREE.Color('#272e3c')
      mat.metalness = 0.05
      mat.roughness = 0.56
    } else if (/ivory|cream|bread/i.test(source.name)) {
      mat.color = new THREE.Color('#f4ede1')
      mat.metalness = 0.0
      mat.roughness = 0.68
    } else {
      mat.roughness = Math.max(0.32, mat.roughness)
    }
  } else {
    // Silkscreened PCB & breadboard tops: keep crisp readable print with warm matte finish
    mat.roughness = Math.max(0.55, mat.roughness)
    mat.metalness = Math.min(0.18, mat.metalness)
  }

  mat.envMapIntensity = 0.9
  mat.needsUpdate = true
  return mat
}

export function inkModel(source: THREE.Object3D) {
  const root = new THREE.Group()
  const model = source.clone(true)
  root.add(model)
  root.updateMatrixWorld(true)

  const paints = new Map<THREE.Material, THREE.MeshStandardMaterial>()

  function getMaterial(m: THREE.Material) {
    if (!(m instanceof THREE.MeshStandardMaterial)) return m
    if (!paints.has(m)) paints.set(m, tuneMaterial(m))
    return paints.get(m)!
  }

  model.traverse((obj) => {
    if (!(obj instanceof THREE.Mesh)) return
    obj.castShadow = true
    obj.receiveShadow = true
    obj.layers.set(0)
    obj.material = Array.isArray(obj.material)
      ? obj.material.map(getMaterial)
      : getMaterial(obj.material)
  })

  return {
    root,
    dispose() {
      paints.forEach((m) => m.dispose())
    },
  }
}
