import React, { Component, type ErrorInfo, type ReactNode } from 'react';
import { AlertTriangle, RotateCw } from 'lucide-react';

interface ErrorBoundaryProps {
  fallbackTitle?: string;
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

/** Isolates WebGL or lazy-view runtime failures so the rest of CircuitCraft stays usable. */
export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false, errorMessage: '' };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error.message || 'Unexpected rendering error',
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('CircuitCraft section error:', error, info.componentStack);
  }

  private handleRetry = (): void => {
    this.setState({ hasError: false, errorMessage: '' });
  };

  render(): ReactNode {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <div className="w-full min-h-[260px] flex flex-col items-center justify-center gap-3 p-6 text-center rounded-2xl bg-[#FAF7F1] dark:bg-[#0E1015] border border-[#DDD4C4] dark:border-[#232833] text-[#0F2143] dark:text-[#F5F2EB]">
        <div className="w-10 h-10 rounded-xl bg-[#FDF2F4] dark:bg-[#2A1219] border border-[#F3C6CE] dark:border-[#4C1D29] flex items-center justify-center text-[#C53045] dark:text-[#F25769]">
          <AlertTriangle className="w-5 h-5" />
        </div>
        <div className="space-y-1 max-w-md">
          <p className="text-sm font-semibold">
            {this.props.fallbackTitle || 'Something interrupted this view'}
          </p>
          <p className="text-xs text-[#4D5E78] dark:text-[#9BA4B5] line-clamp-2">
            {this.state.errorMessage}
          </p>
        </div>
        <button
          type="button"
          onClick={this.handleRetry}
          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#0F2143] dark:bg-[#5294FF] text-[#FAF7F1] dark:text-[#07080A] text-xs font-semibold"
        >
          <RotateCw className="w-3.5 h-3.5" />
          <span>Retry</span>
        </button>
      </div>
    );
  }
}
