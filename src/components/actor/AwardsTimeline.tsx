"use client";

import React, { useState } from "react";
import { Award as AwardType } from "@/types/actor";
import { useTranslations } from "next-intl";
import { Trophy } from "lucide-react";

interface AwardsTimelineProps {
  awards: AwardType[];
}

export function AwardsTimeline({ awards }: AwardsTimelineProps) {
  const t = useTranslations("awards");
  const [filter, setFilter] = useState<"all" | "Won" | "Nominated">("all");

  const filtered = awards.filter((a) => {
    if (filter === "all") return true;
    return a.status === filter;
  });

  const wonCount = awards.filter((a) => a.status === "Won").length;
  const nomCount = awards.filter((a) => a.status === "Nominated").length;

  return (
    <div className="bg-cine-900/80 border border-cine-border/80 rounded-2xl p-6 backdrop-blur-xl shadow-xl space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-cine-border/60 pb-4">
        <div className="flex items-center gap-2">
          <div className="p-2 rounded-xl bg-cine-accent-gold/20 text-cine-accent-gold">
            <Trophy className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-xl font-bold text-white tracking-tight">
              {t("title")}
            </h3>
            <p className="text-xs text-slate-400">
              {wonCount} {t("won")} • {nomCount} {t("nominated")}
            </p>
          </div>
        </div>

        {/* Status filter toggle */}
        <div className="flex items-center gap-1.5 bg-cine-850 p-1 rounded-xl border border-cine-border text-xs">
          <button
            onClick={() => setFilter("all")}
            className={`px-3 py-1 rounded-lg font-medium transition-all ${
              filter === "all"
                ? "bg-cine-accent-purple text-white shadow-glow-purple"
                : "text-slate-400 hover:text-white"
            }`}
          >
            All ({awards.length})
          </button>
          <button
            onClick={() => setFilter("Won")}
            className={`px-3 py-1 rounded-lg font-medium transition-all ${
              filter === "Won"
                ? "bg-cine-accent-gold text-cine-950 font-bold shadow-glow-gold"
                : "text-slate-400 hover:text-white"
            }`}
          >
            {t("won")} ({wonCount})
          </button>
          <button
            onClick={() => setFilter("Nominated")}
            className={`px-3 py-1 rounded-lg font-medium transition-all ${
              filter === "Nominated"
                ? "bg-blue-600 text-white shadow-glow-cyan"
                : "text-slate-400 hover:text-white"
            }`}
          >
            {t("nominated")} ({nomCount})
          </button>
        </div>
      </div>

      {/* Awards List / Timeline */}
      {filtered.length > 0 ? (
        <div className="space-y-3 relative before:absolute before:inset-0 before:left-3.5 before:w-0.5 before:bg-cine-border/60 pl-8">
          {filtered.map((item) => {
            const isWon = item.status === "Won";
            return (
              <div
                key={item.id}
                className="relative bg-card-gradient border border-cine-border/70 hover:border-cine-accent-purple/60 rounded-xl p-3.5 transition-all hover:translate-x-1 group"
              >
                <span
                  className={`absolute -left-8 top-4 w-4 h-4 rounded-full border-2 border-cine-900 flex items-center justify-center ${
                    isWon
                      ? "bg-cine-accent-gold shadow-glow-gold"
                      : "bg-blue-400 shadow-glow-cyan"
                  }`}
                />

                <div className="flex items-start justify-between gap-3">
                  <div className="space-y-0.5">
                    <span className="text-[11px] font-semibold text-slate-400">
                      {item.organization} • {item.year}
                    </span>
                    <h4 className="text-sm font-bold text-white group-hover:text-cine-accent-cyan transition-colors">
                      {item.title}
                    </h4>
                    <p className="text-xs text-slate-300 font-medium">
                      Category: {item.category}
                    </p>
                    <p className="text-xs text-slate-400 italic">
                      For &quot;{item.movieTitle}&quot;
                    </p>
                  </div>

                  <span
                    className={`text-[10px] uppercase font-bold px-2 py-0.5 rounded-full flex-shrink-0 ${
                      isWon
                        ? "bg-amber-400/20 text-amber-300 border border-amber-400/40"
                        : "bg-blue-500/20 text-blue-300 border border-blue-500/40"
                    }`}
                  >
                    {item.status}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <p className="text-xs text-slate-400 text-center py-6">
          {t("noAwards")}
        </p>
      )}
    </div>
  );
}

