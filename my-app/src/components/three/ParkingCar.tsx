import { DoubleSide, Shape } from 'three'
import { InkSurface } from './InkSurface.tsx'

type Point = [number, number]
function profile(points: Point[]) {
  const shape = new Shape()
  shape.moveTo(...points[0])
  for (const pt of points.slice(1)) shape.lineTo(...pt)
  shape.closePath()
  return shape
}
// Side elevation in longitudinal (Z), vertical (Y) coordinates.
const sill = profile([[-.74,.17],[-.74,.35],[-.66,.40],[-.37,.44],[.36,.43],[.68,.37],[.74,.29],[.73,.17]])
const cabin = profile([[-.47,.42],[-.38,.63],[-.28,.70],[.08,.70],[.36,.45],[.38,.42]])
const glass = [profile([[-.40,.46],[-.33,.62],[-.27,.65],[-.14,.65],[-.14,.46]]),
  profile([[-.09,.46],[-.09,.65],[.07,.65],[.27,.47]])]
const shell = { depth: .85, bevelEnabled: false }
const upper = { depth: .72, bevelEnabled: false }

export function ParkingCar() {
  return <group>
    <mesh position-x={.425} rotation-y={-Math.PI / 2}>
      <extrudeGeometry args={[sill, shell]} /><InkSurface color="#d96b51" />
    </mesh>
    <mesh position-x={.36} rotation-y={-Math.PI / 2}>
      <extrudeGeometry args={[cabin, upper]} /><InkSurface color="#dd795c" />
    </mesh>
    {/* Windshield sits flush with the raked front face. */}
    <mesh position={[0,.574,.223]} rotation-x={-Math.atan2(.25,.28)}>
      <planeGeometry args={[.63,.309]} /><meshBasicMaterial color="#b0c7c7" side={DoubleSide} />
    </mesh>
    {[-1,1].map(side => <group key={side}>
      {glass.map((pane,i) => <mesh key={i} position-x={side * .362} rotation-y={-Math.PI/2}>
        <shapeGeometry args={[pane]} /><meshBasicMaterial side={DoubleSide} color="#acc7c9" />
      </mesh>)}
      <mesh position={[side*.427,.355,-.05]}><boxGeometry args={[.011,.027,.10]} /><meshBasicMaterial color="#2a424d" /></mesh>
      <mesh position={[side*.427,.293,-.115]}><boxGeometry args={[.012,.23,.011]} /><meshBasicMaterial color="#7b4540" /></mesh>
      {[-.46,.46].map(z => <group key={z} position={[side*.42,.166,z]} rotation-z={Math.PI/2}>
        <mesh><cylinderGeometry args={[.166,.166,.105,24]} /><InkSurface color="#263a46" /></mesh>
        <mesh position-y={-side*.055}><cylinderGeometry args={[.092,.092,.012,16]} /><InkSurface color="#c2bba6" /></mesh>
        <mesh position-y={-side*.063}><cylinderGeometry args={[.038,.038,.008,6]} /><meshBasicMaterial color="#334952" /></mesh>
      </group>)}
      <mesh position={[side*.305,.313,.717]} rotation-x={-.56}>
        <boxGeometry args={[.145,.07,.027]} /><InkSurface color="#ffe5a6" />
      </mesh>
      <mesh position={[side*.32,.31,-.746]}><boxGeometry args={[.12,.064,.014]} /><InkSurface color="#a63832" /></mesh>
    </group>)}
    <mesh position={[0,.197,.734]}><boxGeometry args={[.68,.05,.034]} /><InkSurface color="#454f50" /></mesh>
    <mesh position={[0,.273,.746]}><boxGeometry args={[.25,.065,.018]} /><InkSurface color="#eee2c8" /></mesh>
  </group>
}
