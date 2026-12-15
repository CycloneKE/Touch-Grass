import { Component, type ErrorInfo, type ReactNode } from 'react';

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
  }

  public render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#13110f] text-[#f6f2ea] flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-[#201d1a] border border-[#f6f2ea]/15 rounded-2xl p-6 space-y-4">
            <h1 className="text-xl font-bold font-display text-[#e09f3e]">Something went wrong</h1>
            <p className="text-sm text-[#a89f91] leading-relaxed">
              We hit an unexpected issue loading this view. Refresh the page to continue playing.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="w-full py-2.5 px-4 rounded-xl bg-[#e09f3e] text-[#13110f] font-bold text-sm"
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
