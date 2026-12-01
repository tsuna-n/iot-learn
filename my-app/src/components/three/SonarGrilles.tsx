// Print the perforations as one mesh per transducer, not a draw call per hole.
const holes: number[] = []
for (let row = -4; row <= 4; row++) {
  for (let col = -4; col <= 4; col++) {
    const x = (col + (row % 2) / 2) * 0.063
    const y = row * 0.055
    if (Math.hypot(x, y) > 0.25) continue
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3
      const b = ((i + 1) * Math.PI) / 3
      holes.push(x, y, 0, x + 0.020 * Math.cos(a), y + 0.020 * Math.sin(a), 0,
        x + 0.020 * Math.cos(b), y + 0.020 * Math.sin(b), 0)
    }
  }
}
const perforations = new Float32Array(holes)

export function SonarGrilles() {
  return <>{[-0.58, 0.58].map(x => (
    <group key={x} position={[x, 0.54, 0.538]}>
      <mesh><circleGeometry args={[0.305, 40]} /><meshBasicMaterial color="#e7d8b9" /></mesh>
      <mesh position={[0, 0, 0.002]}>
        <bufferGeometry><bufferAttribute attach="attributes-position" args={[perforations, 3]} /></bufferGeometry>
        <meshBasicMaterial color="#263c48" />
      </mesh>
    </group>
  ))}</>
}
