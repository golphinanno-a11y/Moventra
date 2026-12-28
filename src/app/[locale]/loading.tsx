import React from "react";

export default function Loading() {
  return (
    <div className="space-y-8 animate-pulse">
      {/* Hero / Header Skeleton */}
      <div className="h-64 sm:h-80 rounded-3xl bg-cine-900 border border-cine-border" />

      {/* Grid Skeleton */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        <div className="h-72 rounded-2xl bg-cine-900 border border-cine-border" />
        <div className="h-72 rounded-2xl bg-cine-900 border border-cine-border" />
        <div className="h-72 rounded-2xl bg-cine-900 border border-cine-border" />
      </div>
    </div>
  );
}

