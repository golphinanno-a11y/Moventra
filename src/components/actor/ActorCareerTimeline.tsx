"use client";

import React, { useState, useMemo } from "react";
import { Actor } from "@/types/actor";
import { Calendar, Milestone } from "lucide-react";
import { Link } from "@/i18n/routing";
import { toMovieSlug } from "@/lib/data/movie-slug";

interface ActorCareerTimelineProps {
  actor: Actor;
}

interface TimelineEvent {
  id: string;
  year: number;
  type: "film" | "award" | "milestone";
  title: string;
  subtitle: string;
  description?: string;
  badge?: string;
  movieSlug?: string;
}

export function ActorCareerTimeline({ actor }: ActorCareerTimelineProps) {
  const [filter, setFilter] = useState<"all" | "films" | "awards">("all");
  const [expanded, setExpanded] = useState(false);

  const events: TimelineEvent[] = useMemo(() => {
    const list: TimelineEvent[] = [];

    // Add movies
    (actor.credits || []).forEach((c) => {
      list.push({
        id: `film-${c.id}`,
        year: c.releaseYear,
        type: "film",
        title: c.title,
        subtitle: `Starred as ${c.actorRole} (${c.roleType})`,
        description: c.description.en,
        badge: `★ ${c.rating.toFixed(1)} / 10`,
        movieSlug: toMovieSlug(c.title),
      });
    });

    // Add awards
    (actor.awards || []).forEach((a) => {
      list.push({
        id: `award-${a.id}`,
        year: a.year,
        type: "award",
        title: `${a.status === "Won" ? "Won" : "Nominated"}: ${a.title}`,
        subtitle: `${a.category} for "${a.movieTitle}"`,
        badge: a.status === "Won" ? "Major Win" : "Nomination",
      });
    });

    // Sort chronologically descending
    return list.sort((a, b) => b.year - a.year);
  }, [actor]);

  const filteredEvents = useMemo(() => {
    if (filter === "films") return events.filter((e) => e.type === "film");
    if (filter === "awards") return events.filter((e) => e.type === "award");
    return events;
  }, [events, filter]);

  return (
    <div className="bg-cine-900/80 border border-cine-border/80 rounded-3xl p-6 sm:p-8 backdrop-blur-xl shadow-2xl space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-cine-border/60 pb-4">
        <div className="flex items-center gap-2.5">
          <div className="p-2.5 rounded-xl bg-purple-500/20 text-purple-400 border border-purple-500/30">
            <Milestone className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-xl font-black text-white tracking-tight">
              Chronological Career Journey
            </h3>
            <p className="text-xs text-slate-400">
              Interactive timeline of breakthrough releases, landmark movies, and prestigious honors
            </p>
          </div>
        </div>

        {/* Filter buttons */}
        <div className="flex items-center gap-1.5 bg-cine-850 p-1 rounded-xl border border-cine-border text-xs self-start sm:self-auto">
          <button
            type="button"
            onClick={() => setFilter("all")}
            className={`px-3 py-1.5 rounded-lg font-semibold transition-all ${
              filter === "all"
                ? "bg-cine-accent-purple text-white shadow-glow-purple"
                : "text-slate-400 hover:text-white"
            }`}
          >
            All Events ({events.length})
          </button>
          <button
            type="button"
            onClick={() => setFilter("films")}
            className={`px-3 py-1.5 rounded-lg font-semibold transition-all ${
              filter === "films"
                ? "bg-cine-accent-cyan text-cine-950 shadow-glow-cyan"
                : "text-slate-400 hover:text-white"
            }`}
          >
            Films
          </button>
          <button
            type="button"
            onClick={() => setFilter("awards")}
            className={`px-3 py-1.5 rounded-lg font-semibold transition-all ${
              filter === "awards"
                ? "bg-amber-400 text-cine-950 font-bold shadow-glow-gold"
                : "text-slate-400 hover:text-white"
            }`}
          >
            Accolades
          </button>
        </div>
      </div>

      {/* Vertical Interactive Timeline */}
      <div className="relative pl-6 sm:pl-8 before:absolute before:inset-0 before:left-3 sm:before:left-4 before:w-0.5 before:bg-gradient-to-b before:from-cine-accent-purple before:via-cine-accent-cyan before:to-transparent space-y-6">
        {(filter !== "all" || expanded
          ? filteredEvents
          : filteredEvents.slice(0, 6)
        ).map((event) => {
          const isAward = event.type === "award";

          return (
            <div key={event.id} className="relative group">
              <div
                className={`absolute -left-6 sm:-left-8 top-3.5 w-4 h-4 rounded-full border-2 border-cine-900 transition-transform group-hover:scale-125 ${
                  isAward
                    ? "bg-amber-400 shadow-[0_0_12px_rgba(245,158,11,0.6)]"
                    : "bg-cine-accent-cyan shadow-[0_0_12px_rgba(6,182,212,0.6)]"
                }`}
              />

              <div className="bg-card-gradient border border-cine-border/70 group-hover:border-cine-accent-purple/60 rounded-2xl p-4 sm:p-5 transition-all shadow-sm group-hover:shadow-[0_0_20px_rgba(168,85,247,0.2)]">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-2">
                  <div className="flex items-center gap-2">
                    <span className="px-2.5 py-0.5 rounded-lg bg-cine-850 border border-cine-border text-xs font-black text-white flex items-center gap-1">
                      <Calendar className="w-3 h-3 text-cine-accent-purple" />
                      {event.year}
                    </span>
                    {event.badge && (
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                          isAward
                            ? "bg-amber-400/20 text-amber-300 border border-amber-400/40"
                            : "bg-cine-accent-cyan/15 text-cine-accent-cyan border border-cine-accent-cyan/30"
                        }`}
                      >
                        {event.badge}
                      </span>
                    )}
                  </div>

                  {event.movieSlug && (
                    <Link
                      href={`/movies/${event.movieSlug}`}
                      className="text-xs text-cine-accent-cyan hover:underline font-semibold inline-flex items-center gap-1 self-start sm:self-auto"
                    >
                      <span>View Film</span>
                      <span>→</span>
                    </Link>
                  )}
                </div>

                <p className="text-base font-bold text-white group-hover:text-cine-accent-purple transition-colors">
                  {event.title}
                </p>
                <p className="text-xs text-slate-300 mt-0.5 font-medium">
                  {event.subtitle}
                </p>

                {event.description && (
                  <p className="text-xs text-slate-400 mt-2 line-clamp-2 leading-relaxed">
                    {event.description}
                  </p>
                )}
              </div>
            </div>
          );
        })}
      </div>
      {filter === "all" && !expanded && filteredEvents.length > 6 && (
        <div className="flex justify-center pt-1">
          <button
            type="button"
            onClick={() => setExpanded(true)}
            className="px-4 py-2 rounded-xl bg-cine-850 hover:bg-cine-800 border border-cine-border text-xs font-semibold text-slate-200 transition-colors"
          >
            Show full timeline ({filteredEvents.length} milestones)
          </button>
        </div>
      )}
    </div>
  );
}
