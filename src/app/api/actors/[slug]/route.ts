import { NextRequest, NextResponse } from "next/server";
import { getActorRepository } from "@/lib/data/actor-repository";
import { signActorMedia } from "@/lib/images/signed-url";

export const runtime = "edge";

const CACHE_CONTROL = "public, max-age=0, s-maxage=3600, stale-while-revalidate=86400";

async function sha256Hex(input: string): Promise<string> {
  const digest = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(input)
  );
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

export async function GET(
  request: NextRequest,
  { params }: { params: { slug: string } }
) {
  const slug = params.slug.toLowerCase();
  if (!/^[a-z0-9-]{1,120}$/.test(slug)) {
    return NextResponse.json(
      { error: "Invalid actor slug." },
      { status: 400, headers: { "Cache-Control": "no-store" } }
    );
  }

  const repository = getActorRepository();
  const actor = await repository.getActorBySlug(slug);

  if (!actor) {
    return NextResponse.json(
      { error: "Actor not found." },
      { status: 404, headers: { "Cache-Control": "no-store" } }
    );
  }

  const signedActor = await signActorMedia(actor);
  const similarActors = await repository.getSimilarActors(slug);
  const signedSimilar = await Promise.all(similarActors.map(signActorMedia));

  // Stable ETag based on canonical actor payload + updatedAt (excludes rotating expiry timestamps)
  const etagInput = JSON.stringify({
    id: actor.id,
    slug: actor.slug,
    updatedAt: actor.updatedAt,
    credits: actor.credits.length,
    awards: actor.awards.length,
  });
  const etag = `"${await sha256Hex(etagInput)}"`;

  const headers = {
    "Cache-Control": CACHE_CONTROL,
    ETag: etag,
    Vary: "Accept-Encoding",
  };

  const sentEtags = request.headers
    .get("if-none-match")
    ?.split(",")
    .map((v) => v.trim());

  if (sentEtags?.includes(etag) || sentEtags?.includes("*")) {
    return new NextResponse(null, { status: 304, headers });
  }

  const body = JSON.stringify({
    actor: signedActor,
    similarActors: signedSimilar.map((s) => ({
      id: s.id,
      slug: s.slug,
      name: s.name,
      profileImage: s.profileImage,
      nationality: s.nationality,
      yearsActive: s.yearsActive,
    })),
  });

  return new NextResponse(body, {
    status: 200,
    headers: {
      ...headers,
      "Content-Type": "application/json; charset=utf-8",
    },
  });
}
