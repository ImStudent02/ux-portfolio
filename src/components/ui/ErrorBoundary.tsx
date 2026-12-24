import { Component, type ErrorInfo, type ReactNode } from 'react'

interface Props {
  children: ReactNode
}

interface State {
  hasError: boolean
  message: string
}

// Safety net preventing blank white/black screens if a runtime or chunk error occurs.
export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false, message: '' }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, message: error?.message || 'Unexpected rendering error.' }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Portfolio ErrorBoundary caught:', error, info)
  }

  render() {
    if (!this.state.hasError) return this.props.children
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-background px-6 text-center text-foreground">
        <p className="font-mono text-xs uppercase tracking-widest text-muted-foreground">
          // Recovery Mode
        </p>
        <h1 className="mt-3 font-heading text-3xl font-bold">Something interrupted this screen</h1>
        <p className="mt-2 max-w-md text-sm text-muted-foreground">{this.state.message}</p>
        <button
          type="button"
          onClick={() => {
            window.location.hash = '#/'
            window.location.reload()
          }}
          className="mt-6 min-h-11 cursor-pointer rounded-full bg-primary px-6 text-sm font-semibold text-primary-foreground"
        >
          Return Home
        </button>
      </div>
    )
  }
}
