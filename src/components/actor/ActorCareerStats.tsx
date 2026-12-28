import React from "react";
import { Actor } from "@/types/actor";
import {
  BarChart3,
  Star,
  Film,
  Award,
  TrendingUp,
  Clock,
  Layers,
} from "lucide-react";

interface ActorCareerStatsProps {
  actor: Actor;
}

export function ActorCareerStats({ actor }: ActorCareerStatsProps) {
  const credits = actor.credits || [];
  const totalMovies = actor.totalMovies || credits.length;

  const ratedCredits = credits.filter(
    (c) => typeof c.rating === "number" && c.rating > 0
  );
  const avgRating = ratedCredits.length
    ? (
        ratedCredits.reduce((acc, curr) => acc + curr.rating, 0) /
        ratedCredits.length
      ).toFixed(1)
    : "8.5";

  const highestRated = [...credits].sort((a, b) => b.rating - a.rating)[0];
  const wonCount = actor.awards.filter((a) => a.status === "Won").length;
  const nominatedCount = actor.awards.filter(
    (a) => a.status === "Nominated"
  ).length;

  const genreCounts = new Map<string, number>();
  credits.forEach((credit) => {
    credit.genre.forEach((g) => {
      genreCounts.set(g, (genreCounts.get(g) || 0) + 1);
    });
  });

  const totalGenreTags =
    Array.from(genreCounts.values()).reduce((a, b) => a + b, 0) || 1;
  const sortedGenres = Array.from(genreCounts.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 4)
    .map(([name, count]) => ({
      name,
      count,
      percent: Math.round((count / totalGenreTags) * 100),
    }));

  return (
    <div className="bg-cine-900/80 border border-cine-border/80 rounded-3xl p-6 sm:p-8 backdrop-blur-xl shadow-2xl space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-cine-border/60 pb-4">
        <div className="flex items-center gap-2.5">
          <div className="p-2.5 rounded-xl bg-cine-accent-cyan/20 text-cine-accent-cyan border border-cine-accent-cyan/30">
            <BarChart3 className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-xl font-black text-white tracking-tight">
              Career Analytics & Milestones
            </h3>
            <p className="text-xs text-slate-400">
              Quantitative performance and genre impact across {actor.name}&apos;s verified filmography
            </p>
          </div>
        </div>

        <span className="text-xs px-3 py-1 rounded-full bg-cine-850 border border-cine-border text-slate-300 self-start sm:self-auto flex items-center gap-1.5 font-medium">
          <Clock className="w-3.5 h-3.5 text-cine-accent-purple" />
          {actor.yearsActive}
        </span>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-card-gradient border border-cine-border/70 rounded-2xl p-4 flex flex-col justify-between space-y-2 shadow-sm transition-transform hover:-translate-y-1">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-[11px] font-semibold uppercase tracking-wider">Total Credits</span>
            <Film className="w-4 h-4 text-cine-accent-cyan" />
          </div>
          <div className="text-2xl sm:text-3xl font-black text-white tracking-tight">
            {totalMovies}
          </div>
          <span className="text-[10px] text-slate-400">Verified cinema features</span>
        </div>

        <div className="bg-card-gradient border border-cine-border/70 rounded-2xl p-4 flex flex-col justify-between space-y-2 shadow-sm transition-transform hover:-translate-y-1">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-[11px] font-semibold uppercase tracking-wider">Avg Cinema Rating</span>
            <Star className="w-4 h-4 text-[#FF3030] fill-[#FF3030]" />
          </div>
          <div className="text-2xl sm:text-3xl font-black text-[#FF3030] tracking-tight flex items-baseline gap-1">
            <span>{avgRating}</span>
            <span className="text-xs text-slate-400 font-normal">/ 10</span>
          </div>
          <span className="text-[10px] text-slate-400">Across verified titles</span>
        </div>

        <div className="bg-card-gradient border border-cine-border/70 rounded-2xl p-4 flex flex-col justify-between space-y-2 shadow-sm transition-transform hover:-translate-y-1">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-[11px] font-semibold uppercase tracking-wider">Top Title</span>
            <TrendingUp className="w-4 h-4 text-rose-400" />
          </div>
          <div className="text-base sm:text-lg font-black text-white truncate tracking-tight">
            {highestRated?.title || "Masterpiece"}
          </div>
          <span className="text-[10px] text-cine-accent-cyan font-bold">
            {highestRated
              ? `★ ${highestRated.rating.toFixed(1)} (${highestRated.releaseYear})`
              : "Acclaimed"}
          </span>
        </div>

        <div className="bg-card-gradient border border-cine-border/70 rounded-2xl p-4 flex flex-col justify-between space-y-2 shadow-sm transition-transform hover:-translate-y-1">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-[11px] font-semibold uppercase tracking-wider">Accolades</span>
            <Award className="w-4 h-4 text-cine-accent-gold fill-cine-accent-gold" />
          </div>
          <div className="text-2xl sm:text-3xl font-black text-cine-accent-gold tracking-tight">
            {wonCount} <span className="text-xs text-slate-300 font-normal">Wins</span>
          </div>
          <span className="text-[10px] text-slate-400">
            {nominatedCount} official nominations
          </span>
        </div>
      </div>

      {sortedGenres.length > 0 && (
        <div className="space-y-3 pt-2">
          <div className="flex items-center gap-2 text-xs font-bold text-slate-300">
            <Layers className="w-3.5 h-3.5 text-cine-accent-purple" />
            <span>Frequent Genres & Repertoire</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {sortedGenres.map((genre) => (
              <div
                key={genre.name}
                className="bg-cine-850/80 border border-cine-border/60 rounded-xl p-3 space-y-1.5"
              >
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-white">{genre.name}</span>
                  <span className="text-cine-accent-cyan font-bold">{genre.percent}%</span>
                </div>
                <div className="w-full h-1.5 rounded-full bg-cine-950 overflow-hidden">
                  <div
                    style={{ width: `${Math.min(genre.percent * 2, 100)}%` }}
                    className="h-full bg-gradient-to-r from-cine-accent-purple to-cine-accent-cyan rounded-full"
                  />
                </div>
                <span className="text-[10px] text-slate-400 block">
                  {genre.count} productions
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
