"use client";

import React, { useEffect } from "react";
import { AlertTriangle, RotateCcw } from "lucide-react";
import { reportErrorTrace } from "@/lib/telemetry/client-tracer";

export default function MoviesError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    reportErrorTrace({
      source: "movies-route-boundary",
      message: error.message || "Failed to load movie catalog",
      digest: error.digest,
    });
  }, [error]);

  return (
    <div
      role="alert"
      className="flex min-h-[40vh] flex-col items-center justify-center gap-4 rounded-3xl border border-rose-400/30 bg-rose-500/10 p-8 text-center"
    >
      <AlertTriangle className="h-8 w-8 text-rose-300" />
      <h2 className="text-xl font-bold text-white">Movie catalog temporarily unavailable</h2>
      <p className="max-w-md text-sm text-rose-100/80">
        Upstream movie providers did not respond in time. Try reloading the catalog.
      </p>
      <button
        type="button"
        onClick={() => reset()}
        className="inline-flex items-center gap-2 rounded-full bg-white px-5 py-2.5 text-xs font-bold text-[#10131b]"
      >
        <RotateCcw className="h-3.5 w-3.5" />
        Retry catalog
      </button>
    </div>
  );
}
