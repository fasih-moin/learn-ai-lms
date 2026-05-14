"use client";

import { Component, type ErrorInfo, type ReactNode } from "react";
import { AlertTriangle } from "lucide-react";

type Props = { children: ReactNode; fallback?: ReactNode };

type State = { hasError: boolean; message: string | null };

export class AIFeatureErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false, message: null };
  }

  static getDerivedStateFromError(err: Error): State {
    return { hasError: true, message: err.message };
  }

  override componentDidCatch(error: Error, info: ErrorInfo) {
    console.error("AI feature error:", error, info.componentStack);
  }

  override render() {
    if (this.state.hasError) {
      return (
        this.props.fallback ?? (
          <div className="flex items-start gap-3 rounded-card border border-amber-200 bg-amber-50 p-6 text-sm text-amber-950">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
            <div>
              <p className="font-medium">Something went wrong with this AI feature.</p>
              <p className="mt-1 text-amber-900/80">
                {this.state.message ?? "Please try again in a moment."}
              </p>
            </div>
          </div>
        )
      );
    }
    return this.props.children;
  }
}
