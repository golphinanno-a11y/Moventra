import { NextRequest, NextResponse } from "next/server";
import { getReviewSession } from "@/lib/reviews/auth";
import { publicReview, rateLimitResponse, requireReviewSession } from "@/lib/reviews/http";
import {
  createReview,
  getReviewById,
  hydrateReviewMovie,
  listReviews,
  persistReviewMovie,
} from "@/lib/reviews/repository";
import { CreateReviewSchema, ReviewLimitSchema, ReviewSortSchema } from "@/lib/reviews/schema";

export const dynamic = "force-dynamic";

export async function GET(
  request: NextRequest,
  { params }: { params: { slug: string } }
) {
  await hydrateReviewMovie(params.slug);
  const limited = rateLimitResponse(`read:${request.ip ?? "unknown"}`, {
    capacity: 120,
    refillPerSecond: 2,
  });
  if (limited) return limited;
  const search = request.nextUrl.searchParams;
  const sort = ReviewSortSchema.safeParse(search.get("sort") ?? "recent");
  if (!sort.success) {
    return NextResponse.json({ error: "Invalid review sort." }, { status: 400 });
  }
  const rawLimit = search.get("limit");
  const limit = rawLimit !== null ? ReviewLimitSchema.safeParse(rawLimit) : null;
  if (limit && !limit.success) {
    return NextResponse.json({ error: "Invalid review limit." }, { status: 400 });
  }
  const cursor = search.get("cursor") ?? undefined;
  if (cursor) {
    if (!/^[A-Za-z0-9_-]{1,512}$/.test(cursor)) {
      return NextResponse.json({ error: "Invalid page cursor." }, { status: 400 });
    }
    const cursorReview = getReviewById(
      params.slug,
      Buffer.from(cursor, "base64url").toString("utf8")
    );
    if (
      !cursorReview ||
      cursorReview.deletedAt ||
      cursorReview.moderationStatus !== "published"
    ) {
      return NextResponse.json({ error: "Invalid page cursor." }, { status: 400 });
    }
  }
  const session = getReviewSession(request);
  const page = listReviews({
    movieSlug: params.slug,
    userId: session?.userId,
    sort: sort.data,
    cursor,
    limit: limit ? limit.data : undefined,
  });
  return NextResponse.json(
    page,
    {
      headers: {
        "Cache-Control": "private, no-store",
      },
    }
  );
}

export async function POST(
  request: NextRequest,
  { params }: { params: { slug: string } }
) {
  const auth = requireReviewSession(request);
  if ("response" in auth) return auth.response;
  const limited = rateLimitResponse(`write:${auth.session.userId}`);
  if (limited) return limited;
  await hydrateReviewMovie(params.slug);
  const idempotencyKey = request.headers.get("Idempotency-Key");
  if (!idempotencyKey || !/^[A-Za-z0-9_-]{8,128}$/.test(idempotencyKey)) {
    return NextResponse.json(
      { error: "A valid Idempotency-Key header is required." },
      { status: 400 }
    );
  }
  const body: unknown = await request.json().catch(() => null);
  const parsed = CreateReviewSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid review.", issues: parsed.error.issues },
      { status: 400 }
    );
  }
  const review = createReview({
    ...parsed.data,
    movieSlug: params.slug,
    userId: auth.session.userId,
    idempotencyKey,
  });
  await persistReviewMovie(params.slug);
  return NextResponse.json(
    { review: publicReview(review, auth.session.userId), idempotencyKey },
    { status: 201, headers: { "Cache-Control": "no-store" } }
  );
}
