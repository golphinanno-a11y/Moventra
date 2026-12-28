import React from "react";
import { Actor } from "@/types/actor";
import { Link } from "@/i18n/routing";
import { SignedImage } from "@/components/common/SignedImage";
import { UserCheck, Star, Calendar, ArrowRight, Sparkles } from "lucide-react";
import { toMovieSlug } from "@/lib/data/movie-slug";
import { getOfficialMoviePoster } from "@/lib/data/official-movie-assets";
import { buildSignedImageProxyUrl } from "@/lib/images/signed-url";

interface ActorPopularRolesProps {
  actor: Actor;
}

export async function ActorPopularRoles({ actor }: ActorPopularRolesProps) {
  const topRoles = (actor.credits || [])
    .filter((c) => Boolean(c.actorRole))
    .sort((a, b) => b.rating - a.rating)
    .slice(0, 4);

  if (!topRoles.length) return null;

  const signedRoles = await Promise.all(
    topRoles.map(async (role) => {
      const rawPoster = getOfficialMoviePoster(role.title) || role.poster;
      return {
        ...role,
        signedPoster: await buildSignedImageProxyUrl(rawPoster),
      };
    })
  );

  return (
    <div className="bg-cine-900/80 border border-cine-border/80 rounded-3xl p-6 sm:p-8 backdrop-blur-xl shadow-2xl space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-cine-border/60 pb-4">
        <div className="flex items-center gap-2.5">
          <div className="p-2.5 rounded-xl bg-[#E50914]/20 text-[#E50914] border border-[#E50914]/30">
            <UserCheck className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-xl font-black text-white tracking-tight">
              Iconic & Popular Roles
            </h3>
            <p className="text-xs text-slate-400">
              The defining characters and fan-favorite performances portrayed by {actor.name}
            </p>
          </div>
        </div>

        <span className="text-xs text-[#FF3030] font-bold px-3 py-1 rounded-full bg-cine-850 border border-[#E50914]/30 self-start sm:self-auto flex items-center gap-1.5">
          <Sparkles className="w-3.5 h-3.5" />
          Signature Characters
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {signedRoles.map((role) => (
          <div
            key={role.id}
            className="group relative bg-card-gradient border border-cine-border/80 hover:border-[#E50914]/80 rounded-2xl overflow-hidden shadow-card-glass transition-all duration-300 hover:-translate-y-1.5 hover:shadow-[0_0_25px_rgba(229,9,20,0.3)] flex flex-col justify-between"
          >
            <div data-cinema-surface="dark" className="relative aspect-[3/4] w-full overflow-hidden bg-cine-950">
              <SignedImage
                src={role.signedPoster}
                alt={`${actor.name} as ${role.actorRole}`}
                width={384}
                height={512}
                loading="lazy"
                className="w-full h-full object-cover object-top transition-transform duration-700 ease-out group-hover:scale-110"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-cine-950 via-cine-950/40 to-transparent" />

              <div className="absolute top-3 right-3 flex items-center gap-1 px-2.5 py-1 rounded-full bg-cine-950/90 border border-[#E50914]/40 text-[#FF3030] text-xs font-bold shadow-md backdrop-blur-md">
                <Star className="w-3.5 h-3.5 fill-[#FF3030] text-[#FF3030]" />
                <span>{role.rating.toFixed(1)}</span>
              </div>

              <div className="absolute top-3 left-3 px-2.5 py-0.5 rounded-full bg-cine-950/85 border border-cine-border text-[10px] font-semibold text-cine-accent-cyan backdrop-blur-md">
                {role.roleType}
              </div>

              <div className="absolute bottom-3 left-3 right-3 transition-transform duration-300 group-hover:-translate-y-1">
                <p className="text-[10px] uppercase font-bold tracking-wider text-[#FF3030]">
                  Character:
                </p>
                <h4 className="text-lg font-black text-white leading-tight drop-shadow truncate">
                  {role.actorRole}
                </h4>
              </div>
            </div>

            <div className="p-3.5 bg-cine-900/90 border-t border-cine-border/50 flex items-center justify-between text-xs">
              <div className="min-w-0 flex-1">
                <p className="font-bold text-slate-200 group-hover:text-[#FF3030] transition-colors truncate">
                  {role.title}
                </p>
                <span className="text-[11px] text-slate-400 flex items-center gap-1">
                  <Calendar className="w-3 h-3 text-cine-accent-cyan" />
                  {role.releaseYear}
                </span>
              </div>

              <Link
                href={`/movies/${toMovieSlug(role.title)}`}
                className="p-1.5 rounded-lg bg-cine-850 hover:bg-[#E50914] hover:text-white text-slate-300 transition-colors flex-shrink-0 ml-2"
                aria-label={`View movie ${role.title}`}
              >
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
