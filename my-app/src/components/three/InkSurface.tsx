import { Edges } from '@react-three/drei'
import type { ThreeElements } from '@react-three/fiber'

/** Crease lines sit on the mesh, so they follow moving doors, motors and buttons. */
export function InkSurface({ crease = true, ...paint }: ThreeElements['meshToonMaterial'] & { crease?: boolean }) {
  return <>
    <meshToonMaterial {...paint} polygonOffset polygonOffsetFactor={1} polygonOffsetUnits={1} />
    {crease && <Edges color="#203746" threshold={35} lineWidth={0.95} />}
  </>
}
