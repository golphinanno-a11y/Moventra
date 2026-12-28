import { NextRequest, NextResponse } from "next/server";
import { getActorRepository } from "@/lib/data/actor-repository";
import { signActorMedia } from "@/lib/images/signed-url";

export const runtime = "edge";

const CACHE_CONTROL = "public, max-age=0, s-maxage=3600, stale-while-revalidate=86400";

export async function GET(request: NextRequest) {
  const q = request.nextUrl.searchParams.get("q")?.trim() || "";
  const repository = getActorRepository();
  const actors = q ? await repository.searchActors(q) : await repository.getAllActors();

  const signedActors = await Promise.all(actors.map(signActorMedia));

  return NextResponse.json(
    {
      actors: signedActors.map((actor) => ({
        id: actor.id,
        slug: actor.slug,
        name: actor.name,
        alternateNames: actor.alternateNames,
        profileImage: actor.profileImage,
        nationality: actor.nationality,
        industry: actor.industry,
        totalMovies: actor.totalMovies,
        updatedAt: actor.updatedAt,
      })),
      total: signedActors.length,
    },
    {
      status: 200,
      headers: {
        "Cache-Control": CACHE_CONTROL,
      },
    }
  );
}
