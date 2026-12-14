import { Component, type ReactNode } from 'react'
import { isWebGL2Available } from './webglSupport.ts'

export function WebGLUnavailable({ children, message }: { children: ReactNode; message: string | null }) {
  return (
    <div className="webgl-fallback" role="alert">
      <strong>3D WebGL View Unavailable</strong>
      <p>{message ?? 'This browser could not start WebGL 2. Check your graphics acceleration settings and reload.'}</p>
      <p>{children}</p>
    </div>
  )
}

interface BoundaryProps {
  children: ReactNode
  guidance: string
  onUnavailable?: (message: string) => void
}

interface BoundaryState {
  message: string | null
}

export class WebGLBoundary extends Component<BoundaryProps, BoundaryState> {
  state: BoundaryState = { message: null }

  static getDerivedStateFromError(error: Error): BoundaryState {
    return { message: error?.message || 'WebGL initialization error' }
  }

  componentDidCatch(error: Error) {
    this.props.onUnavailable?.(error?.message || 'WebGL initialization error')
  }

  render() {
    if (this.state.message || !isWebGL2Available()) {
      return <WebGLUnavailable message={this.state.message}>{this.props.guidance}</WebGLUnavailable>
    }
    return this.props.children
  }
}
