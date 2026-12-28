import { NextRequest, NextResponse } from "next/server";
import { getCachedMoviePage } from "@/lib/data/movie-cache";
import { z } from "zod";

const QuerySchema = z.object({
  query: z.string().trim().max(120).default(""),
  cursor: z.string().max(512).nullable().default(null),
  limit: z.coerce.number().int().min(1).max(40).default(20),
  language: z.string().trim().max(32).default("All"),
  genre: z.string().trim().max(32).default("All"),
  sort: z.enum(["default", "rating", "year", "title"]).default("default"),
});

export async function GET(request: NextRequest) {
  const parsed = QuerySchema.safeParse({
    query: request.nextUrl.searchParams.get("query") ?? "",
    cursor: request.nextUrl.searchParams.get("cursor"),
    limit: request.nextUrl.searchParams.get("limit") ?? 20,
    language: request.nextUrl.searchParams.get("language") ?? "All",
    genre: request.nextUrl.searchParams.get("genre") ?? "All",
    sort: request.nextUrl.searchParams.get("sort") ?? "default",
  });
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid movie query.", issues: parsed.error.issues },
      { status: 400 }
    );
  }
  const page = await getCachedMoviePage(
    parsed.data.query,
    parsed.data.cursor,
    parsed.data.limit,
    parsed.data.language,
    parsed.data.genre,
    parsed.data.sort
  );
  return NextResponse.json(page, {
    headers: {
      "Cache-Control": "public, max-age=0, s-maxage=300, stale-while-revalidate=600",
    },
  });
}
