import React from "react";
import { Actor } from "@/types/actor";
import { Link } from "@/i18n/routing";
import { SignedImage } from "@/components/common/SignedImage";
import { Users, ArrowRight } from "lucide-react";
import { toMovieSlug } from "@/lib/data/movie-slug";
import { buildSignedImageProxyUrl } from "@/lib/images/signed-url";
import { getCachedAllActors } from "@/lib/data/actor-cache";

interface ActorCollaborationsProps {
  actor: Actor;
  allActors?: Actor[];
}

interface Collaborator {
  name: string;
  role: "Director" | "Frequent Co-Star";
  projects: string[];
  actorSlug?: string;
  avatar: string;
}

export async function ActorCollaborations({
  actor,
  allActors,
}: ActorCollaborationsProps) {
  const resolvedActors = allActors ?? (await getCachedAllActors());
  const list: Collaborator[] = [];
  const credits = actor.credits || [];

  const directorCounts = new Map<string, string[]>();
  credits.forEach((c) => {
    if (c.director && c.director !== "Not listed") {
      const curr = directorCounts.get(c.director) || [];
      curr.push(c.title);
      directorCounts.set(c.director, curr);
    }
  });

  const defaultDirectorAvatar = await buildSignedImageProxyUrl(
    "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=400&q=80"
  );

  directorCounts.forEach((projects, directorName) => {
    list.push({
      name: directorName,
      role: "Director",
      projects,
      avatar: defaultDirectorAvatar,
    });
  });

  if (resolvedActors.length > 0) {
    const myTitles = new Set(credits.map((c) => toMovieSlug(c.title)));
    for (const other of resolvedActors) {
      if (other.slug === actor.slug) continue;
      const shared = (other.credits || [])
        .filter((oc) => myTitles.has(toMovieSlug(oc.title)))
        .map((oc) => oc.title);

      if (
        shared.length > 0 ||
        (actor.similarActorSlugs || []).includes(other.slug)
      ) {
        list.push({
          name: other.name,
          role: "Frequent Co-Star",
          projects:
            shared.length > 0
              ? shared
              : [other.credits[0]?.title || "Cinema Collaborations"],
          actorSlug: other.slug,
          avatar: await buildSignedImageProxyUrl(other.profileImage),
        });
      }
    }
  }

  const collaborators = list.slice(0, 6);
  if (!collaborators.length) return null;

  return (
    <div className="bg-cine-900/80 border border-cine-border/80 rounded-3xl p-6 sm:p-8 backdrop-blur-xl shadow-2xl space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-cine-border/60 pb-4">
        <div className="flex items-center gap-2.5">
          <div className="p-2.5 rounded-xl bg-cine-accent-purple/20 text-cine-accent-purple border border-cine-accent-purple/30">
            <Users className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-xl font-black text-white tracking-tight">
              Cast & Crew Collaborations
            </h3>
            <p className="text-xs text-slate-400">
              Directors and creative partners who frequently team up with {actor.name}
            </p>
          </div>
        </div>

        <span className="text-xs text-cine-accent-purple font-semibold bg-cine-850 px-3 py-1 rounded-full border border-cine-border self-start sm:self-auto">
          {collaborators.length} Frequent Partners
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {collaborators.map((collab, idx) => (
          <div
            key={`${collab.name}-${idx}`}
            className="group p-4 rounded-2xl bg-card-gradient border border-cine-border/70 hover:border-cine-accent-purple/80 transition-all duration-300 hover:-translate-y-1 shadow-card-glass hover:shadow-[0_0_20px_rgba(168,85,247,0.25)] flex items-start gap-3.5"
          >
            <div className="relative w-12 h-12 rounded-xl overflow-hidden border border-cine-border/80 flex-shrink-0 bg-cine-950">
              <SignedImage
                src={collab.avatar}
                alt={collab.name}
                width={48}
                height={48}
                loading="lazy"
                className="w-full h-full object-cover object-top transition-transform duration-500 group-hover:scale-110"
              />
            </div>

            <div className="min-w-0 flex-1 space-y-1">
              <div className="flex items-center justify-between gap-1">
                <h4 className="text-sm font-bold text-white group-hover:text-cine-accent-purple transition-colors truncate">
                  {collab.name}
                </h4>
                <span
                  className={`text-[9px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full ${
                    collab.role === "Director"
                      ? "bg-rose-500/20 text-rose-300 border border-rose-500/40"
                      : "bg-cine-accent-cyan/20 text-cine-accent-cyan border border-cine-accent-cyan/40"
                  }`}
                >
                  {collab.role}
                </span>
              </div>

              <p className="text-[11px] text-slate-400 line-clamp-1">
                Collabs: <strong className="text-slate-200">{collab.projects.join(", ")}</strong>
              </p>

              {collab.actorSlug ? (
                <Link
                  href={`/actors/${collab.actorSlug}`}
                  className="inline-flex items-center gap-1 text-[11px] text-cine-accent-cyan hover:underline font-semibold pt-0.5"
                >
                  <span>View Actor Profile</span>
                  <ArrowRight className="w-3 h-3 group-hover:translate-x-0.5 transition-transform" />
                </Link>
              ) : (
                <span className="text-[10px] text-slate-500 block pt-0.5">
                  Visionary Filmmaker
                </span>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
