import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface State {
  hasError: boolean;
  message: string;
}

export class CloudErrorBoundary extends React.Component<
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

    let friendly = 'Something went wrong while rendering or syncing your hardware lab.';
    const lower = this.state.message.toLowerCase();
    if (lower.includes('quota')) {
      friendly =
        'Cloud storage quota limit reached. Your local workspace still works offline automatically.';
    } else if (lower.includes('permission') || lower.includes('row-level security') || lower.includes('jwt')) {
      friendly =
        'Cloud session check expired. Please reload and sign in again to resume cloud sync.';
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
