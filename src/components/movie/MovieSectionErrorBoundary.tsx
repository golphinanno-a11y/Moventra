"use client";

import React from "react";
import { AlertTriangle, RotateCcw } from "lucide-react";
import { reportErrorTrace } from "@/lib/telemetry/client-tracer";

interface MovieSectionErrorBoundaryProps {
  sectionName: string;
  children: React.ReactNode;
}

interface MovieSectionErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class MovieSectionErrorBoundary extends React.Component<
  MovieSectionErrorBoundaryProps,
  MovieSectionErrorBoundaryState
> {
  state: MovieSectionErrorBoundaryState = { hasError: false, message: "" };

  static getDerivedStateFromError(error: Error): MovieSectionErrorBoundaryState {
    return {
      hasError: true,
      message: error.message || "Unable to load this section.",
    };
  }

  componentDidCatch(error: Error): void {
    reportErrorTrace({
      source: `section-boundary:${this.props.sectionName}`,
      message: error.message || "Section boundary caught error",
    });
  }

  render() {
    if (this.state.hasError) {
      return (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-rose-400/30 bg-rose-500/10 p-5 text-sm text-rose-100"
        >
          <div className="flex items-center gap-3">
            <AlertTriangle className="h-5 w-5 shrink-0 text-rose-300" />
            <div>
              <p className="font-bold">Could not load {this.props.sectionName}.</p>
              <p className="text-xs text-rose-200/80">{this.state.message}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => this.setState({ hasError: false, message: "" })}
            className="inline-flex items-center gap-1.5 rounded-full border border-rose-300/30 bg-black/30 px-4 py-2 text-xs font-bold text-white hover:bg-black/50"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Retry section
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}
