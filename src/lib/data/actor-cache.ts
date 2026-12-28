import { unstable_cache } from "next/cache";
import { getActorRepository } from "@/lib/data/actor-repository";
import { Actor } from "@/types/actor";

export const getCachedAllActors = unstable_cache(
  async (): Promise<Actor[]> => {
    const repository = getActorRepository();
    return repository.getAllActors();
  },
  ["actors-list-v1"],
  { revalidate: 3600, tags: ["actors-list"] }
);

export async function getCachedActorBySlug(slug: string): Promise<Actor | null> {
  const normalized = slug.toLowerCase().trim();
  const cachedFetch = unstable_cache(
    async (): Promise<Actor | null> => {
      const repository = getActorRepository();
      return repository.getActorBySlug(normalized);
    },
    ["actor-profile-v1", normalized],
    { revalidate: 3600, tags: ["actors-list", `actor-${normalized}`] }
  );
  return cachedFetch();
}

export async function getCachedSimilarActors(slug: string): Promise<Actor[]> {
  const normalized = slug.toLowerCase().trim();
  const cachedFetch = unstable_cache(
    async (): Promise<Actor[]> => {
      const repository = getActorRepository();
      return repository.getSimilarActors(normalized);
    },
    ["actor-similar-v1", normalized],
    { revalidate: 3600, tags: ["actors-list", `actor-${normalized}`] }
  );
  return cachedFetch();
}
