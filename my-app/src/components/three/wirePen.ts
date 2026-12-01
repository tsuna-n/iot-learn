/** Outer ink follows the bend, rather than scaling the cable away from its pins. */
export function wirePen(color: string, highlighted: boolean, faulty: boolean) {
  const radius = faulty ? 0.067 : highlighted ? 0.057 : 0.041
  return { fill: faulty ? '#f03230' : color, radius, outerRadius: radius + 0.012 }
}
