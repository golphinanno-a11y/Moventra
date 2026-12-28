import React from "react";

export default function AwardsLoading() {
  return (
    <div className="bg-cine-900/60 border border-cine-border/60 rounded-2xl p-6 animate-pulse space-y-4">
      <div className="h-6 w-48 bg-cine-800 rounded-md" />
      <div className="space-y-3">
        <div className="h-16 bg-cine-850 rounded-xl" />
        <div className="h-16 bg-cine-850 rounded-xl" />
        <div className="h-16 bg-cine-850 rounded-xl" />
      </div>
    </div>
  );
}

