import type { ThreeElements } from '@react-three/fiber'

/**
 * Studio PBR surface material for procedural 3D IoT parts.
 * Clean silhouette & crease ink lines are rendered automatically by InkOutlinePostProcess,
 * keeping curved domes, cables, and metal parts smooth and crisp without wireframe noise.
 */
export function InkSurface({
  crease: _crease = true,
  roughness = 0.5,
  metalness = 0.08,
  ...paint
}: ThreeElements['meshStandardMaterial'] & { crease?: boolean }) {
  void _crease
  return <meshStandardMaterial roughness={roughness} metalness={metalness} {...paint} />
}
