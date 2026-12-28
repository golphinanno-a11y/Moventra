import { createHash } from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { getCachedMovieCore } from "@/lib/data/movie-cache";
import { getMovieCredits, getMovieReviews } from "@/lib/data/movie-repository";
import { buildSignedImageProxyUrl } from "@/lib/images/signed-url";

const cacheControl = "public, max-age=0, s-maxage=300, stale-while-revalidate=600";

export async function GET(
  request: NextRequest,
  { params }: { params: { slug: string } }
) {
  const slug = params.slug.toLowerCase();
  if (!/^[a-z0-9-]{1,120}$/.test(slug)) {
    return NextResponse.json(
      { error: "Invalid movie slug." },
      { status: 400, headers: { "Cache-Control": "no-store" } }
    );
  }

  const movie = await getCachedMovieCore(slug);
  if (!movie) {
    return NextResponse.json(
      { error: "Movie not found." },
      { status: 404, headers: { "Cache-Control": "no-store" } }
    );
  }
  const [rawCast, reviews] = await Promise.all([
    getMovieCredits(slug),
    getMovieReviews(slug),
  ]);
  const cast = await Promise.all(
    rawCast.map(async (member) => ({
      ...member,
      profilePath: member.profilePath
        ? await buildSignedImageProxyUrl(member.profilePath)
        : null,
    }))
  );
  const body = JSON.stringify({ ...movie, cast, reviews });
  const etag = `"${createHash("sha256").update(body).digest("hex")}"`;
  const headers = {
    "Cache-Control": cacheControl,
    ETag: etag,
    Vary: "Accept-Encoding",
  };

  const sentEtags = request.headers.get("if-none-match")?.split(",").map((value) => value.trim());
  if (sentEtags?.includes(etag) || sentEtags?.includes("*")) {
    return new NextResponse(null, { status: 304, headers });
  }

  return new NextResponse(body, {
    status: 200,
    headers: { ...headers, "Content-Type": "application/json; charset=utf-8" },
  });
}
