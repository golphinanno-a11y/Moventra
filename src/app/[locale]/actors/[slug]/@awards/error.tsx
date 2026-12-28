"use client";

import React from "react";
import { AlertCircle, RotateCcw } from "lucide-react";

export default function AwardsError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="bg-rose-950/20 border border-rose-500/30 rounded-2xl p-6 text-center space-y-3">
      <AlertCircle className="w-8 h-8 text-rose-400 mx-auto" />
      <h4 className="text-sm font-semibold text-rose-200">
        Unable to load awards timeline
      </h4>
      <p className="text-xs text-rose-300/80">
        {error.message || "An unexpected error occurred while loading awards."}
      </p>
      <button
        onClick={() => reset()}
        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-rose-500/20 text-rose-200 text-xs font-medium hover:bg-rose-500/30 transition-colors"
      >
        <RotateCcw className="w-3.5 h-3.5" />
        Retry
      </button>
    </div>
  );
}

