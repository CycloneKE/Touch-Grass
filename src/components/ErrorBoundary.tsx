import { Component, type ErrorInfo, type ReactNode } from 'react';
import { finishBootScreen } from '../lib/bootScreen';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    message: '',
  };

  public static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error.message || 'An unexpected error occurred.',
    };
  }

  public componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('App ErrorBoundary caught error:', error, info);
    // A fault while starting up must not stay hidden behind the loading screen.
    finishBootScreen();
  }

  public render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen text-fg flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-panel rounded-2xl p-6 space-y-4">
            <h1 className="text-xl font-display text-accent">Something went wrong</h1>
            <p className="text-sm text-muted leading-relaxed">
              We hit an unexpected issue loading this view. Refresh the page to continue playing.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="w-full py-2.5 px-4 rounded-xl bg-gold text-ink font-bold text-sm"
            >
              Reload App
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
