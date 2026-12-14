let available: boolean | undefined

export function isWebGL2Available(): boolean {
  if (available !== undefined) return available
  if (typeof document === 'undefined') return false

  try {
    const context = document.createElement('canvas').getContext('webgl2', { antialias: false })
    available = Boolean(context)
    context?.getExtension('WEBGL_lose_context')?.loseContext()
  } catch {
    available = false
  }
  return available
}
