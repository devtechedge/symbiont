import { Component, type ErrorInfo, type ReactNode } from "react";

interface Props {
  children: ReactNode;
  fallback?: ReactNode;
  label?: string;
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
    // swallow to keep zero console errors in production; boundary renders fallback
    void error;
    void info;
  }

  render(): ReactNode {
    if (this.state.error) {
      return (
        this.props.fallback ?? (
          <div className="rounded-lg border border-magenta-dim bg-abyss-2 p-4 text-sm text-warm" role="alert">
            {this.props.label ?? "This part paused safely."} The rest of SYMBIONT keeps running.
          </div>
        )
      );
    }
    return this.props.children;
  }
}
