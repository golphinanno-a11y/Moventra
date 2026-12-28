import React from "react";

export default function SimilarLoading() {
  return (
    <div className="bg-cine-900/60 border border-cine-border/60 rounded-2xl p-6 animate-pulse space-y-4">
      <div className="h-6 w-44 bg-cine-800 rounded-md" />
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="h-20 bg-cine-850 rounded-xl" />
        <div className="h-20 bg-cine-850 rounded-xl" />
        <div className="h-20 bg-cine-850 rounded-xl" />
      </div>
    </div>
  );
}

