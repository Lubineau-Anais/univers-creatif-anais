import { Component } from 'react'
import type { ErrorInfo, ReactNode } from 'react'

interface State { hasError: boolean }

export default class ErrorBoundary extends Component<{ children: ReactNode }, State> {
  state: State = { hasError: false }

  static getDerivedStateFromError(): State {
    return { hasError: true }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Erreur inattendue :', error, info.componentStack)
  }

  render() {
    if (!this.state.hasError) return this.props.children
    return (
      <main role="alert" style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '16px', padding: '24px', textAlign: 'center', fontFamily: 'Inter, sans-serif', color: '#1A1040' }}>
        <h1 style={{ fontSize: '24px', fontWeight: 800 }}>Oups, une erreur est survenue</h1>
        <p>La page n'a pas pu s'afficher correctement.</p>
        <button type="button" onClick={() => window.location.reload()}
          style={{ background: '#1A1040', color: '#ffe500', border: 'none', borderRadius: '12px', padding: '12px 24px', fontWeight: 800, cursor: 'pointer' }}>
          Recharger la page
        </button>
      </main>
    )
  }
}
