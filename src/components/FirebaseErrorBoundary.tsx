import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface State {
  hasError: boolean;
  message: string;
}

export class FirebaseErrorBoundary extends React.Component<
  { children: React.ReactNode },
  State
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error?.message || 'An unexpected error occurred.',
    };
  }

  componentDidCatch(error: Error): void {
    console.error('CircuitCraft ErrorBoundary caught:', error);
  }

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    let friendly = 'Something went wrong while syncing your hardware lab.';
    if (this.state.message.includes('Quota exceeded')) {
      friendly = 'Daily cloud database quota has been reached. Your local workspace still works, and cloud sync resets tomorrow.';
    } else if (this.state.message.includes('permission') || this.state.message.includes('PERMISSION_DENIED')) {
      friendly = 'Cloud sync permission check failed. Try signing out and signing back in with Google.';
    }

    return (
      <div className="min-h-screen flex items-center justify-center p-6 bg-[#F4EFE6] dark:bg-[#07080A] text-[#0F2143] dark:text-[#F5F2EB]">
        <div className="max-w-md w-full rounded-2xl bg-white dark:bg-[#0E1015] border border-[#DDD4C4] dark:border-[#232833] p-6 space-y-4 shadow-xl">
          <div className="flex items-center gap-3 text-[#C53045] dark:text-[#F88392]">
            <AlertTriangle className="w-6 h-6 shrink-0" />
            <h1 className="font-serif text-xl font-semibold">CircuitCraft Recovery</h1>
          </div>
          <p className="text-sm text-[#4D5E78] dark:text-[#9BA4B5] leading-relaxed">{friendly}</p>
          <button
            type="button"
            onClick={() => {
              this.setState({ hasError: false, message: '' });
              window.location.reload();
            }}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-[#0F2143] dark:bg-[#5294FF] text-white dark:text-[#07080A] text-sm font-semibold"
          >
            <RotateCcw className="w-4 h-4" />
            Reload Workbench
          </button>
        </div>
      </div>
    );
  }
}
