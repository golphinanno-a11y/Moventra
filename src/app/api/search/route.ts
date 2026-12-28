import { NextRequest, NextResponse } from "next/server";
import { getActorRepository } from "@/lib/data/actor-repository";
import { getAllCatalogMovies } from "@/lib/data/movie-repository";
import { buildSignedImageProxyUrl } from "@/lib/images/signed-url";

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const q = (searchParams.get("q") || "").trim().toLowerCase();

  const repository = getActorRepository();
  const actors = await repository.searchActors(q);

  const formattedActors = await Promise.all(
    actors.slice(0, 5).map(async (actor) => ({
      id: actor.id,
      name: actor.name,
      slug: actor.slug,
      profileImage: await buildSignedImageProxyUrl(actor.profileImage),
      nationality: actor.nationality,
      industry: actor.industry,
      topCredit: actor.credits[0]?.title,
    }))
  );

  const allMovies = getAllCatalogMovies();
  const matchingMovies = q
    ? allMovies
        .filter(
          (m) =>
            m.title.toLowerCase().includes(q) ||
            m.director.toLowerCase().includes(q) ||
            m.genres.some((g) => g.toLowerCase().includes(q))
        )
        .slice(0, 5)
        .map((m) => ({
          id: m.id || m.slug,
          slug: m.slug,
          title: m.title,
          poster: m.poster,
          rating: m.rating,
          releaseYear: m.releaseYear,
          director: m.director,
          genres: m.genres.slice(0, 2),
        }))
    : [];

  return NextResponse.json({
    actors: formattedActors,
    movies: matchingMovies,
  });
}
