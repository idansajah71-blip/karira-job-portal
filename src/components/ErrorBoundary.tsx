import { Component } from 'react';
import type { ErrorInfo, ReactNode } from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';
import { STORAGE_KEY } from '../lib/seed';

interface Props {
  children: ReactNode;
}

interface State {
  error: Error | null;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('[Karira] Unexpected UI error', error, info);
  }

  private handleReset = (): void => {
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      /* storage may be unavailable — a reload still helps */
    }
    window.location.assign('/');
  };

  render(): ReactNode {
    const { error } = this.state;
    if (!error) return this.props.children;

    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 px-5 py-12">
        <div className="card w-full max-w-lg p-7 text-center sm:p-9">
          <span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-rose-50 text-rose-600">
            <AlertTriangle className="h-7 w-7" aria-hidden="true" />
          </span>
          <h1 className="mt-5 text-2xl font-bold text-slate-950">Something went wrong</h1>
          <p className="mt-2 text-sm leading-relaxed text-slate-600">
            Karira hit an unexpected error while rendering this page. Your saved data is still in this browser — try
            reloading, or restore the demo content if the problem keeps happening.
          </p>
          <div className="mt-6 flex flex-col justify-center gap-2.5 sm:flex-row">
            <button type="button" className="btn btn-primary" onClick={() => window.location.reload()}>
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              Reload page
            </button>
            <button type="button" className="btn btn-secondary" onClick={this.handleReset}>
              Restore demo data
            </button>
          </div>
          <details className="mt-6 text-left">
            <summary className="cursor-pointer text-xs font-semibold text-slate-500 hover:text-slate-700">
              Technical details
            </summary>
            <pre className="mt-2 max-h-40 overflow-auto rounded-xl bg-slate-950 p-3 text-xs leading-relaxed text-slate-200">
              {error.message || String(error)}
            </pre>
          </details>
        </div>
      </div>
    );
  }
}
