import React from "react";
import { getActorRepository } from "@/lib/data/actor-repository";
import { ActorCard } from "@/components/home/ActorCard";
import { StaggerContainer, StaggerItem } from "@/components/motion/MotionScroll";
import { Users, Filter, Sparkles } from "lucide-react";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { signActorMedia } from "@/lib/images/signed-url";

export const revalidate = 3600;

interface ActorsPageProps {
  params: {
    locale: string;
  };
  searchParams: {
    q?: string;
    nat?: string;
  };
}

export default async function ActorsDirectoryPage({
  params,
  searchParams,
}: ActorsPageProps) {
  setRequestLocale(params.locale);
  const t = await getTranslations("common");
  const repository = getActorRepository();

  let actors = await repository.getAllActors();

  if (searchParams.q) {
    actors = await repository.searchActors(searchParams.q);
  }

  if (searchParams.nat && searchParams.nat !== "all") {
    actors = actors.filter(
      (a) => a.nationality.toLowerCase() === searchParams.nat?.toLowerCase()
    );
  }

  actors = await Promise.all(actors.map(signActorMedia));

  return (
    <div className="space-y-8 animate-fade-in">
      {/* Header */}
      <div className="border-b border-cine-border/70 pb-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="p-2 rounded-xl bg-cine-accent-purple/20 text-cine-accent-purple">
              <Users className="w-5 h-5" />
            </span>
            <h1 className="text-3xl font-black text-white tracking-tight">
              Cinema Legends & Talent Directory
            </h1>
          </div>
          <p className="text-sm text-slate-400 mt-1">
            Browse verified actor profiles, awards history, and filmographies across global cinema
          </p>
        </div>

        <div className="text-xs text-slate-400 bg-cine-900 border border-cine-border/70 px-3.5 py-2 rounded-xl">
          Showing <strong className="text-white">{actors.length}</strong> Profiles
        </div>
      </div>

      {/* Grid with Staggered Scroll Entrance */}
      {actors.length > 0 ? (
        <StaggerContainer
          staggerChildren={0.08}
          className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6"
        >
          {actors.map((actor) => (
            <StaggerItem key={actor.id}>
              <ActorCard actor={actor} />
            </StaggerItem>
          ))}
        </StaggerContainer>
      ) : (
        <div className="bg-cine-900/60 border border-cine-border rounded-2xl p-12 text-center space-y-3">
          <Users className="w-8 h-8 text-slate-500 mx-auto" />
          <h3 className="text-base font-bold text-white">No actors found</h3>
          <p className="text-xs text-slate-400 max-w-sm mx-auto">
            Try adjusting your search query or clear the filter.
          </p>
        </div>
      )}
    </div>
  );
}
