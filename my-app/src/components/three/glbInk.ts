import * as THREE from 'three'

/** Keep the original silkscreen maps (including pin names, rail colors and sockets).
 * Replace the CAD finish, not the geometry or the information printed on it. */
function paint(source: THREE.MeshStandardMaterial) {
  let color = source.color
  if (!source.map) {
    const swatch = /gold|brass|copper/i.test(source.name) ? '#be924d'
      : /alum|steel|solder|chrome|tin\b/i.test(source.name) ? '#cbc6b7'
      : /plastic|epoxy|header|PCB_Body/i.test(source.name) ? '#344751'
      : /ivory/i.test(source.name) ? '#ede2cd' : null
    if (swatch) color = new THREE.Color(swatch)
  }
  return new THREE.MeshToonMaterial({ color, map: source.map, side: source.side,
    vertexColors: source.vertexColors, alphaMap: source.alphaMap, alphaTest: source.alphaTest,
    transparent: source.transparent, opacity: source.opacity, depthWrite: source.depthWrite,
    polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 })
}

export function inkModel(source: THREE.Object3D) {
  const root = new THREE.Group()
  const model = source.clone(true)
  root.add(model)
  root.updateMatrixWorld(true)
  const paints = new Map<THREE.Material, THREE.MeshToonMaterial>()
  const points: number[] = []
  const a = new THREE.Vector3(), b = new THREE.Vector3()
  function material(m: THREE.Material) {
    if (!(m instanceof THREE.MeshStandardMaterial)) return m
    if (!paints.has(m)) paints.set(m, paint(m))
    return paints.get(m)!
  }
  model.traverse(obj => {
    if (!(obj instanceof THREE.Mesh)) return
    obj.material = Array.isArray(obj.material) ? obj.material.map(material) : material(obj.material)
    const edges = new THREE.EdgesGeometry(obj.geometry, 28)
    const pos = edges.getAttribute('position')
    for (let i = 0; i < pos.count; i += 2) {
      a.fromBufferAttribute(pos, i).applyMatrix4(obj.matrixWorld)
      b.fromBufferAttribute(pos, i + 1).applyMatrix4(obj.matrixWorld)
      // Suppress sub-pixel bevel marks while retaining long pin and package contours.
      if (a.distanceToSquared(b) > 0.0025) points.push(a.x, a.y, a.z, b.x, b.y, b.z)
    }
    edges.dispose()
  })
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(points, 3))
  const ink = new THREE.LineBasicMaterial({ color: '#223948' })
  const contours = new THREE.LineSegments(geometry, ink)
  contours.raycast = () => {}
  root.add(contours)
  return { root, dispose() {
    geometry.dispose()
    ink.dispose()
    paints.forEach(m => m.dispose())
  } }
}
