import { Component } from 'react';
import type { ErrorInfo, ReactNode } from 'react';

interface Props {
    children?: ReactNode;
}

interface State {
    hasError: boolean;
    error: Error | null;
}

export class ErrorBoundary extends Component<Props, State> {
    public state: State = {
        hasError: false,
        error: null
    };

    public static getDerivedStateFromError(error: Error): State {
        return { hasError: true, error };
    }

    public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
        console.error('Uncaught error:', error, errorInfo);
    }

    public render() {
        if (this.state.hasError) {
            return (
                <div className="fixed inset-0 z-[200] flex flex-col items-center justify-center bg-[var(--color-bg-primary)] text-[var(--color-text-1)]">
                    <div className="max-w-xl p-8 border border-[var(--color-border)] bg-[rgba(10,12,16,0.8)] backdrop-blur-md rounded-md flex flex-col items-center text-center">
                        <div className="w-16 h-16 mb-6 text-red-500 flex items-center justify-center border border-red-500/30 rounded-full bg-red-500/10">
                            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-8 h-8">
                                <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                            </svg>
                        </div>
                        <h2 className="text-xl font-medium tracking-wider mb-2 text-white">SYSTEM FAILURE DETECTED</h2>
                        <p className="text-[var(--color-text-2)] text-sm mb-6 max-w-md">
                            A critical rendering error occurred in the visualization engine or telemetry pipeline.
                        </p>
                        <div className="bg-black/50 p-4 rounded text-left text-xs font-mono text-red-400/80 mb-6 w-full overflow-x-auto whitespace-pre">
                            {this.state.error?.message || 'Unknown Error'}
                        </div>
                        <button
                            onClick={() => window.location.reload()}
                            className="px-6 py-2 border border-[var(--color-accent)] text-[var(--color-accent)] uppercase text-xs tracking-widest hover:bg-[var(--color-accent)] hover:text-black transition-colors"
                        >
                            Reboot System
                        </button>
                    </div>
                </div>
            );
        }

        return this.props.children;
    }
}
