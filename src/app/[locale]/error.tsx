"use client";

import React, { useEffect } from "react";
import { AlertTriangle, RotateCcw, Home } from "lucide-react";
import { Link } from "@/i18n/routing";
import { reportErrorTrace } from "@/lib/telemetry/client-tracer";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Moventra Runtime Error:", error);
    reportErrorTrace({
      source: "locale-error-boundary",
      message: error.message || "Unhandled route error",
      digest: error.digest,
    });
  }, [error]);

  return (
    <div className="min-h-[50vh] flex flex-col items-center justify-center text-center px-4 space-y-6">
      <div className="w-16 h-16 rounded-2xl bg-rose-500/10 border border-rose-500/30 flex items-center justify-center text-rose-400">
        <AlertTriangle className="w-8 h-8" />
      </div>

      <div className="space-y-2">
        <h2 className="text-2xl font-bold text-white tracking-tight">
          Cinema Stream Interrupted
        </h2>
        <p className="text-sm text-slate-400 max-w-md mx-auto">
          We encountered an issue while loading this view. You can try refreshing or returning to the home archive.
        </p>
      </div>

      <div className="flex items-center gap-3">
        <button
          onClick={() => reset()}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-cine-800 hover:bg-cine-700 text-white text-xs font-semibold border border-cine-border transition-all"
        >
          <RotateCcw className="w-4 h-4" />
          Try Again
        </button>

        <Link
          href="/"
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-cine-accent-purple text-white text-xs font-semibold shadow-glow-purple transition-all"
        >
          <Home className="w-4 h-4" />
          Home
        </Link>
      </div>
    </div>
  );
}

