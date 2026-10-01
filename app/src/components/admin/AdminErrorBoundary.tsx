import { Component, type ErrorInfo, type ReactNode } from 'react'
import { AlertCircle, RefreshCw, Home } from 'lucide-react'
import { Button } from '@/components/ui/Button'

interface Props {
  children: ReactNode
}

interface State {
  error: Error | null
}

export class AdminErrorBoundary extends Component<Props, State> {
  state: State = { error: null }

  static getDerivedStateFromError(error: Error): State {
    return { error }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('[Admin] Erro ao renderizar a página:', error, info.componentStack)
  }

  handleRetry = () => {
    this.setState({ error: null })
  }

  handleReset = () => {
    this.setState({ error: null })
    window.location.href = '/admin'
  }

  render() {
    if (!this.state.error) return this.props.children

    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="w-full max-w-lg rounded-2xl border border-gold/15 bg-white/60 p-8 text-center dark:border-gold/20 dark:bg-noir-2/60">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-red/10 text-red">
            <AlertCircle className="h-7 w-7" strokeWidth={1.75} />
          </div>
          <h2 className="font-display text-xl font-semibold text-noir dark:text-ivory">
            Não foi possível carregar esta página
          </h2>
          <p className="mt-2 text-sm text-stone-mid dark:text-stone-soft">
            Ocorreu um erro inesperado ao montar o conteúdo. Você pode tentar novamente ou voltar ao painel.
          </p>
          <pre className="mt-4 max-h-32 overflow-auto rounded-xl bg-noir/5 p-3 text-left text-xs whitespace-pre-wrap text-stone-mid dark:bg-noir-3/60">
            {this.state.error.message}
          </pre>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <Button onClick={this.handleRetry}>
              <RefreshCw className="h-4 w-4" strokeWidth={1.75} />
              Tentar novamente
            </Button>
            <Button variant="outline" onClick={this.handleReset}>
              <Home className="h-4 w-4" strokeWidth={1.75} />
              Voltar ao painel
            </Button>
          </div>
        </div>
      </div>
    )
  }
}